-- SAVORA v2, Tahap 8: staf sekolah, MFA, dan pendaftaran sekolah. Aditif. Rollback: docs/student-accounts.md.
--
-- * Every staff function now needs a multi-factor session (Supabase Auth aal2, TOTP). Without it the
--   caller gets {ok:false, reason:'mfa_required'}; nothing is shown.
-- * Roles come only from private.staff_assignments of a verified school:
--     school_admin      everything for the school
--     recovery_officer  see students, issue/revoke reset and device codes
--     homeroom          see students of one class, issue/revoke activation, reset and device codes there
-- * Homeroom and recovery officers join with a one-time staff code issued by an admin.
-- * Schools register themselves; a platform verifier approves or rejects. Approval creates the
--   verified school and makes the applicant its first admin. No real institution is contacted.

-- ---------------------------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------------------------
create table private.staff_invitations (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references private.schools(id),
  role text not null check (role in ('homeroom', 'recovery_officer')),
  class_id uuid,
  code_hash text not null unique check (code_hash ~ '^[0-9a-f]{64}$'),
  expires_at timestamptz not null,
  used_at timestamptz,
  used_by uuid,
  revoked_at timestamptz,
  created_by uuid,
  created_at timestamptz not null default now(),
  foreign key (class_id, school_id) references private.school_classes(id, school_id),
  check ((role = 'homeroom') = (class_id is not null))
);

create table private.platform_verifiers (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create table private.school_registrations (
  id uuid primary key default gen_random_uuid(),
  applicant uuid not null references auth.users(id) on delete cascade,
  name text not null check (length(name) between 5 and 120),
  institution_ref text not null check (institution_ref ~ '^[0-9]{8}$'),
  levels text[] not null check (levels <@ array['sd', 'smp', 'sma'] and cardinality(levels) between 1 and 3),
  applicant_role text not null check (length(applicant_role) between 3 and 60),
  status text not null default 'pending' check (status in ('pending', 'verified', 'rejected')),
  decision_note text check (decision_note is null or length(decision_note) <= 300),
  school_id uuid references private.schools(id),
  decided_by uuid,
  decided_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index school_registrations_one_pending on private.school_registrations (applicant) where status = 'pending';

do $$
declare t text;
begin
  foreach t in array array['staff_invitations', 'platform_verifiers', 'school_registrations'] loop
    execute format('alter table private.%I enable row level security', t);
    execute format('revoke all on private.%I from public, anon, authenticated', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------------------------
create or replace function private.mfa_ok() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select auth.jwt()) ->> 'aal', '') = 'aal2'
$$;

-- Strongest active role of the caller at a verified school, ignoring MFA. Null when none.
create or replace function private.staff_role(p_school uuid) returns text
language sql stable security definer set search_path = '' as $$
  select s.role from private.staff_assignments s join private.schools sc on sc.id = s.school_id
  where s.user_id = (select auth.uid()) and s.school_id = p_school and sc.status = 'verified'
    and s.starts_on <= current_date and (s.ends_on is null or s.ends_on >= current_date)
  order by case s.role when 'school_admin' then 1 when 'recovery_officer' then 2 else 3 end
  limit 1
$$;

create or replace function private.homeroom_classes(p_school uuid) returns uuid[]
language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(s.class_id), '{}') from private.staff_assignments s
  join private.schools sc on sc.id = s.school_id and sc.status = 'verified'
  where s.user_id = (select auth.uid()) and s.school_id = p_school and s.role = 'homeroom'
    and s.starts_on <= current_date and (s.ends_on is null or s.ends_on >= current_date)
$$;

-- Admin rights now also need a multi-factor session.
create or replace function private.is_school_admin(p_school uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  -- coalesce: a missing role must be false, never NULL (NOT NULL would pass an IF check).
  select coalesce((select auth.uid()) is not null and private.mfa_ok()
    and private.staff_role(p_school) is not distinct from 'school_admin', false)
$$;

-- May the caller act on this student's codes with this purpose?
create or replace function private.staff_may(p_school uuid, p_account uuid, p_purpose text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(private.mfa_ok() and private.school_owns_account(p_school, p_account) and (
    private.staff_role(p_school) is not distinct from 'school_admin'
    or (private.staff_role(p_school) is not distinct from 'recovery_officer' and p_purpose in ('reset', 'device', 'view'))
    or (p_purpose in ('activation', 'reset', 'device', 'view') and exists (
          select 1 from private.active_memberships(p_account) m
          where m.school_id = p_school and m.class_id = any (private.homeroom_classes(p_school))))), false)
$$;

-- Refusals: staff without MFA are told so; everyone else gets the same "forbidden". Both audited.
create or replace function private.deny(p_school uuid, p_action text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if private.staff_role(p_school) is not null and not private.mfa_ok() then
    perform private.audit('school_mfa_required', 'school', p_school, jsonb_build_object('action', p_action));
    return jsonb_build_object('ok', false, 'reason', 'mfa_required');
  end if;
  perform private.audit('school_access_denied', 'school', p_school, jsonb_build_object('action', p_action));
  return jsonb_build_object('ok', false, 'reason', 'forbidden');
end $$;

-- Student and legacy accounts never become staff.
create or replace function private.is_student_account(p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.accounts a where a.id = p_user)
      or exists (select 1 from private.memberships m where m.user_id = p_user and m.role = 'student')
$$;

-- ---------------------------------------------------------------------------------------------
-- Staff portal reads
-- ---------------------------------------------------------------------------------------------
-- Schools where the caller has any staff role, with the role and whether MFA is satisfied.
create or replace function public.admin_my_schools() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', sc.id, 'name', sc.name,
      'role', private.staff_role(sc.id), 'mfa', private.mfa_ok()) order by sc.name), '[]'::jsonb)
  from private.schools sc
  where private.staff_role(sc.id) is not null
$$;

create or replace function public.admin_school_overview(p_school uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_role text := private.staff_role(p_school);
  v_classes uuid[] := private.homeroom_classes(p_school);
begin
  if v_role is null or not private.mfa_ok() then return private.deny(p_school, 'overview'); end if;
  return jsonb_build_object('ok', true, 'role', v_role,
    'school', (select jsonb_build_object('id', sc.id, 'name', sc.name) from private.schools sc where sc.id = p_school),
    'classes', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'level', c.level, 'academic_year', c.academic_year)
        order by c.academic_year desc, c.level, c.name) from private.school_classes c where c.school_id = p_school), '[]'::jsonb),
    'policies', coalesce((select jsonb_agg(jsonb_build_object('level', lvl, 'policy', (
        select to_jsonb(p) - 'created_by' from private.current_login_policy(p_school, lvl) p where p.id is not null)))
      from unnest(array['smp', 'sma']) lvl), '[]'::jsonb),
    'students', coalesce((select jsonb_agg(jsonb_build_object(
        'account_id', a.id, 'local_code', st.local_code, 'nickname', st.nickname, 'username', a.username,
        'status', a.status, 'school_email', st.school_email,
        'level', m.level, 'class', c.name, 'academic_year', c.academic_year,
        'membership', case when m.id is null then 'none' when m.status = 'active' and (m.ends_on is null or m.ends_on >= current_date) then 'active' else 'ended' end,
        'consent', private.consent_granted(a.id, 'student_data'),
        'methods', coalesce((select jsonb_agg(distinct case when i.method = 'google' then 'google_' || i.google_kind else i.method end)
                    from private.login_identities i where i.account_id = a.id and i.revoked_at is null), '[]'::jsonb),
        'open_codes', coalesce((select jsonb_object_agg(inv.purpose, inv.expires_at) from private.invitations inv
                    where inv.account_id = a.id and inv.school_id = p_school and inv.used_at is null
                      and inv.revoked_at is null and inv.expires_at > now()), '{}'::jsonb))
      order by c.name nulls last, st.local_code)
      from private.school_students st
      join private.accounts a on a.id = st.account_id
      left join lateral (select * from private.student_memberships sm where sm.account_id = a.id and sm.school_id = p_school
                         order by sm.starts_on desc limit 1) m on true
      left join private.school_classes c on c.id = m.class_id
      where st.school_id = p_school
        and (v_role <> 'homeroom' or (m.status = 'active' and m.class_id = any (v_classes)))), '[]'::jsonb));
end $$;

-- ---------------------------------------------------------------------------------------------
-- Codes: now also for recovery officers and homeroom teachers, within their scope
-- ---------------------------------------------------------------------------------------------
create or replace function public.admin_issue_code(p_school uuid, p_account uuid, p_purpose text,
  p_code_hash text, p_days integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_status text; v_level text; v_expires timestamptz;
begin
  if p_purpose not in ('activation', 'reset', 'device') or not private.staff_may(p_school, p_account, p_purpose) then
    return private.deny(p_school, 'issue_code');
  end if;
  if p_code_hash !~ '^[0-9a-f]{64}$' or p_days not between 1 and 30 then
    return jsonb_build_object('ok', false, 'reason', 'invalid');
  end if;
  select a.status into v_status from private.accounts a where a.id = p_account;
  select m.level into v_level from private.active_memberships(p_account) m where m.school_id = p_school;
  if p_purpose = 'activation' and v_status <> 'provisioned' then return jsonb_build_object('ok', false, 'reason', 'already_active'); end if;
  if p_purpose in ('reset', 'device') and v_status <> 'active' then return jsonb_build_object('ok', false, 'reason', 'not_active'); end if;
  if p_purpose = 'device' and v_level is distinct from 'sd' then return jsonb_build_object('ok', false, 'reason', 'sd_only'); end if;
  update private.invitations set revoked_at = now()
    where account_id = p_account and purpose = p_purpose and used_at is null and revoked_at is null;
  v_expires := now() + make_interval(days => p_days);
  insert into private.invitations (account_id, school_id, purpose, code_hash, expires_at, created_by)
    values (p_account, p_school, p_purpose, p_code_hash, v_expires, (select auth.uid()));
  perform private.audit('code_issued', 'account', p_account, jsonb_build_object('purpose', p_purpose, 'role', private.staff_role(p_school)));
  return jsonb_build_object('ok', true, 'expires_at', v_expires);
end $$;

create or replace function public.admin_revoke_code(p_school uuid, p_account uuid, p_purpose text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if p_purpose not in ('activation', 'reset', 'device') or not private.staff_may(p_school, p_account, p_purpose) then
    return private.deny(p_school, 'revoke_code');
  end if;
  update private.invitations set revoked_at = now()
    where account_id = p_account and school_id = p_school and purpose = p_purpose and used_at is null and revoked_at is null;
  perform private.audit('code_revoked', 'account', p_account, jsonb_build_object('purpose', p_purpose));
  return jsonb_build_object('ok', true);
end $$;

-- ---------------------------------------------------------------------------------------------
-- Staff management (admin only)
-- ---------------------------------------------------------------------------------------------
create or replace function public.admin_list_staff(p_school uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_school_admin(p_school) then return private.deny(p_school, 'list_staff'); end if;
  return jsonb_build_object('ok', true,
    'staff', coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'role', s.role, 'email', u.email,
        'class', c.name, 'starts_on', s.starts_on, 'self', s.user_id = (select auth.uid()))
        order by s.role, u.email)
      from private.staff_assignments s join auth.users u on u.id = s.user_id
      left join private.school_classes c on c.id = s.class_id
      where s.school_id = p_school and (s.ends_on is null or s.ends_on >= current_date)), '[]'::jsonb),
    'invitations', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'role', x.role, 'class', c.name, 'expires_at', x.expires_at)
        order by x.created_at desc)
      from private.staff_invitations x left join private.school_classes c on c.id = x.class_id
      where x.school_id = p_school and x.used_at is null and x.revoked_at is null and x.expires_at > now()), '[]'::jsonb));
end $$;

create or replace function public.admin_invite_staff(p_school uuid, p_role text, p_class uuid, p_code_hash text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_expires timestamptz := now() + interval '7 days';
begin
  if not private.is_school_admin(p_school) then return private.deny(p_school, 'invite_staff'); end if;
  if p_role not in ('homeroom', 'recovery_officer') or p_code_hash !~ '^[0-9a-f]{64}$'
     or (p_role = 'homeroom') <> (p_class is not null)
     or (p_class is not null and not exists (select 1 from private.school_classes c where c.id = p_class and c.school_id = p_school)) then
    return jsonb_build_object('ok', false, 'reason', 'invalid');
  end if;
  insert into private.staff_invitations (school_id, role, class_id, code_hash, expires_at, created_by)
    values (p_school, p_role, p_class, p_code_hash, v_expires, (select auth.uid()));
  perform private.audit('staff_invited', 'school', p_school, jsonb_build_object('role', p_role));
  return jsonb_build_object('ok', true, 'expires_at', v_expires);
end $$;

create or replace function public.admin_revoke_staff_invite(p_school uuid, p_invite uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_school_admin(p_school) then return private.deny(p_school, 'revoke_staff_invite'); end if;
  update private.staff_invitations set revoked_at = now()
    where id = p_invite and school_id = p_school and used_at is null and revoked_at is null;
  return jsonb_build_object('ok', found);
end $$;

-- Ends a staff assignment today. An admin cannot end their own admin role (avoids lock-out).
create or replace function public.admin_end_staff(p_school uuid, p_assignment uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid;
begin
  if not private.is_school_admin(p_school) then return private.deny(p_school, 'end_staff'); end if;
  select s.user_id into v_user from private.staff_assignments s where s.id = p_assignment and s.school_id = p_school;
  if v_user is null then return jsonb_build_object('ok', false, 'reason', 'not_found'); end if;
  if v_user = (select auth.uid()) then return jsonb_build_object('ok', false, 'reason', 'self'); end if;
  -- Started today: remove; otherwise the period ends yesterday so access stops now.
  delete from private.staff_assignments where id = p_assignment and starts_on >= current_date;
  update private.staff_assignments set ends_on = current_date - 1
    where id = p_assignment and starts_on < current_date;
  perform private.audit('staff_ended', 'school', p_school, '{}'::jsonb);
  return jsonb_build_object('ok', true);
end $$;

-- A teacher joins with the one-time staff code. Student accounts are refused.
create or replace function public.staff_redeem_invite(p_code_hash text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_inv private.staff_invitations;
begin
  if v_uid is null then raise exception 'Not authorized' using errcode = '42501'; end if;
  if private.is_student_account(v_uid) then return jsonb_build_object('ok', false, 'reason', 'student_account'); end if;
  select * into v_inv from private.staff_invitations x where x.code_hash = p_code_hash for update;
  if not found or v_inv.used_at is not null or v_inv.revoked_at is not null or v_inv.expires_at <= now()
     or not exists (select 1 from private.schools s where s.id = v_inv.school_id and s.status = 'verified') then
    return jsonb_build_object('ok', false, 'reason', 'invalid_code');
  end if;
  update private.staff_invitations set used_at = now(), used_by = v_uid where id = v_inv.id;
  insert into private.staff_assignments (user_id, school_id, role, class_id)
    values (v_uid, v_inv.school_id, v_inv.role, v_inv.class_id);
  perform private.audit('staff_joined', 'school', v_inv.school_id, jsonb_build_object('role', v_inv.role));
  return jsonb_build_object('ok', true, 'school', (select s.name from private.schools s where s.id = v_inv.school_id), 'role', v_inv.role);
end $$;

-- ---------------------------------------------------------------------------------------------
-- School self-registration and platform verification
-- ---------------------------------------------------------------------------------------------
create or replace function public.school_register(p_name text, p_ref text, p_levels text[], p_role text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid()); v_id uuid;
begin
  if v_uid is null then raise exception 'Not authorized' using errcode = '42501'; end if;
  if private.is_student_account(v_uid) then return jsonb_build_object('ok', false, 'reason', 'student_account'); end if;
  if exists (select 1 from private.school_registrations r where r.applicant = v_uid and r.status = 'pending') then
    return jsonb_build_object('ok', false, 'reason', 'already_pending');
  end if;
  if (select count(*) from private.school_registrations r where r.applicant = v_uid) >= 5 then
    return jsonb_build_object('ok', false, 'reason', 'too_many');
  end if;
  if coalesce(trim(p_ref), '') !~ '^[0-9]{8}$' or length(trim(coalesce(p_name, ''))) not between 5 and 120
     or length(trim(coalesce(p_role, ''))) not between 3 and 60
     or p_levels is null or cardinality(p_levels) not between 1 and 3 or not (p_levels <@ array['sd', 'smp', 'sma']) then
    return jsonb_build_object('ok', false, 'reason', 'invalid');
  end if;
  if exists (select 1 from private.schools s where s.institution_ref = trim(p_ref))
     or exists (select 1 from private.school_registrations r where r.institution_ref = trim(p_ref) and r.status = 'pending') then
    return jsonb_build_object('ok', false, 'reason', 'ref_taken');
  end if;
  insert into private.school_registrations (applicant, name, institution_ref, levels, applicant_role)
    values (v_uid, trim(p_name), trim(p_ref), (select array_agg(distinct l) from unnest(p_levels) l), trim(p_role))
    returning id into v_id;
  perform private.audit('school_registered', 'school_registration', v_id, '{}'::jsonb);
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.my_school_registrations() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'name', r.name, 'institution_ref', r.institution_ref,
      'levels', r.levels, 'status', r.status, 'decision_note', r.decision_note, 'created_at', r.created_at)
      order by r.created_at desc), '[]'::jsonb)
  from private.school_registrations r where r.applicant = (select auth.uid())
$$;

create or replace function private.is_verifier() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.platform_verifiers v where v.user_id = (select auth.uid()))
$$;

create or replace function public.verifier_registrations() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_verifier() then return jsonb_build_object('ok', false, 'reason', 'forbidden'); end if;
  if not private.mfa_ok() then return jsonb_build_object('ok', false, 'reason', 'mfa_required'); end if;
  return jsonb_build_object('ok', true, 'registrations', coalesce((select jsonb_agg(jsonb_build_object(
      'id', r.id, 'name', r.name, 'institution_ref', r.institution_ref, 'levels', r.levels,
      'applicant_role', r.applicant_role, 'applicant_email', u.email, 'status', r.status,
      'decision_note', r.decision_note, 'created_at', r.created_at)
      order by (r.status = 'pending') desc, r.created_at desc)
    from private.school_registrations r join auth.users u on u.id = r.applicant), '[]'::jsonb));
end $$;

create or replace function public.verifier_decide(p_registration uuid, p_approve boolean, p_note text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_reg private.school_registrations; v_school uuid;
begin
  if not private.is_verifier() then
    perform private.audit('school_access_denied', 'school_registration', p_registration, '{"action":"decide"}'::jsonb);
    return jsonb_build_object('ok', false, 'reason', 'forbidden');
  end if;
  if not private.mfa_ok() then return jsonb_build_object('ok', false, 'reason', 'mfa_required'); end if;
  select * into v_reg from private.school_registrations r where r.id = p_registration for update;
  if not found or v_reg.status <> 'pending' then return jsonb_build_object('ok', false, 'reason', 'not_pending'); end if;
  if v_reg.applicant = (select auth.uid()) then return jsonb_build_object('ok', false, 'reason', 'own_registration'); end if;
  if not p_approve and length(trim(coalesce(p_note, ''))) < 5 then return jsonb_build_object('ok', false, 'reason', 'note_required'); end if;
  if p_approve then
    if exists (select 1 from private.schools s where s.institution_ref = v_reg.institution_ref) then
      return jsonb_build_object('ok', false, 'reason', 'ref_taken');
    end if;
    insert into private.schools (name, institution_ref, status) values (v_reg.name, v_reg.institution_ref, 'verified')
      returning id into v_school;
    insert into private.staff_assignments (user_id, school_id, role) values (v_reg.applicant, v_school, 'school_admin');
  end if;
  update private.school_registrations set status = case when p_approve then 'verified' else 'rejected' end,
    decision_note = nullif(trim(coalesce(p_note, '')), ''), school_id = v_school,
    decided_by = (select auth.uid()), decided_at = now()
    where id = p_registration;
  perform private.audit(case when p_approve then 'school_verified' else 'school_rejected' end,
    'school_registration', p_registration, '{}'::jsonb);
  return jsonb_build_object('ok', true);
end $$;

-- ---------------------------------------------------------------------------------------------
-- Roles: active staff assignments also open the school workspace; verifiers are flagged separately.
-- ---------------------------------------------------------------------------------------------
create or replace function public.my_experience_roles() returns text[]
language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(distinct role order by role), array[]::text[]) from (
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
    select 'school' from private.staff_assignments s join private.schools sc on sc.id = s.school_id
    where s.user_id = (select auth.uid()) and sc.status = 'verified'
      and s.starts_on <= current_date and (s.ends_on is null or s.ends_on >= current_date)
    union all
    select 'government' from private.government_memberships g
    where g.user_id = (select auth.uid())
  ) roles
$$;

create or replace function public.am_i_verifier() returns boolean
language sql stable security definer set search_path = '' as $$ select private.is_verifier() $$;

-- ---------------------------------------------------------------------------------------------
-- Privileges
-- ---------------------------------------------------------------------------------------------
revoke all on function private.mfa_ok(), private.staff_role(uuid), private.homeroom_classes(uuid),
  private.staff_may(uuid, uuid, text), private.is_student_account(uuid), private.is_verifier()
  from public, anon, authenticated;
revoke all on function public.admin_list_staff(uuid), public.admin_invite_staff(uuid, text, uuid, text),
  public.admin_revoke_staff_invite(uuid, uuid), public.admin_end_staff(uuid, uuid), public.staff_redeem_invite(text),
  public.school_register(text, text, text[], text), public.my_school_registrations(),
  public.verifier_registrations(), public.verifier_decide(uuid, boolean, text), public.am_i_verifier()
  from public, anon;
grant execute on function public.admin_list_staff(uuid), public.admin_invite_staff(uuid, text, uuid, text),
  public.admin_revoke_staff_invite(uuid, uuid), public.admin_end_staff(uuid, uuid), public.staff_redeem_invite(text),
  public.school_register(text, text, text[], text), public.my_school_registrations(),
  public.verifier_registrations(), public.verifier_decide(uuid, boolean, text), public.am_i_verifier()
  to authenticated;
