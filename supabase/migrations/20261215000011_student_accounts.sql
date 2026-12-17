-- SAVORA v2: school-provisioned student accounts, login identities and activation codes.
-- Fictional prototype only. Additive: no existing table, row or function result is removed.
-- Rollback: see docs/student-accounts.md ("Membatalkan migrasi 11").
--
-- Trust model
--   * Activation codes, card tokens and device tokens are generated and hashed (SHA-256, hex) on the
--     app server. Plain values never reach the database, logs or URLs.
--   * Google ID tokens are verified on the app server. svc_* functions are executable only by
--     service_role and receive already-verified claims. They never create accounts.
--   * An account is linked to a Google identity only through (issuer, subject), never by email.
--   * Authenticated students only read their own status; access is re-derived on every call.

create extension if not exists btree_gist with schema extensions;
grant usage on schema private to service_role;

-- ---------------------------------------------------------------------------------------------
-- 1. Entities
-- ---------------------------------------------------------------------------------------------
create table private.schools (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 3 and 120),
  institution_ref text unique check (institution_ref is null or length(institution_ref) <= 40),
  status text not null default 'pending' check (status in ('pending', 'verified', 'suspended')),
  institution_id uuid unique references private.institutions(id),
  created_at timestamptz not null default now()
);

-- Account id is stable and becomes the auth.users id once a login method is activated.
-- No FK to auth.users: accounts are provisioned before any login exists.
create table private.accounts (
  id uuid primary key default gen_random_uuid(),
  username text unique check (username ~ '^[a-z][a-z0-9]{3,19}$'),
  display_name text check (display_name is null or length(display_name) between 1 and 40),
  status text not null default 'provisioned'
    check (status in ('provisioned', 'active', 'suspended', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table private.school_classes (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references private.schools(id),
  level text not null check (level in ('sd', 'smp', 'sma')),
  name text not null check (name ~ '^[0-9]{1,2}[A-Z0-9 -]{0,8}$'),
  academic_year text not null check (academic_year ~ '^[0-9]{4}/[0-9]{4}$'),
  unique (school_id, level, name, academic_year),
  unique (id, school_id)
);

-- Local student record. local_code is text so leading zeros survive; never recycled.
create table private.school_students (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references private.schools(id),
  local_code text not null check (local_code ~ '^[A-Za-z0-9-]{1,20}$'),
  account_id uuid not null references private.accounts(id),
  nickname text not null check (length(nickname) between 1 and 40),
  school_email text check (school_email is null or school_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  created_at timestamptz not null default now(),
  unique (school_id, local_code),
  unique (school_id, account_id)
);

create table private.student_memberships (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references private.accounts(id),
  school_id uuid not null references private.schools(id),
  class_id uuid not null,
  level text not null check (level in ('sd', 'smp', 'sma')),
  starts_on date not null default current_date,
  ends_on date check (ends_on is null or ends_on >= starts_on),
  status text not null default 'active' check (status in ('pending', 'active', 'ended')),
  created_at timestamptz not null default now(),
  foreign key (class_id, school_id) references private.school_classes(id, school_id),
  -- Version 1: at most one active period per account, across all schools.
  constraint one_active_membership exclude using gist (
    account_id with =,
    daterange(starts_on, coalesce(ends_on, 'infinity'::date), '[]') with &&
  ) where (status = 'active')
);

create table private.login_identities (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references private.accounts(id),
  method text not null check (method in ('google', 'username_password', 'sd_pin')),
  issuer text,
  subject text,
  google_kind text check (google_kind in ('personal', 'institution')),
  email text,
  hosted_domain text,
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  check ((method = 'google') = (issuer is not null and subject is not null and google_kind is not null)),
  -- One Google identity belongs to one account forever; a revoked link is never silently reused.
  unique (issuer, subject)
);
create unique index login_identities_one_active_method
  on private.login_identities (account_id, method) where revoked_at is null and method <> 'google';

-- Newest row whose effective_from has passed applies. No row = username only, Google disabled.
create table private.login_policies (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references private.schools(id),
  level text not null check (level in ('smp', 'sma')),
  allow_personal_google boolean not null default false,
  allow_institution_google boolean not null default false,
  institution_domains text[] not null default '{}'
    check (array_position(institution_domains, null) is null),
  allow_username boolean not null default true,
  effective_from timestamptz not null default now(),
  created_by uuid,
  created_at timestamptz not null default now()
);

create table private.consents (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references private.accounts(id),
  scope text not null check (scope in ('student_data', 'personal_google')),
  version text not null check (length(version) <= 20),
  status text not null check (status in ('pending', 'granted', 'withdrawn')),
  recorded_at timestamptz not null default now()
);

create table private.invitations (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references private.accounts(id),
  school_id uuid not null references private.schools(id),
  purpose text not null check (purpose in ('activation', 'reset', 'device')),
  code_hash text not null unique check (code_hash ~ '^[0-9a-f]{64}$'),
  expires_at timestamptz not null,
  used_at timestamptz,
  revoked_at timestamptz,
  created_by uuid,
  created_at timestamptz not null default now()
);
-- Issuing a replacement must revoke the previous open code first.
create unique index invitations_one_open
  on private.invitations (account_id, purpose) where used_at is null and revoked_at is null;

create table private.student_cards (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references private.accounts(id),
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);

create table private.devices (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references private.accounts(id),
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  label text check (label is null or length(label) <= 40),
  created_at timestamptz not null default now(),
  last_seen_at timestamptz,
  revoked_at timestamptz
);

create table private.staff_assignments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  school_id uuid not null references private.schools(id),
  role text not null check (role in ('school_admin', 'homeroom', 'recovery_officer')),
  class_id uuid,
  starts_on date not null default current_date,
  ends_on date check (ends_on is null or ends_on >= starts_on),
  foreign key (class_id, school_id) references private.school_classes(id, school_id)
);

create table private.guardian_links (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references private.accounts(id),
  contact_label text not null check (length(contact_label) <= 60),
  scope text not null check (scope in ('activation', 'recovery')),
  status text not null default 'pending' check (status in ('pending', 'verified', 'revoked')),
  created_at timestamptz not null default now()
);

-- Rate limiting. key_hash is a server-side hash of e.g. activation subject or source address.
create table private.auth_attempts (
  id bigint generated always as identity primary key,
  key_hash text not null check (key_hash ~ '^[0-9a-f]{64}$'),
  kind text not null check (kind in ('activation_code', 'login', 'recovery', 'device')),
  created_at timestamptz not null default now()
);
create index auth_attempts_lookup on private.auth_attempts (key_hash, kind, created_at desc);

-- Conflicts are held for human review instead of being merged automatically.
create table private.identity_conflicts (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('google_already_linked', 'membership_overlap', 'import_ambiguous')),
  account_id uuid,
  school_id uuid,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

do $$
declare t text;
begin
  foreach t in array array['schools', 'accounts', 'school_classes', 'school_students',
    'student_memberships', 'login_identities', 'login_policies', 'consents', 'invitations',
    'student_cards', 'devices', 'staff_assignments', 'guardian_links', 'auth_attempts',
    'identity_conflicts'] loop
    execute format('alter table private.%I enable row level security', t);
    execute format('revoke all on private.%I from public, anon, authenticated', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------------------------------
-- 2. Compatibility with existing demo accounts
-- ---------------------------------------------------------------------------------------------
-- Existing student users get an account row with the same id. Nothing is merged by name or email.
-- They have no new-style membership, so my_experience_roles keeps using the legacy profile.
insert into private.accounts (id, status)
select distinct m.user_id, 'active' from private.memberships m where m.role = 'student'
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------------------------
-- 3. Helpers
-- ---------------------------------------------------------------------------------------------
create or replace function private.audit_as(p_actor uuid, p_action text, p_entity text,
  p_entity_id uuid, p_detail jsonb default '{}'::jsonb) returns void
language sql security definer set search_path = '' as $$
  insert into private.audit_log (actor_id, action, entity, entity_id, detail)
  values (p_actor, p_action, p_entity, p_entity_id, p_detail)
$$;

create or replace function private.active_memberships(p_account uuid)
returns setof private.student_memberships
language sql stable security definer set search_path = '' as $$
  select * from private.student_memberships m
  where m.account_id = p_account and m.status = 'active'
    and m.starts_on <= current_date and (m.ends_on is null or m.ends_on >= current_date)
$$;

create or replace function private.consent_granted(p_account uuid, p_scope text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select c.status = 'granted' from private.consents c
    where c.account_id = p_account and c.scope = p_scope
    order by c.recorded_at desc, c.id desc limit 1), false)
$$;

create or replace function private.current_login_policy(p_school uuid, p_level text)
returns private.login_policies
language sql stable security definer set search_path = '' as $$
  select * from private.login_policies p
  where p.school_id = p_school and p.level = p_level and p.effective_from <= now()
  order by p.effective_from desc, p.created_at desc limit 1
$$;

-- Single source of truth for where a student may go. Never trusts client input.
create or replace function private.account_status(p_account uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_account private.accounts;
  v_count integer;
  v_member private.student_memberships;
  v_school text;
begin
  select * into v_account from private.accounts a where a.id = p_account;
  if not found then return jsonb_build_object('state', 'no_account'); end if;
  if v_account.status in ('suspended', 'closed') then
    return jsonb_build_object('state', 'suspended');
  end if;
  if not exists (select 1 from private.student_memberships m where m.account_id = p_account) then
    return jsonb_build_object('state', 'legacy');
  end if;
  select count(*) into v_count from private.active_memberships(p_account);
  if v_count = 0 then
    return jsonb_build_object('state', case when exists (select 1 from private.student_memberships m
      where m.account_id = p_account and m.status = 'pending') then 'pending' else 'no_membership' end);
  end if;
  if v_count > 1 then return jsonb_build_object('state', 'multiple'); end if;
  select * into v_member from private.active_memberships(p_account);
  select s.status into v_school from private.schools s where s.id = v_member.school_id;
  if v_school is distinct from 'verified' then return jsonb_build_object('state', 'school_unverified'); end if;
  if not private.consent_granted(p_account, 'student_data') then
    return jsonb_build_object('state', 'consent_pending');
  end if;
  return jsonb_build_object('state', 'active', 'level', v_member.level);
end $$;

-- Shared checks for an activation code. Does not consume anything.
-- Returns a reason code only; never the owner's name, class or school.
create or replace function private.check_activation(p_code_hash text, p_method text,
  p_google_kind text default null, p_email text default null, p_email_verified boolean default false,
  p_hosted_domain text default null, p_lock boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_inv private.invitations;
  v_member private.student_memberships;
  v_policy private.login_policies;
  v_school text;
  v_count integer;
  v_school_email text;
begin
  if p_code_hash is null or p_code_hash !~ '^[0-9a-f]{64}$' then
    return jsonb_build_object('ok', false, 'reason', 'invalid_code');
  end if;
  if p_lock then
    select * into v_inv from private.invitations i where i.code_hash = p_code_hash for update;
  else
    select * into v_inv from private.invitations i where i.code_hash = p_code_hash;
  end if;
  if not found or v_inv.purpose <> 'activation' or v_inv.revoked_at is not null
     or v_inv.used_at is not null or v_inv.expires_at <= now() then
    return jsonb_build_object('ok', false, 'reason', 'invalid_code');
  end if;
  if exists (select 1 from private.accounts a where a.id = v_inv.account_id and a.status <> 'provisioned') then
    -- First activation code never takes over an account that is already active.
    return jsonb_build_object('ok', false, 'reason', 'invalid_code');
  end if;
  select s.status into v_school from private.schools s where s.id = v_inv.school_id;
  if v_school is distinct from 'verified' then
    return jsonb_build_object('ok', false, 'reason', 'school_unavailable');
  end if;
  select count(*) into v_count from private.active_memberships(v_inv.account_id) m
    where m.school_id = v_inv.school_id;
  if v_count <> 1 then return jsonb_build_object('ok', false, 'reason', 'membership_unavailable'); end if;
  select * into v_member from private.active_memberships(v_inv.account_id) m
    where m.school_id = v_inv.school_id;

  if p_method = 'google' then
    if v_member.level = 'sd' then return jsonb_build_object('ok', false, 'reason', 'method_not_allowed'); end if;
    v_policy := private.current_login_policy(v_inv.school_id, v_member.level);
    if v_policy.id is null then return jsonb_build_object('ok', false, 'reason', 'method_not_allowed'); end if;
    if p_google_kind = 'personal' then
      if not v_policy.allow_personal_google then
        return jsonb_build_object('ok', false, 'reason', 'personal_google_not_allowed');
      end if;
      if not private.consent_granted(v_inv.account_id, 'personal_google') then
        return jsonb_build_object('ok', false, 'reason', 'consent_pending');
      end if;
    elsif p_google_kind = 'institution' then
      if not v_policy.allow_institution_google or p_hosted_domain is null
         or not (lower(p_hosted_domain) = any (select lower(d) from unnest(v_policy.institution_domains) d)) then
        return jsonb_build_object('ok', false, 'reason', 'domain_not_allowed');
      end if;
      select st.school_email into v_school_email from private.school_students st
        where st.school_id = v_inv.school_id and st.account_id = v_inv.account_id;
      if not coalesce(p_email_verified, false) or v_school_email is null or p_email is null
         or lower(v_school_email) <> lower(p_email) then
        return jsonb_build_object('ok', false, 'reason', 'email_mismatch');
      end if;
    else
      return jsonb_build_object('ok', false, 'reason', 'method_not_allowed');
    end if;
  elsif p_method = 'username_password' then
    if v_member.level = 'sd' then return jsonb_build_object('ok', false, 'reason', 'method_not_allowed'); end if;
    v_policy := private.current_login_policy(v_inv.school_id, v_member.level);
    if v_policy.id is not null and not v_policy.allow_username then
      return jsonb_build_object('ok', false, 'reason', 'method_not_allowed');
    end if;
  elsif p_method = 'sd_pin' then
    if v_member.level <> 'sd' then return jsonb_build_object('ok', false, 'reason', 'method_not_allowed'); end if;
  else
    return jsonb_build_object('ok', false, 'reason', 'method_not_allowed');
  end if;

  if not private.consent_granted(v_inv.account_id, 'student_data') then
    return jsonb_build_object('ok', false, 'reason', 'consent_pending');
  end if;
  return jsonb_build_object('ok', true, 'invitation_id', v_inv.id, 'account_id', v_inv.account_id,
    'level', v_member.level);
end $$;

-- ---------------------------------------------------------------------------------------------
-- 4. Server-only functions (service_role). Exposed in public so the server can call them via RPC.
-- ---------------------------------------------------------------------------------------------

-- Records one attempt and reports whether the caller is still under the limit.
create or replace function public.svc_note_attempt(p_key_hash text, p_kind text,
  p_window_seconds integer, p_max integer) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_count integer;
begin
  if p_window_seconds not between 1 and 86400 or p_max not between 1 and 1000 then
    raise exception 'Invalid limit' using errcode = '22023';
  end if;
  insert into private.auth_attempts (key_hash, kind) values (p_key_hash, p_kind);
  select count(*) into v_count from private.auth_attempts a
    where a.key_hash = p_key_hash and a.kind = p_kind
      and a.created_at > now() - make_interval(secs => p_window_seconds);
  return v_count <= p_max;
end $$;

-- Looks up a verified Google identity. Never creates or links anything.
create or replace function public.svc_resolve_google_identity(p_issuer text, p_subject text)
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_identity private.login_identities;
begin
  select * into v_identity from private.login_identities i
    where i.issuer = p_issuer and i.subject = p_subject;
  if not found then return jsonb_build_object('linked', false); end if;
  if v_identity.revoked_at is not null then
    return jsonb_build_object('linked', true, 'account_id', null, 'status', jsonb_build_object('state', 'suspended'));
  end if;
  return jsonb_build_object('linked', true, 'account_id', v_identity.account_id,
    'status', private.account_status(v_identity.account_id));
end $$;

create or replace function public.svc_check_activation(p_code_hash text, p_method text,
  p_google_kind text default null, p_email text default null, p_email_verified boolean default false,
  p_hosted_domain text default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_result jsonb;
begin
  v_result := private.check_activation(p_code_hash, p_method, p_google_kind, p_email,
    p_email_verified, p_hosted_domain, false);
  -- The caller only needs to know if the code works and where it leads.
  return v_result - 'invitation_id' - 'account_id';
end $$;

-- Atomically links a verified Google identity to the provisioned account and consumes the code.
-- Concurrent calls with the same code serialize on the invitation row lock: exactly one wins.
create or replace function public.svc_claim_google_activation(p_code_hash text, p_issuer text,
  p_subject text, p_google_kind text, p_email text, p_email_verified boolean,
  p_hosted_domain text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_check jsonb;
  v_account uuid;
  v_invitation uuid;
begin
  if p_issuer is null or p_subject is null or length(p_subject) > 255 then
    return jsonb_build_object('ok', false, 'reason', 'invalid_identity');
  end if;
  if exists (select 1 from private.login_identities i where i.issuer = p_issuer and i.subject = p_subject) then
    -- Already owned by an account (possibly another student): never move or merge it.
    insert into private.identity_conflicts (kind) values ('google_already_linked');
    return jsonb_build_object('ok', false, 'reason', 'identity_already_linked');
  end if;
  v_check := private.check_activation(p_code_hash, 'google', p_google_kind, p_email,
    p_email_verified, p_hosted_domain, true);
  if not (v_check ->> 'ok')::boolean then return v_check; end if;
  v_account := (v_check ->> 'account_id')::uuid;
  v_invitation := (v_check ->> 'invitation_id')::uuid;

  update private.accounts set status = 'active', updated_at = now()
    where id = v_account and status = 'provisioned';
  if not found then return jsonb_build_object('ok', false, 'reason', 'invalid_code'); end if;
  insert into private.login_identities (account_id, method, issuer, subject, google_kind, email, hosted_domain)
    values (v_account, 'google', p_issuer, p_subject, p_google_kind, lower(p_email), lower(p_hosted_domain));
  update private.invitations set used_at = now() where id = v_invitation and used_at is null;
  if not found then raise exception 'Invitation already used' using errcode = '40001'; end if;
  perform private.audit_as(v_account, 'google_linked', 'account', v_account,
    jsonb_build_object('kind', p_google_kind));
  return jsonb_build_object('ok', true, 'account_id', v_account, 'level', v_check ->> 'level');
exception when unique_violation then
  -- A concurrent claim linked this identity first. Whole transaction is rolled back.
  return jsonb_build_object('ok', false, 'reason', 'identity_already_linked');
end $$;

-- Claims a code for username + password activation. The server sets the password afterwards and
-- calls svc_release_username_claim if that fails, so a code is never burnt without a usable login.
create or replace function public.svc_claim_username_activation(p_code_hash text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_check jsonb;
  v_account uuid;
  v_username text;
begin
  v_check := private.check_activation(p_code_hash, 'username_password', p_lock => true);
  if not (v_check ->> 'ok')::boolean then return v_check; end if;
  v_account := (v_check ->> 'account_id')::uuid;
  select a.username into v_username from private.accounts a where a.id = v_account;
  if v_username is null then return jsonb_build_object('ok', false, 'reason', 'membership_unavailable'); end if;
  update private.accounts set status = 'active', updated_at = now()
    where id = v_account and status = 'provisioned';
  if not found then return jsonb_build_object('ok', false, 'reason', 'invalid_code'); end if;
  insert into private.login_identities (account_id, method) values (v_account, 'username_password');
  update private.invitations set used_at = now() where id = (v_check ->> 'invitation_id')::uuid;
  perform private.audit_as(v_account, 'username_activated', 'account', v_account);
  return jsonb_build_object('ok', true, 'account_id', v_account, 'username', v_username,
    'level', v_check ->> 'level', 'invitation_id', v_check ->> 'invitation_id');
end $$;

create or replace function public.svc_release_username_claim(p_account uuid, p_invitation uuid)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from private.login_identities
    where account_id = p_account and method = 'username_password' and revoked_at is null;
  update private.accounts set status = 'provisioned', updated_at = now() where id = p_account;
  update private.invitations set used_at = null
    where id = p_invitation and account_id = p_account and revoked_at is null;
  perform private.audit_as(p_account, 'username_activation_released', 'account', p_account);
end $$;

-- Maps a typed username to the account that may sign in with it. Returns nothing for unknown,
-- inactive or not-yet-activated usernames so the response does not reveal who exists.
create or replace function public.svc_username_login_target(p_username text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_account private.accounts;
begin
  select * into v_account from private.accounts a
    where a.username = lower(trim(p_username)) and a.status = 'active';
  if not found then return null; end if;
  if exists (select 1 from private.login_identities i where i.account_id = v_account.id
             and i.method = 'username_password' and i.revoked_at is null) then
    return jsonb_build_object('account_id', v_account.id, 'method', 'username_password');
  end if;
  if exists (select 1 from private.login_identities i where i.account_id = v_account.id
             and i.method = 'sd_pin' and i.revoked_at is null) then
    return jsonb_build_object('account_id', v_account.id, 'method', 'sd_pin');
  end if;
  return null;
end $$;

-- ---------------------------------------------------------------------------------------------
-- 5. Authenticated read of the caller's own status, and role resolution
-- ---------------------------------------------------------------------------------------------
create or replace function public.my_student_status() returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when (select auth.uid()) is null then jsonb_build_object('state', 'no_account')
    else private.account_status((select auth.uid())) end
$$;

-- Same contract as before. New-style students get their role only from exactly one active,
-- verified, consented membership. Legacy profiles apply only to accounts without new memberships.
create or replace function public.my_experience_roles() returns text[]
language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(role order by role), array[]::text[]) from (
    select case
      when p.grade between 1 and 6 then 'student_sd'
      when p.grade between 7 and 9 then 'student_smp'
      when p.grade between 10 and 12 then 'student_sma'
    end as role
    from private.student_profiles p
    join private.memberships m on m.user_id = p.user_id and m.role = 'student'
    where p.user_id = (select auth.uid()) and p.grade between 1 and 12
      and not exists (select 1 from private.student_memberships sm where sm.account_id = p.user_id)
      and not exists (select 1 from private.accounts a where a.id = p.user_id and a.status in ('suspended', 'closed'))
    union all
    select 'student_' || (private.account_status((select auth.uid())) ->> 'level')
    where private.account_status((select auth.uid())) ->> 'state' = 'active'
    union all
    select 'school' from private.memberships m
    where m.user_id = (select auth.uid()) and m.role = 'school'
    union all
    select 'government' from private.government_memberships g
    where g.user_id = (select auth.uid())
  ) roles
$$;

-- ---------------------------------------------------------------------------------------------
-- 6. Privileges
-- ---------------------------------------------------------------------------------------------
revoke all on function private.audit_as(uuid, text, text, uuid, jsonb),
  private.active_memberships(uuid), private.consent_granted(uuid, text),
  private.current_login_policy(uuid, text), private.account_status(uuid),
  private.check_activation(text, text, text, text, boolean, text, boolean)
  from public, anon, authenticated;

revoke all on function public.svc_note_attempt(text, text, integer, integer),
  public.svc_resolve_google_identity(text, text),
  public.svc_check_activation(text, text, text, text, boolean, text),
  public.svc_claim_google_activation(text, text, text, text, text, boolean, text),
  public.svc_claim_username_activation(text),
  public.svc_release_username_claim(uuid, uuid),
  public.svc_username_login_target(text)
  from public, anon, authenticated;
grant execute on function public.svc_note_attempt(text, text, integer, integer),
  public.svc_resolve_google_identity(text, text),
  public.svc_check_activation(text, text, text, text, boolean, text),
  public.svc_claim_google_activation(text, text, text, text, text, boolean, text),
  public.svc_claim_username_activation(text),
  public.svc_release_username_claim(uuid, uuid),
  public.svc_username_login_target(text)
  to service_role;

revoke all on function public.my_student_status(), public.my_experience_roles() from public, anon, authenticated;
grant execute on function public.my_student_status(), public.my_experience_roles() to authenticated;
