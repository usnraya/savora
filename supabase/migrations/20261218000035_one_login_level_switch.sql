-- SAVORA: one sign-in, then pick a level and grade (product rule, 18 Dec 2026, chosen by the project owner).
--   * Every level signs up the same way: the student's own Google, then level, grade and city.
--     SD is included (grades 1-6). The parent-or-guardian path from migration 32 stays available.
--   * A self sign-up account (no school linked) can change its own level and grade at any time,
--     without signing in again. All features follow the new level, because roles are derived from
--     the active membership (private.account_status) on every request.
--   * An account linked to a real school keeps the level and class its school set. Changing it is
--     refused here; only the school (or a verified transfer) can move it.
-- Additive: no tables or rows are deleted. Fictional prototype only.

-- ---------------------------------------------------------------------------------------------
-- 1. Self sign-up with Google for every level.
-- ---------------------------------------------------------------------------------------------
create or replace function public.svc_self_register(p_level text, p_issuer text, p_subject text, p_google_kind text,
  p_email text, p_email_verified boolean, p_hosted_domain text, p_grade integer, p_city text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_place record;
  v_account uuid;
begin
  if p_level not in ('sd', 'smp', 'sma') then return jsonb_build_object('ok', false, 'reason', 'invalid_level'); end if;
  if p_issuer is null or p_subject is null or length(p_subject) > 255
     or p_google_kind not in ('personal', 'institution') then
    return jsonb_build_object('ok', false, 'reason', 'invalid_identity');
  end if;
  if not coalesce(p_email_verified, false) then
    return jsonb_build_object('ok', false, 'reason', 'email_unverified');
  end if;
  if not private.grade_fits_level(p_level, p_grade) then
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
-- 2. Level and grade of the signed-in student, and whether they may change it themselves.
-- ---------------------------------------------------------------------------------------------
create or replace function private.grade_fits_level(p_level text, p_grade integer) returns boolean
language sql immutable set search_path = '' as $$
  select p_grade is not null and case p_level
    when 'sd' then p_grade between 1 and 6
    when 'smp' then p_grade between 7 and 9
    when 'sma' then p_grade between 10 and 12
    else false end
$$;

create or replace function public.my_level_choice() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_member private.student_memberships;
  v_grade integer;
  v_self boolean;
begin
  if v_uid is null or coalesce(private.account_status(v_uid) ->> 'state', '') <> 'active' then
    return jsonb_build_object('ok', false);
  end if;
  select * into v_member from private.active_memberships(v_uid) limit 1;
  select substring(c.name from '^[0-9]+')::integer into v_grade from private.school_classes c where c.id = v_member.class_id;
  select s.self_signup into v_self from private.schools s where s.id = v_member.school_id;
  return jsonb_build_object('ok', true, 'level', v_member.level, 'grade', v_grade,
    'switchable', coalesce(v_self, false));
end $$;

-- ---------------------------------------------------------------------------------------------
-- 3. Change level and grade (self sign-up accounts only). The membership row is updated in place,
--    so progress, badges and private notes stay with the account.
-- ---------------------------------------------------------------------------------------------
create or replace function public.switch_my_level(p_level text, p_grade integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_member private.student_memberships;
  v_school private.schools;
  v_place record;
begin
  if v_uid is null or coalesce(private.account_status(v_uid) ->> 'state', '') <> 'active' then
    return jsonb_build_object('ok', false, 'reason', 'not_active');
  end if;
  if not private.grade_fits_level(p_level, p_grade) then
    return jsonb_build_object('ok', false, 'reason', 'invalid_grade');
  end if;
  select * into v_member from private.student_memberships m
    where m.id = (select a.id from private.active_memberships(v_uid) a limit 1) for update;
  select * into v_school from private.schools s where s.id = v_member.school_id;
  if not coalesce(v_school.self_signup, false) then
    return jsonb_build_object('ok', false, 'reason', 'school_managed');
  end if;
  -- Plain guard against scripted flipping; a person changes level a few times at most.
  if (select count(*) from private.audit_log l where l.actor_id = v_uid and l.action = 'level_switch'
      and l.occurred_at > now() - interval '1 hour') >= 20 then
    return jsonb_build_object('ok', false, 'reason', 'terlalu-sering');
  end if;
  select * into v_place from private.self_signup_class(p_level, p_grade, v_school.region_code);
  if v_place.o_class is null or v_place.o_school is distinct from v_member.school_id then
    return jsonb_build_object('ok', false, 'reason', 'gagal');
  end if;
  update private.student_memberships set level = p_level, class_id = v_place.o_class where id = v_member.id;
  perform private.audit_as(v_uid, 'level_switch', 'account', v_uid,
    jsonb_build_object('from', v_member.level, 'to', p_level, 'grade', p_grade));
  return jsonb_build_object('ok', true, 'level', p_level);
end $$;

revoke all on function private.grade_fits_level(text, integer) from public, anon, authenticated;
revoke all on function public.my_level_choice(), public.switch_my_level(text, integer) from public, anon;
grant execute on function public.my_level_choice(), public.switch_my_level(text, integer) to authenticated;
