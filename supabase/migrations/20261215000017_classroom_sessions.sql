-- SAVORA v2, Tahap 9: sesi komputer kelas bersama. Aditif. Rollback: docs/student-accounts.md.
--
-- SD students sign in with username or card + PIN only on registered devices. On a shared classroom
-- computer the right PIN alone is not enough: the computer shows a 4-digit pairing number and a
-- teacher (homeroom of that class, or a school admin) approves it from their own, MFA-protected
-- session. The student session that follows is bound to its Supabase session id and ends after the
-- approved duration (30–120 minutes) or when the teacher ends it. No device is registered.
-- Expired classroom sessions get no roles and a 'session_expired' status, so every page that checks
-- roles refuses them even before the browser notices.

create table private.classroom_requests (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references private.accounts(id),
  school_id uuid not null references private.schools(id),
  class_id uuid not null,
  pairing text not null check (pairing ~ '^[0-9]{4}$'),
  secret_hash text not null check (secret_hash ~ '^[0-9a-f]{64}$'),
  label text check (label is null or length(label) <= 40),
  status text not null default 'pending' check (status in ('pending', 'approved', 'denied', 'claimed', 'ended')),
  requested_at timestamptz not null default now(),
  decided_by uuid,
  decided_at timestamptz,
  minutes integer check (minutes is null or minutes between 30 and 120),
  expires_at timestamptz,
  session_id uuid unique,
  foreign key (class_id, school_id) references private.school_classes(id, school_id)
);
create index classroom_requests_school on private.classroom_requests (school_id, status, requested_at desc);
create unique index classroom_requests_one_open on private.classroom_requests (account_id) where status in ('pending', 'approved');
alter table private.classroom_requests enable row level security;
revoke all on private.classroom_requests from public, anon, authenticated;

-- Pending and approved-but-unclaimed requests are only valid for 10 minutes.
create or replace function private.classroom_open(r private.classroom_requests) returns boolean
language sql stable as $$
  select r.status in ('pending', 'approved') and coalesce(r.decided_at, r.requested_at) > now() - interval '10 minutes'
$$;

-- True when the caller's current session is a classroom session that is over.
create or replace function private.classroom_session_over() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.classroom_requests r
    where r.session_id = nullif((select auth.jwt()) ->> 'session_id', '')::uuid
      and (r.status <> 'claimed' or r.expires_at <= now()))
$$;

-- Homeroom teachers of the class and school admins may decide; both need MFA.
create or replace function private.may_approve_classroom(p_school uuid, p_class uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(private.mfa_ok() and (private.staff_role(p_school) is not distinct from 'school_admin'
    or p_class = any (private.homeroom_classes(p_school))), false)
$$;

-- ---------------------------------------------------------------------------------------------
-- Server-only (called after the server has verified the PIN)
-- ---------------------------------------------------------------------------------------------
create or replace function public.svc_request_classroom_session(p_account uuid, p_secret_hash text, p_label text)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_member private.student_memberships;
  v_count integer;
  v_pairing text := lpad((floor(random() * 10000))::int::text, 4, '0');
  v_id uuid;
begin
  if p_secret_hash !~ '^[0-9a-f]{64}$' then return jsonb_build_object('ok', false, 'reason', 'invalid'); end if;
  if (private.account_status(p_account) ->> 'state') is distinct from 'active' then
    return jsonb_build_object('ok', false, 'reason', 'not_active');
  end if;
  select count(*) into v_count from private.active_memberships(p_account);
  if v_count <> 1 then return jsonb_build_object('ok', false, 'reason', 'not_active'); end if;
  select * into v_member from private.active_memberships(p_account);
  if v_member.level <> 'sd' then return jsonb_build_object('ok', false, 'reason', 'sd_only'); end if;
  -- At most 6 requests per hour per student.
  if (select count(*) from private.classroom_requests r where r.account_id = p_account
      and r.requested_at > now() - interval '1 hour') >= 6 then
    return jsonb_build_object('ok', false, 'reason', 'too_many');
  end if;
  update private.classroom_requests set status = 'ended'
    where account_id = p_account and status in ('pending', 'approved');
  insert into private.classroom_requests (account_id, school_id, class_id, pairing, secret_hash, label)
    values (p_account, v_member.school_id, v_member.class_id, v_pairing, p_secret_hash, left(p_label, 40))
    returning id into v_id;
  perform private.audit_as(p_account, 'classroom_requested', 'account', p_account);
  return jsonb_build_object('ok', true, 'id', v_id, 'pairing', v_pairing);
end $$;

create or replace function public.svc_classroom_status(p_request uuid, p_secret_hash text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce((select jsonb_build_object('status',
      case when r.status in ('pending', 'approved') and not private.classroom_open(r) then 'expired' else r.status end,
      'pairing', r.pairing)
    from private.classroom_requests r where r.id = p_request and r.secret_hash = p_secret_hash),
    jsonb_build_object('status', 'unknown'))
$$;

-- Claims an approved request once. Returns the account; the server then opens the session and binds it.
create or replace function public.svc_claim_classroom_session(p_request uuid, p_secret_hash text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r private.classroom_requests;
begin
  select * into r from private.classroom_requests x where x.id = p_request and x.secret_hash = p_secret_hash for update;
  if not found or r.status <> 'approved' or not private.classroom_open(r) then
    return jsonb_build_object('ok', false, 'reason', 'not_approved');
  end if;
  if (private.account_status(r.account_id) ->> 'state') is distinct from 'active' then
    return jsonb_build_object('ok', false, 'reason', 'not_active');
  end if;
  update private.classroom_requests set status = 'claimed', expires_at = now() + make_interval(mins => r.minutes)
    where id = r.id;
  perform private.audit_as(r.account_id, 'classroom_started', 'account', r.account_id, jsonb_build_object('minutes', r.minutes));
  return jsonb_build_object('ok', true, 'account_id', r.account_id, 'expires_at', now() + make_interval(mins => r.minutes));
end $$;

create or replace function public.svc_bind_classroom_session(p_request uuid, p_secret_hash text, p_session uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update private.classroom_requests set session_id = p_session
    where id = p_request and secret_hash = p_secret_hash and status = 'claimed' and session_id is null;
  return found;
end $$;

-- ---------------------------------------------------------------------------------------------
-- Staff
-- ---------------------------------------------------------------------------------------------
create or replace function public.staff_classroom_requests(p_school uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_role text := private.staff_role(p_school);
begin
  if v_role is null or v_role = 'recovery_officer' or not private.mfa_ok() then return private.deny(p_school, 'classroom_list'); end if;
  return jsonb_build_object('ok', true, 'requests', coalesce((select jsonb_agg(jsonb_build_object(
      'id', r.id, 'nickname', st.nickname, 'class', c.name, 'pairing', r.pairing, 'label', r.label,
      'status', r.status, 'requested_at', r.requested_at, 'expires_at', r.expires_at)
      order by r.requested_at desc)
    from private.classroom_requests r
    join private.school_students st on st.account_id = r.account_id and st.school_id = r.school_id
    join private.school_classes c on c.id = r.class_id
    where r.school_id = p_school and private.may_approve_classroom(p_school, r.class_id)
      and ((r.status = 'pending' and private.classroom_open(r))
        or (r.status = 'claimed' and r.expires_at > now()))), '[]'::jsonb));
end $$;

create or replace function public.staff_decide_classroom(p_school uuid, p_request uuid, p_approve boolean, p_minutes integer)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r private.classroom_requests;
begin
  select * into r from private.classroom_requests x where x.id = p_request and x.school_id = p_school for update;
  if not found or not private.may_approve_classroom(p_school, r.class_id) then return private.deny(p_school, 'classroom_decide'); end if;
  if r.status <> 'pending' or not private.classroom_open(r) then return jsonb_build_object('ok', false, 'reason', 'not_pending'); end if;
  if p_approve and (p_minutes is null or p_minutes not between 30 and 120) then return jsonb_build_object('ok', false, 'reason', 'invalid'); end if;
  update private.classroom_requests set status = case when p_approve then 'approved' else 'denied' end,
    minutes = case when p_approve then p_minutes end, decided_by = (select auth.uid()), decided_at = now()
    where id = r.id;
  perform private.audit(case when p_approve then 'classroom_approved' else 'classroom_denied' end, 'account', r.account_id, '{}'::jsonb);
  return jsonb_build_object('ok', true);
end $$;

-- Ends an active classroom session now, including the underlying Supabase session.
create or replace function public.staff_end_classroom(p_school uuid, p_request uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r private.classroom_requests;
begin
  select * into r from private.classroom_requests x where x.id = p_request and x.school_id = p_school for update;
  if not found or not private.may_approve_classroom(p_school, r.class_id) then return private.deny(p_school, 'classroom_end'); end if;
  update private.classroom_requests set status = 'ended', expires_at = least(coalesce(expires_at, now()), now()) where id = r.id;
  if r.session_id is not null then delete from auth.sessions where id = r.session_id; end if;
  perform private.audit('classroom_ended', 'account', r.account_id, '{}'::jsonb);
  return jsonb_build_object('ok', true);
end $$;

-- ---------------------------------------------------------------------------------------------
-- Expired classroom sessions: no status, no roles.
-- ---------------------------------------------------------------------------------------------
create or replace function public.my_student_status() returns jsonb
language sql stable security definer set search_path = '' as $$
  select case
    when (select auth.uid()) is null then jsonb_build_object('state', 'no_account')
    when private.classroom_session_over() then jsonb_build_object('state', 'session_expired')
    else private.account_status((select auth.uid())) end
$$;

create or replace function public.my_experience_roles() returns text[]
language sql stable security definer set search_path = '' as $$
  select case when private.classroom_session_over() then array[]::text[] else (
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
  ) roles) end
$$;

revoke all on function private.classroom_open(private.classroom_requests), private.classroom_session_over(),
  private.may_approve_classroom(uuid, uuid) from public, anon, authenticated;
revoke all on function public.svc_request_classroom_session(uuid, text, text), public.svc_classroom_status(uuid, text),
  public.svc_claim_classroom_session(uuid, text), public.svc_bind_classroom_session(uuid, text, uuid)
  from public, anon, authenticated;
grant execute on function public.svc_request_classroom_session(uuid, text, text), public.svc_classroom_status(uuid, text),
  public.svc_claim_classroom_session(uuid, text), public.svc_bind_classroom_session(uuid, text, uuid)
  to service_role;
revoke all on function public.staff_classroom_requests(uuid), public.staff_decide_classroom(uuid, uuid, boolean, integer),
  public.staff_end_classroom(uuid, uuid) from public, anon;
grant execute on function public.staff_classroom_requests(uuid), public.staff_decide_classroom(uuid, uuid, boolean, integer),
  public.staff_end_classroom(uuid, uuid) to authenticated;
