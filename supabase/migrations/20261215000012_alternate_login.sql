-- SAVORA v2, tahap 4: login tanpa Google (username + kata sandi, PIN SD di perangkat terdaftar,
-- kartu QR), pemulihan dengan kode sekali pakai, dan kontrol perangkat. Aditif.
-- Rollback: docs/student-accounts.md ("Membatalkan migrasi 12").
--
-- PIN is verified on the app server against an adaptive scrypt hash stored here; the database
-- also enforces registered-device proof and lockout. A PIN alone or a card alone never opens a session.

create table private.pin_credentials (
  account_id uuid primary key references private.accounts(id),
  pin_hash text not null check (pin_hash ~ '^scrypt\$[0-9]+\$[0-9]+\$[0-9]+\$[A-Za-z0-9_-]+\$[A-Za-z0-9_-]+$'),
  failed_count integer not null default 0,
  locked_until timestamptz,
  updated_at timestamptz not null default now()
);
alter table private.pin_credentials enable row level security;
revoke all on private.pin_credentials from public, anon, authenticated;

-- A family phone can be registered for several siblings: unique per account, not globally.
alter table private.devices drop constraint devices_token_hash_key;
alter table private.devices add constraint devices_account_token unique (account_id, token_hash);
create index devices_token on private.devices (token_hash);

-- ---------------------------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------------------------
create or replace function private.open_invitation(p_code_hash text, p_purpose text, p_lock boolean)
returns private.invitations
language plpgsql security definer set search_path = '' as $$
declare v private.invitations;
begin
  if p_code_hash is null or p_code_hash !~ '^[0-9a-f]{64}$' then return null; end if;
  if p_lock then
    select * into v from private.invitations i where i.code_hash = p_code_hash for update;
  else
    select * into v from private.invitations i where i.code_hash = p_code_hash;
  end if;
  if not found or v.purpose <> p_purpose or v.used_at is not null or v.revoked_at is not null
     or v.expires_at <= now() then
    return null;
  end if;
  return v;
end $$;

create or replace function private.valid_hash(p text) returns boolean
language sql immutable set search_path = '' as $$ select p is not null and p ~ '^[0-9a-f]{64}$' $$;

-- ---------------------------------------------------------------------------------------------
-- Username + password (SMP/SMA without Google)
-- ---------------------------------------------------------------------------------------------
-- Shows which username a code belongs to, to the holder of that code only. Consumes nothing.
create or replace function public.svc_preview_username_activation(p_code_hash text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_check jsonb; v_username text;
begin
  v_check := private.check_activation(p_code_hash, 'username_password');
  if not (v_check ->> 'ok')::boolean then return v_check; end if;
  select a.username into v_username from private.accounts a where a.id = (v_check ->> 'account_id')::uuid;
  if v_username is null then return jsonb_build_object('ok', false, 'reason', 'membership_unavailable'); end if;
  return jsonb_build_object('ok', true, 'level', v_check ->> 'level', 'username', v_username);
end $$;

-- ---------------------------------------------------------------------------------------------
-- SD: first activation with a companion registers this device and the PIN in one transaction
-- ---------------------------------------------------------------------------------------------
create or replace function public.svc_claim_sd_activation(p_code_hash text, p_username text,
  p_device_hash text, p_pin_hash text, p_label text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_check jsonb; v_account uuid;
begin
  if not private.valid_hash(p_device_hash) then return jsonb_build_object('ok', false, 'reason', 'invalid_code'); end if;
  v_check := private.check_activation(p_code_hash, 'sd_pin', p_lock => true);
  if not (v_check ->> 'ok')::boolean then return v_check; end if;
  v_account := (v_check ->> 'account_id')::uuid;
  -- The code must belong to the typed username; otherwise behave exactly like a wrong code.
  if not exists (select 1 from private.accounts a where a.id = v_account and a.username = lower(trim(p_username))) then
    return jsonb_build_object('ok', false, 'reason', 'invalid_code');
  end if;
  update private.accounts set status = 'active', updated_at = now() where id = v_account and status = 'provisioned';
  if not found then return jsonb_build_object('ok', false, 'reason', 'invalid_code'); end if;
  insert into private.login_identities (account_id, method) values (v_account, 'sd_pin');
  insert into private.pin_credentials (account_id, pin_hash) values (v_account, p_pin_hash);
  insert into private.devices (account_id, token_hash, label) values (v_account, p_device_hash, left(p_label, 40))
    on conflict (account_id, token_hash) do update set revoked_at = null, label = excluded.label;
  update private.invitations set used_at = now() where id = (v_check ->> 'invitation_id')::uuid;
  perform private.audit_as(v_account, 'sd_activated', 'account', v_account);
  return jsonb_build_object('ok', true, 'account_id', v_account, 'level', 'sd');
end $$;

-- A new device for an active SD account needs a separate, companion-handled device code.
create or replace function public.svc_register_device(p_code_hash text, p_username text,
  p_device_hash text, p_label text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v private.invitations;
begin
  if not private.valid_hash(p_device_hash) then return jsonb_build_object('ok', false, 'reason', 'invalid_code'); end if;
  v := private.open_invitation(p_code_hash, 'device', true);
  if v.id is null or not exists (select 1 from private.accounts a where a.id = v.account_id
       and a.username = lower(trim(p_username)) and a.status = 'active') then
    return jsonb_build_object('ok', false, 'reason', 'invalid_code');
  end if;
  insert into private.devices (account_id, token_hash, label) values (v.account_id, p_device_hash, left(p_label, 40))
    on conflict (account_id, token_hash) do update set revoked_at = null, label = excluded.label;
  update private.invitations set used_at = now() where id = v.id;
  perform private.audit_as(v.account_id, 'device_registered', 'account', v.account_id);
  return jsonb_build_object('ok', true, 'account_id', v.account_id);
end $$;

-- Resolves an SD sign-in by username or card. Returns the PIN hash for server-side verification
-- plus whether this device is registered to that same account. The server opens a session only
-- when the PIN is right AND device_ok is true; a right PIN on a new device asks for device activation.
create or replace function public.svc_pin_login_target(p_username text, p_card_hash text, p_device_hash text)
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_account uuid; v_cred private.pin_credentials;
begin
  if p_card_hash is not null then
    select c.account_id into v_account from private.student_cards c
      where c.token_hash = p_card_hash and c.revoked_at is null;
  else
    select a.id into v_account from private.accounts a where a.username = lower(trim(p_username));
  end if;
  if v_account is null or not exists (select 1 from private.accounts a where a.id = v_account and a.status = 'active')
     or not exists (select 1 from private.login_identities i where i.account_id = v_account
                    and i.method = 'sd_pin' and i.revoked_at is null) then
    return jsonb_build_object('ok', false, 'reason', 'invalid');
  end if;
  select * into v_cred from private.pin_credentials p where p.account_id = v_account;
  if not found then return jsonb_build_object('ok', false, 'reason', 'invalid'); end if;
  if v_cred.locked_until is not null and v_cred.locked_until > now() then
    return jsonb_build_object('ok', false, 'reason', 'locked');
  end if;
  return jsonb_build_object('ok', true, 'account_id', v_account, 'pin_hash', v_cred.pin_hash,
    'device_ok', private.valid_hash(p_device_hash) and exists (select 1 from private.devices d
       where d.account_id = v_account and d.token_hash = p_device_hash and d.revoked_at is null));
end $$;

-- Five wrong PINs lock the account for 15 minutes. Success resets the counter.
create or replace function public.svc_record_pin_result(p_account uuid, p_success boolean, p_device_hash text)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_success then
    update private.pin_credentials set failed_count = 0, locked_until = null, updated_at = now() where account_id = p_account;
    update private.devices set last_seen_at = now() where account_id = p_account and token_hash = p_device_hash;
  else
    update private.pin_credentials set failed_count = failed_count + 1, updated_at = now(),
      locked_until = case when failed_count + 1 >= 5 then now() + interval '15 minutes' else locked_until end
      where account_id = p_account;
    perform private.audit_as(p_account, 'pin_failed', 'account', p_account);
  end if;
end $$;

-- ---------------------------------------------------------------------------------------------
-- Recovery with a one-time reset code issued privately by the school
-- ---------------------------------------------------------------------------------------------
-- SD: new PIN on this device. All other devices are revoked, as are existing sessions (by the server).
create or replace function public.svc_reset_pin(p_code_hash text, p_username text, p_pin_hash text,
  p_device_hash text, p_label text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v private.invitations;
begin
  if not private.valid_hash(p_device_hash) then return jsonb_build_object('ok', false, 'reason', 'invalid_code'); end if;
  v := private.open_invitation(p_code_hash, 'reset', true);
  if v.id is null or not exists (select 1 from private.accounts a join private.login_identities i on i.account_id = a.id
       where a.id = v.account_id and a.username = lower(trim(p_username)) and a.status = 'active'
         and i.method = 'sd_pin' and i.revoked_at is null) then
    return jsonb_build_object('ok', false, 'reason', 'invalid_code');
  end if;
  update private.pin_credentials set pin_hash = p_pin_hash, failed_count = 0, locked_until = null, updated_at = now()
    where account_id = v.account_id;
  update private.devices set revoked_at = now() where account_id = v.account_id and revoked_at is null;
  insert into private.devices (account_id, token_hash, label) values (v.account_id, p_device_hash, left(p_label, 40))
    on conflict (account_id, token_hash) do update set revoked_at = null, label = excluded.label;
  update private.invitations set used_at = now() where id = v.id;
  perform private.audit_as(v.account_id, 'pin_reset', 'account', v.account_id);
  return jsonb_build_object('ok', true, 'account_id', v.account_id);
end $$;

-- SMP/SMA: claim a reset code; the server sets the new password and releases on failure.
create or replace function public.svc_claim_password_reset(p_code_hash text, p_username text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v private.invitations;
begin
  v := private.open_invitation(p_code_hash, 'reset', true);
  if v.id is null or not exists (select 1 from private.accounts a join private.login_identities i on i.account_id = a.id
       where a.id = v.account_id and a.username = lower(trim(p_username)) and a.status = 'active'
         and i.method = 'username_password' and i.revoked_at is null) then
    return jsonb_build_object('ok', false, 'reason', 'invalid_code');
  end if;
  update private.invitations set used_at = now() where id = v.id;
  perform private.audit_as(v.account_id, 'password_reset', 'account', v.account_id);
  return jsonb_build_object('ok', true, 'account_id', v.account_id, 'invitation_id', v.id);
end $$;

create or replace function public.svc_release_password_reset(p_account uuid, p_invitation uuid) returns void
language sql security definer set search_path = '' as $$
  update private.invitations set used_at = null
  where id = p_invitation and account_id = p_account and purpose = 'reset' and revoked_at is null
$$;

-- Ends every session of an account (after a reset, revocation or suspension).
create or replace function public.svc_revoke_sessions(p_account uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from auth.sessions where user_id = p_account;
  perform private.audit_as(p_account, 'sessions_revoked', 'account', p_account);
end $$;

-- ---------------------------------------------------------------------------------------------
-- Bridging new accounts to existing features
-- ---------------------------------------------------------------------------------------------
-- Called after the auth user exists. Grants the generic student role used by existing features
-- (each feature still checks level through the functions below) and, only in demo mode, the
-- demo flag that existing demo-only features require.
create or replace function public.svc_prepare_account_login(p_account uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from auth.users u where u.id = p_account) then return; end if;
  if exists (select 1 from private.student_memberships m where m.account_id = p_account) then
    insert into private.memberships (user_id, role) values (p_account, 'student') on conflict do nothing;
  end if;
  if coalesce((select s.value from private.application_settings s where s.key = 'demo_mode'), 'false') = 'true' then
    insert into private.demo_accounts (user_id) values (p_account) on conflict do nothing;
  end if;
end $$;

create or replace function private.is_sd_student(p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_user is not null and (
    (exists (select 1 from private.memberships m join private.student_profiles p on p.user_id = m.user_id
             where m.user_id = p_user and m.role = 'student' and p.grade between 1 and 6)
     and not exists (select 1 from private.student_memberships sm where sm.account_id = p_user))
    or (private.account_status(p_user) ->> 'state' = 'active' and private.account_status(p_user) ->> 'level' = 'sd'))
$$;

-- Social features: legacy profile (age 13+, grade 7–12) or one active, verified, consented
-- SMP/SMA membership. Ended memberships lose access immediately.
create or replace function private.can_socialize() returns boolean
language sql stable security definer set search_path = '' as $$
  select private.has_role('student') and (
    (exists (select 1 from private.student_profiles p
             where p.user_id = (select auth.uid()) and p.birth_date <= current_date - interval '13 years'
               and p.grade between 7 and 12)
     and not exists (select 1 from private.student_memberships sm where sm.account_id = (select auth.uid())))
    or (private.account_status((select auth.uid())) ->> 'state' = 'active'
        and private.account_status((select auth.uid())) ->> 'level' in ('smp', 'sma')))
$$;

-- ---------------------------------------------------------------------------------------------
-- Student-facing device control
-- ---------------------------------------------------------------------------------------------
create or replace function public.my_devices()
returns table (id uuid, label text, created_at timestamptz, last_seen_at timestamptz, revoked_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select d.id, d.label, d.created_at, d.last_seen_at, d.revoked_at from private.devices d
  where d.account_id = (select auth.uid()) order by d.revoked_at nulls first, d.created_at desc
$$;

create or replace function public.revoke_my_device(p_device uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid());
begin
  if v_uid is null then raise exception 'Not authorized' using errcode = '42501'; end if;
  update private.devices set revoked_at = now() where id = p_device and account_id = v_uid and revoked_at is null;
  if found then perform private.audit_as(v_uid, 'device_revoked', 'account', v_uid); end if;
  return found;
end $$;

-- ---------------------------------------------------------------------------------------------
-- Privileges
-- ---------------------------------------------------------------------------------------------
revoke all on function private.open_invitation(text, text, boolean), private.valid_hash(text)
  from public, anon, authenticated;
revoke all on function public.svc_preview_username_activation(text),
  public.svc_claim_sd_activation(text, text, text, text, text),
  public.svc_register_device(text, text, text, text),
  public.svc_pin_login_target(text, text, text),
  public.svc_record_pin_result(uuid, boolean, text),
  public.svc_reset_pin(text, text, text, text, text),
  public.svc_claim_password_reset(text, text),
  public.svc_release_password_reset(uuid, uuid),
  public.svc_prepare_account_login(uuid),
  public.svc_revoke_sessions(uuid)
  from public, anon, authenticated;
grant execute on function public.svc_preview_username_activation(text),
  public.svc_claim_sd_activation(text, text, text, text, text),
  public.svc_register_device(text, text, text, text),
  public.svc_pin_login_target(text, text, text),
  public.svc_record_pin_result(uuid, boolean, text),
  public.svc_reset_pin(text, text, text, text, text),
  public.svc_claim_password_reset(text, text),
  public.svc_release_password_reset(uuid, uuid),
  public.svc_prepare_account_login(uuid),
  public.svc_revoke_sessions(uuid)
  to service_role;
revoke all on function public.my_devices(), public.revoke_my_device(uuid) from public, anon, authenticated;
grant execute on function public.my_devices(), public.revoke_my_device(uuid) to authenticated;
-- can_socialize keeps its original grant to authenticated; is_sd_student stays private.
