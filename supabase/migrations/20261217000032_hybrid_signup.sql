-- SAVORA: hybrid sign-up (product rule, 17 Dec 2026, chosen by the project owner).
-- Students of every level can start without a school code. Linking a school is optional, can happen
-- at any time, and is verified: it needs the student's own code from the school (the same per-student
-- activation code the school already issues). Reporting and protection work without a school.
--   * SMP and SMA: personal Google, then grade and city (SMP already had this since migration 27).
--   * SD: a parent or guardian signs in with their own Google, consents, picks grade and city and sets
--     the child's PIN. The child gets a generated username (no real names) and this device.
--     The guardian can later register a new device or reset the PIN; the guardian never signs in
--     as the child and never sees the child's activity.
--   * Self sign-up accounts sit in a per-city "Pendaftaran Mandiri" school (verified, no staff, no
--     institution), as in migration 27. Linking a school ends that membership and moves the school's
--     records onto the existing account (private.transfer_plan, migration 15).
--   * Linked students also get a school leaderboard (learning_rank scope 'sekolah').
-- Additive: no tables or rows are deleted. Fictional prototype only.

-- ---------------------------------------------------------------------------------------------
-- 1. Self sign-up "schools" hold every level; give them a level-neutral name.
-- ---------------------------------------------------------------------------------------------
update private.schools s set name = 'Pendaftaran Mandiri ' || r.name
  from private.regions r
  where s.self_signup and r.code = s.region_code and s.name like 'Pendaftaran Mandiri SMP %';

-- The per-city self sign-up school and its grade class for this academic year (created on first use).
create or replace function private.self_signup_class(p_level text, p_grade integer, p_city text,
  out o_school uuid, out o_class uuid)
language plpgsql security definer set search_path = '' as $$
declare
  v_city private.regions;
  v_year text := private.current_academic_year();
begin
  select * into v_city from private.regions r where r.code = p_city and r.kind = 'kota';
  if not found then return; end if;
  select s.id into o_school from private.schools s where s.self_signup and s.region_code = v_city.code;
  if o_school is null then
    insert into private.schools (name, status, region_code, self_signup)
      values ('Pendaftaran Mandiri ' || v_city.name, 'verified', v_city.code, true)
      on conflict do nothing returning id into o_school;
    if o_school is null then
      select s.id into o_school from private.schools s where s.self_signup and s.region_code = v_city.code;
    end if;
  end if;
  insert into private.school_classes as c (school_id, level, name, academic_year)
    values (o_school, p_level, p_grade || ' MANDIRI', v_year)
    on conflict on constraint school_classes_school_id_level_name_academic_year_key do nothing;
  select c.id into o_class from private.school_classes c
    where c.school_id = o_school and c.level = p_level and c.name = p_grade || ' MANDIRI' and c.academic_year = v_year;
end $$;

-- True when the account has an active membership in a real (not self sign-up) school.
create or replace function private.school_linked(p_account uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.active_memberships(p_account) m
                 join private.schools s on s.id = m.school_id
                 where not s.self_signup and s.status = 'verified')
$$;

-- ---------------------------------------------------------------------------------------------
-- 2. SMP and SMA self sign-up with the student's own Google account.
-- ---------------------------------------------------------------------------------------------
create or replace function public.svc_self_register(p_level text, p_issuer text, p_subject text, p_google_kind text,
  p_email text, p_email_verified boolean, p_hosted_domain text, p_grade integer, p_city text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_place record;
  v_account uuid;
begin
  if p_level not in ('smp', 'sma') then return jsonb_build_object('ok', false, 'reason', 'invalid_level'); end if;
  if p_issuer is null or p_subject is null or length(p_subject) > 255
     or p_google_kind not in ('personal', 'institution') then
    return jsonb_build_object('ok', false, 'reason', 'invalid_identity');
  end if;
  if not coalesce(p_email_verified, false) then
    return jsonb_build_object('ok', false, 'reason', 'email_unverified');
  end if;
  if p_grade is null or (p_level = 'smp' and p_grade not between 7 and 9)
     or (p_level = 'sma' and p_grade not between 10 and 12) then
    return jsonb_build_object('ok', false, 'reason', 'invalid_grade');
  end if;
  if exists (select 1 from private.login_identities i where i.issuer = p_issuer and i.subject = p_subject) then
    insert into private.identity_conflicts (kind) values ('google_already_linked');
    return jsonb_build_object('ok', false, 'reason', 'identity_already_linked');
  end if;
  select * into v_place from private.self_signup_class(p_level, p_grade, p_city);
  if v_place.o_class is null then return jsonb_build_object('ok', false, 'reason', 'invalid_city'); end if;

  insert into private.accounts (status) values ('active') returning id into v_account;
  insert into private.school_students (school_id, local_code, account_id, nickname)
    values (v_place.o_school, 'M' || substr(replace(v_account::text, '-', ''), 1, 19), v_account, 'Siswa mandiri');
  insert into private.student_memberships (account_id, school_id, class_id, level)
    values (v_account, v_place.o_school, v_place.o_class, p_level);
  insert into private.consents (account_id, scope, version, status) values
    (v_account, 'student_data', 'mandiri-1', 'granted'),
    (v_account, 'personal_google', 'mandiri-1', 'granted');
  insert into private.login_identities (account_id, method, issuer, subject, google_kind, email, hosted_domain)
    values (v_account, 'google', p_issuer, p_subject, p_google_kind, lower(p_email), lower(p_hosted_domain));
  perform private.audit_as(v_account, p_level || '_self_signup', 'account', v_account,
    jsonb_build_object('grade', p_grade, 'city', p_city));
  return jsonb_build_object('ok', true, 'account_id', v_account);
exception when unique_violation then
  return jsonb_build_object('ok', false, 'reason', 'identity_already_linked');
end $$;

-- ---------------------------------------------------------------------------------------------
-- 3. SD self sign-up by a parent or guardian.
-- ---------------------------------------------------------------------------------------------
-- A guardian's Google identity. It is never a login method for a student account.
create table private.guardian_identities (
  id uuid primary key default gen_random_uuid(),
  issuer text not null check (length(issuer) <= 200),
  subject text not null check (length(subject) <= 255),
  email text check (email is null or length(email) <= 254),
  created_at timestamptz not null default now(),
  unique (issuer, subject)
);

create table private.guardian_children (
  guardian_id uuid not null references private.guardian_identities(id) on delete cascade,
  account_id uuid not null references private.accounts(id),
  consent_version text not null check (length(consent_version) <= 20),
  consented_at timestamptz not null default now(),
  revoked_at timestamptz,
  primary key (guardian_id, account_id)
);

alter table private.guardian_identities enable row level security;
alter table private.guardian_children enable row level security;
revoke all on private.guardian_identities, private.guardian_children from public, anon, authenticated;

-- Username without real names: animal + four digits, e.g. "rubah4821".
create or replace function private.new_sd_username() returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  animals text[] := array['rubah', 'kucing', 'panda', 'penyu', 'rusa', 'koala', 'paus', 'kancil', 'merak', 'bangau', 'lumba', 'elang'];
  v text;
begin
  for i in 1..60 loop
    v := animals[1 + floor(random() * cardinality(animals))::int] || lpad(floor(random() * 10000)::int::text, 4, '0');
    if not exists (select 1 from private.accounts a where a.username = v) then return v; end if;
  end loop;
  raise exception 'No free username' using errcode = '40001';
end $$;

create or replace function private.guardian_id(p_issuer text, p_subject text) returns uuid
language sql stable security definer set search_path = '' as $$
  select g.id from private.guardian_identities g where g.issuer = p_issuer and g.subject = p_subject
$$;

-- Service role only, after the app server verified the guardian's Google ID token.
create or replace function public.svc_self_register_sd(p_issuer text, p_subject text, p_email text,
  p_email_verified boolean, p_grade integer, p_city text, p_pin_hash text, p_device_hash text, p_label text)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_guardian uuid;
  v_place record;
  v_account uuid;
  v_username text;
begin
  if p_issuer is null or p_subject is null or length(p_subject) > 255 then
    return jsonb_build_object('ok', false, 'reason', 'invalid_identity');
  end if;
  if not coalesce(p_email_verified, false) then
    return jsonb_build_object('ok', false, 'reason', 'email_unverified');
  end if;
  if p_grade is null or p_grade not between 1 and 6 then
    return jsonb_build_object('ok', false, 'reason', 'invalid_grade');
  end if;
  if p_pin_hash is null or p_pin_hash !~ '^scrypt\$' or not private.valid_hash(p_device_hash) then
    return jsonb_build_object('ok', false, 'reason', 'invalid_request');
  end if;
  -- A student's own Google cannot act as a guardian.
  if exists (select 1 from private.login_identities i where i.issuer = p_issuer and i.subject = p_subject
             and i.revoked_at is null) then
    return jsonb_build_object('ok', false, 'reason', 'guardian_is_student');
  end if;
  -- One device belongs to one SD account (devices.token_hash is unique).
  if exists (select 1 from private.devices d where d.token_hash = p_device_hash and d.revoked_at is null) then
    return jsonb_build_object('ok', false, 'reason', 'device_in_use');
  end if;

  insert into private.guardian_identities (issuer, subject, email) values (p_issuer, p_subject, lower(p_email))
    on conflict (issuer, subject) do update set email = excluded.email
    returning id into v_guardian;
  perform 1 from private.guardian_identities g where g.id = v_guardian for update;
  if (select count(*) from private.guardian_children c where c.guardian_id = v_guardian and c.revoked_at is null) >= 5 then
    return jsonb_build_object('ok', false, 'reason', 'too_many_children');
  end if;
  select * into v_place from private.self_signup_class('sd', p_grade, p_city);
  if v_place.o_class is null then return jsonb_build_object('ok', false, 'reason', 'invalid_city'); end if;

  v_username := private.new_sd_username();
  insert into private.accounts (status, username) values ('active', v_username) returning id into v_account;
  insert into private.school_students (school_id, local_code, account_id, nickname)
    values (v_place.o_school, 'M' || substr(replace(v_account::text, '-', ''), 1, 19), v_account, 'Siswa mandiri');
  insert into private.student_memberships (account_id, school_id, class_id, level)
    values (v_account, v_place.o_school, v_place.o_class, 'sd');
  insert into private.consents (account_id, scope, version, status) values (v_account, 'student_data', 'wali-1', 'granted');
  insert into private.login_identities (account_id, method) values (v_account, 'sd_pin');
  insert into private.pin_credentials (account_id, pin_hash) values (v_account, p_pin_hash);
  insert into private.devices (account_id, token_hash, label) values (v_account, p_device_hash, left(p_label, 40));
  insert into private.guardian_children (guardian_id, account_id, consent_version) values (v_guardian, v_account, 'wali-1');
  perform private.audit_as(v_account, 'sd_self_signup', 'account', v_account,
    jsonb_build_object('grade', p_grade, 'city', p_city));
  return jsonb_build_object('ok', true, 'account_id', v_account, 'username', v_username);
exception when unique_violation then
  return jsonb_build_object('ok', false, 'reason', 'device_in_use');
end $$;

-- The guardian's children: username, grade and whether a school is linked. Nothing about activity.
create or replace function public.svc_guardian_children(p_issuer text, p_subject text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('account_id', a.id, 'username', a.username,
      'grade', (select i.grade from private.league_identity(a.id) i), 'linked', private.school_linked(a.id))
      order by c.consented_at), '[]'::jsonb)
  from private.guardian_children c
  join private.accounts a on a.id = c.account_id and a.status = 'active'
  where c.guardian_id = private.guardian_id(p_issuer, p_subject) and c.revoked_at is null
$$;

create or replace function private.guardian_owns(p_issuer text, p_subject text, p_account uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.guardian_children c
    join private.accounts a on a.id = c.account_id and a.status = 'active'
    where c.guardian_id = private.guardian_id(p_issuer, p_subject) and c.account_id = p_account and c.revoked_at is null)
$$;

-- This device becomes the child's device (for a new phone or tablet).
create or replace function public.svc_guardian_register_device(p_issuer text, p_subject text, p_account uuid,
  p_device_hash text, p_label text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not private.guardian_owns(p_issuer, p_subject, p_account) or not private.valid_hash(p_device_hash) then
    return jsonb_build_object('ok', false, 'reason', 'not_allowed');
  end if;
  if exists (select 1 from private.devices d where d.token_hash = p_device_hash and d.account_id <> p_account) then
    return jsonb_build_object('ok', false, 'reason', 'device_in_use');
  end if;
  insert into private.devices (account_id, token_hash, label) values (p_account, p_device_hash, left(p_label, 40))
    on conflict (account_id, token_hash) do update set revoked_at = null, label = excluded.label;
  perform private.audit_as(p_account, 'device_registered_by_guardian', 'account', p_account);
  return jsonb_build_object('ok', true);
end $$;

-- New PIN chosen with the guardian; also lifts a lock-out.
create or replace function public.svc_guardian_reset_pin(p_issuer text, p_subject text, p_account uuid, p_pin_hash text)
returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not private.guardian_owns(p_issuer, p_subject, p_account) or p_pin_hash is null or p_pin_hash !~ '^scrypt\$' then
    return jsonb_build_object('ok', false, 'reason', 'not_allowed');
  end if;
  update private.pin_credentials set pin_hash = p_pin_hash, failed_count = 0, locked_until = null, updated_at = now()
    where account_id = p_account;
  if not found then return jsonb_build_object('ok', false, 'reason', 'not_allowed'); end if;
  perform private.audit_as(p_account, 'pin_reset_by_guardian', 'account', p_account);
  return jsonb_build_object('ok', true);
end $$;

-- ---------------------------------------------------------------------------------------------
-- 4. Link a school later. Same verified path as a school transfer (migration 15), but an active
--    membership in a self sign-up school no longer blocks it: it ends in the same transaction.
-- ---------------------------------------------------------------------------------------------
create or replace function private.transfer_plan(p_account uuid, p_code_hash text, p_lock boolean)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_inv private.invitations;
  v_target private.accounts;
  v_member private.student_memberships;
  v_policy private.login_policies;
  v_school private.schools;
  v_username text;
  v_adopt boolean := false;
  v_revoke uuid[] := '{}';
  v_keep integer := 0;
  v_count integer;
  v_has_pin boolean;
  v_school_email text;
  i record;
begin
  if p_code_hash is null or p_code_hash !~ '^[0-9a-f]{64}$' then
    return jsonb_build_object('ok', false, 'reason', 'invalid_code');
  end if;
  if p_lock then
    perform 1 from private.accounts a where a.id = p_account for update;
    select * into v_inv from private.invitations x where x.code_hash = p_code_hash for update;
  else
    select * into v_inv from private.invitations x where x.code_hash = p_code_hash;
  end if;
  if not found or v_inv.purpose <> 'activation' or v_inv.used_at is not null or v_inv.revoked_at is not null
     or v_inv.expires_at <= now() or v_inv.account_id = p_account then
    return jsonb_build_object('ok', false, 'reason', 'invalid_code');
  end if;

  -- The code must belong to an untouched placeholder: provisioned, never signed in.
  select * into v_target from private.accounts a where a.id = v_inv.account_id;
  if v_target.status <> 'provisioned'
     or exists (select 1 from private.login_identities l where l.account_id = v_target.id) then
    return jsonb_build_object('ok', false, 'reason', 'invalid_code');
  end if;

  -- The existing account must be active and not enrolled in a real school (self sign-up is fine).
  if not exists (select 1 from private.accounts a where a.id = p_account and a.status = 'active') then
    return jsonb_build_object('ok', false, 'reason', 'account_unavailable');
  end if;
  if exists (select 1 from private.active_memberships(p_account) m join private.schools s on s.id = m.school_id
             where not s.self_signup)
     or exists (select 1 from private.student_memberships m where m.account_id = p_account and m.status = 'pending') then
    return jsonb_build_object('ok', false, 'reason', 'still_enrolled');
  end if;
  if exists (select 1 from private.school_students st where st.account_id = p_account and st.school_id = v_inv.school_id) then
    return jsonb_build_object('ok', false, 'reason', 'needs_review');
  end if;

  select * into v_school from private.schools s where s.id = v_inv.school_id;
  if v_school.status is distinct from 'verified' or v_school.self_signup then
    return jsonb_build_object('ok', false, 'reason', 'school_unavailable');
  end if;
  select count(*) into v_count from private.active_memberships(v_target.id) m where m.school_id = v_inv.school_id;
  if v_count <> 1 then return jsonb_build_object('ok', false, 'reason', 'membership_unavailable'); end if;
  select * into v_member from private.active_memberships(v_target.id) m where m.school_id = v_inv.school_id;
  if not private.consent_granted(v_target.id, 'student_data') then
    return jsonb_build_object('ok', false, 'reason', 'consent_pending');
  end if;

  -- An account without a username (Google self sign-up) takes the username the school chose.
  select a.username into v_username from private.accounts a where a.id = p_account;
  if v_username is null and v_target.username is not null then
    v_username := v_target.username;
    v_adopt := true;
  end if;
  v_has_pin := exists (select 1 from private.login_identities l where l.account_id = p_account
    and l.method = 'sd_pin' and l.revoked_at is null);

  if v_member.level = 'sd' then
    if not v_has_pin then return jsonb_build_object('ok', false, 'reason', 'needs_review'); end if;
    select coalesce(array_agg(l.id), '{}') into v_revoke from private.login_identities l
      where l.account_id = p_account and l.method <> 'sd_pin' and l.revoked_at is null;
    v_keep := 1;
  else
    v_policy := private.current_login_policy(v_inv.school_id, v_member.level);
    select st.school_email into v_school_email from private.school_students st
      where st.account_id = v_target.id and st.school_id = v_inv.school_id;
    for i in select * from private.login_identities l where l.account_id = p_account and l.revoked_at is null loop
      if i.method = 'username_password' and (v_policy.id is null or v_policy.allow_username) then
        v_keep := v_keep + 1;
      elsif i.method = 'google' and i.google_kind = 'personal' and v_policy.id is not null
            and v_policy.allow_personal_google and private.consent_granted(v_target.id, 'personal_google') then
        v_keep := v_keep + 1;
      elsif i.method = 'google' and i.google_kind = 'institution' and v_policy.id is not null
            and v_policy.allow_institution_google
            and lower(i.hosted_domain) = any (select lower(d) from unnest(v_policy.institution_domains) d)
            and v_school_email is not null and lower(i.email) = lower(v_school_email) then
        v_keep := v_keep + 1;
      else
        v_revoke := array_append(v_revoke, i.id);
      end if;
    end loop;
    if v_keep = 0 and (v_username is null or (v_policy.id is not null and not v_policy.allow_username)) then
      return jsonb_build_object('ok', false, 'reason', 'needs_review');
    end if;
  end if;

  return jsonb_build_object('ok', true, 'invitation_id', v_inv.id, 'placeholder', v_target.id,
    'school', v_school.name, 'level', v_member.level, 'username', v_username, 'adopt_username', v_adopt,
    'needs_password', v_keep = 0, 'revoke', to_jsonb(v_revoke), 'removed_methods', cardinality(v_revoke));
end $$;

create or replace function public.svc_transfer_account(p_account uuid, p_code_hash text, p_password_ready boolean)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v jsonb;
  v_placeholder uuid;
  v_school uuid;
  v_self boolean;
begin
  v := private.transfer_plan(p_account, p_code_hash, true);
  if not (v ->> 'ok')::boolean then return v; end if;
  if (v ->> 'needs_password')::boolean and not coalesce(p_password_ready, false) then
    return jsonb_build_object('ok', false, 'reason', 'needs_password');
  end if;
  v_placeholder := (v ->> 'placeholder')::uuid;
  select x.school_id into v_school from private.invitations x where x.id = (v ->> 'invitation_id')::uuid;

  -- End the self sign-up membership first; the school membership then starts today.
  v_self := exists (select 1 from private.active_memberships(p_account));
  update private.student_memberships m set status = 'ended'
    where m.account_id = p_account and m.status = 'active' and m.starts_on >= current_date
      and m.school_id in (select s.id from private.schools s where s.self_signup);
  update private.student_memberships m set ends_on = current_date - 1
    where m.account_id = p_account and m.status = 'active' and m.starts_on < current_date
      and (m.ends_on is null or m.ends_on >= current_date)
      and m.school_id in (select s.id from private.schools s where s.self_signup);

  update private.school_students set account_id = p_account where account_id = v_placeholder;
  update private.student_memberships set account_id = p_account,
      starts_on = case when v_self then greatest(starts_on, current_date) else starts_on end
    where account_id = v_placeholder;
  update private.consents set account_id = p_account where account_id = v_placeholder;
  update private.invitations set used_at = now() where id = (v ->> 'invitation_id')::uuid and used_at is null;
  if not found then raise exception 'Invitation already used' using errcode = '40001'; end if;
  update private.invitations set revoked_at = now()
    where account_id = v_placeholder and used_at is null and revoked_at is null;
  update private.student_cards set revoked_at = now() where account_id = v_placeholder and revoked_at is null;
  update private.accounts set status = 'closed', username = null, updated_at = now() where id = v_placeholder;
  if (v ->> 'adopt_username')::boolean then
    update private.accounts set username = v ->> 'username', updated_at = now() where id = p_account;
  end if;

  update private.login_identities set revoked_at = now()
    where account_id = p_account and revoked_at is null
      and id = any (select jsonb_array_elements_text(v -> 'revoke')::uuid);
  if (v ->> 'needs_password')::boolean then
    insert into private.login_identities (account_id, method) values (p_account, 'username_password');
  end if;

  perform private.audit_as(p_account, case when v_self then 'school_linked' else 'account_transferred' end,
    'school', v_school, jsonb_build_object('level', v ->> 'level', 'removed_methods', v -> 'removed_methods'));
  return jsonb_build_object('ok', true, 'level', v ->> 'level');
exception when unique_violation or exclusion_violation then
  insert into private.identity_conflicts (kind, account_id, school_id) values ('membership_overlap', p_account, v_school);
  return jsonb_build_object('ok', false, 'reason', 'needs_review');
end $$;

-- ---------------------------------------------------------------------------------------------
-- 5. The signed-in student's school link, for the app (no other student's data).
-- ---------------------------------------------------------------------------------------------
create or replace function public.my_school_link() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_role('student');
  v_school private.schools;
begin
  -- Legacy demo accounts (student_profiles) belong to demo institutions and count as linked.
  if not exists (select 1 from private.student_memberships sm where sm.account_id = v_uid) then
    return jsonb_build_object('linked', true, 'school', null, 'legacy', true);
  end if;
  select s.* into v_school from private.active_memberships(v_uid) m
    join private.schools s on s.id = m.school_id
    order by s.self_signup limit 1;
  if v_school.id is null or v_school.self_signup then
    return jsonb_build_object('linked', false, 'school', null);
  end if;
  return jsonb_build_object('linked', true, 'school', v_school.name);
end $$;

-- ---------------------------------------------------------------------------------------------
-- 6. School leaderboard for linked students: same school, level and grade.
-- ---------------------------------------------------------------------------------------------
create or replace function private.rank_school(p_user uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select m.school_id from private.active_memberships(p_user) m
    join private.schools s on s.id = m.school_id
    where not s.self_signup and s.status = 'verified' limit 1
$$;

create or replace function public.learning_rank(p_scope text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  me record;
  v_region text;
  v_school uuid;
  v_result jsonb;
begin
  select * into me from private.league_require();
  if p_scope is null or p_scope not in ('sekolah', 'kota', 'provinsi', 'nasional') then
    raise exception 'Invalid scope' using errcode = '22023';
  end if;
  if p_scope = 'sekolah' then
    v_school := private.rank_school(me.user_id);
    if v_school is null then
      return jsonb_build_object('scope', p_scope, 'region', null, 'rows', '[]'::jsonb, 'me', null, 'total', 0,
        'level', me.level, 'grade', me.grade, 'locked', true,
        'hidden', exists (select 1 from private.rank_hidden h where h.user_id = me.user_id));
    end if;
  else
    v_region := case p_scope when 'kota' then me.city when 'provinsi' then me.province else 'ID' end;
    if v_region is null then
      return jsonb_build_object('scope', p_scope, 'region', null, 'rows', '[]'::jsonb, 'me', null, 'total', 0,
        'level', me.level, 'grade', me.grade, 'hidden', exists (select 1 from private.rank_hidden h where h.user_id = me.user_id));
    end if;
  end if;

  with students as (
    select s.uid from (
      select p.user_id as uid from private.student_profiles p
      union select sm.account_id from private.student_memberships sm) s
  ), peers as (
    select st.uid from students st
    cross join lateral private.league_identity(st.uid) i
    where i.level = me.level and i.grade = me.grade
      and (p_scope = 'nasional'
        or (p_scope = 'kota' and i.city = v_region)
        or (p_scope = 'provinsi' and i.province = v_region)
        or (p_scope = 'sekolah' and private.rank_school(st.uid) = v_school))
      and not exists (select 1 from private.rank_hidden h where h.user_id = st.uid)
  ), scored as (
    select p.uid, n.pseudonym, n.avatar,
      case when me.level = 'sd' then private.learning_total_xp(p.uid) else private.smp_total_xp(p.uid) end as xp
    from peers p cross join lateral private.rank_name(p.uid) n
  ), ranked as (
    select s.*, row_number() over (order by s.xp desc, s.pseudonym, s.uid)::integer as rank
    from scored s where s.xp > 0
  )
  select jsonb_build_object(
    'rows', coalesce((select jsonb_agg(jsonb_build_object('rank', r.rank, 'pseudonym', r.pseudonym, 'avatar', r.avatar,
              'xp', r.xp, 'me', r.uid = me.user_id) order by r.rank) from ranked r where r.rank <= 50), '[]'::jsonb),
    'me', (select jsonb_build_object('rank', r.rank, 'xp', r.xp) from ranked r where r.uid = me.user_id),
    'total', (select count(*) from ranked))
  into v_result;

  return v_result || jsonb_build_object(
    'scope', p_scope, 'level', me.level, 'grade', me.grade,
    'region', case p_scope when 'nasional' then 'Indonesia'
      when 'sekolah' then (select s.name from private.schools s where s.id = v_school)
      else (select r.name from private.regions r where r.code = v_region) end,
    'hidden', exists (select 1 from private.rank_hidden h where h.user_id = me.user_id),
    'my_name', (select n.pseudonym from private.rank_name(me.user_id) n));
end $$;

-- ---------------------------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------------------------
revoke all on function private.self_signup_class(text, integer, text), private.school_linked(uuid),
  private.new_sd_username(), private.guardian_id(text, text), private.guardian_owns(text, text, uuid),
  private.rank_school(uuid) from public, anon, authenticated;
revoke all on function public.svc_self_register(text, text, text, text, text, boolean, text, integer, text),
  public.svc_self_register_sd(text, text, text, boolean, integer, text, text, text, text),
  public.svc_guardian_children(text, text),
  public.svc_guardian_register_device(text, text, uuid, text, text),
  public.svc_guardian_reset_pin(text, text, uuid, text) from public, anon, authenticated;
grant execute on function public.svc_self_register(text, text, text, text, text, boolean, text, integer, text),
  public.svc_self_register_sd(text, text, text, boolean, integer, text, text, text, text),
  public.svc_guardian_children(text, text),
  public.svc_guardian_register_device(text, text, uuid, text, text),
  public.svc_guardian_reset_pin(text, text, uuid, text) to service_role;
revoke all on function public.my_school_link() from public, anon;
grant execute on function public.my_school_link() to authenticated;
revoke all on function public.learning_rank(text) from public, anon;
grant execute on function public.learning_rank(text) to authenticated;
