-- SAVORA: SMP students may sign up by themselves with a personal Google account, without a school
-- activation code (product rule change, 16 Dec 2026, chosen by the project owner: all SMP features open).
-- Additive. Grade (7–9) and city are self-declared. The account joins a per-city "Pendaftaran Mandiri"
-- school (verified, no staff, no institution), so every existing SMP check keeps working unchanged and
-- reports from these accounts route to independent reviewers (no school institution).
-- Fictional prototype only.

alter table private.schools add column if not exists self_signup boolean not null default false;

-- One self-signup school per city (region code).
create unique index if not exists schools_one_self_signup_per_region
  on private.schools (region_code) where self_signup;

-- Current Indonesian academic year, e.g. '2026/2027' from July onwards.
create or replace function private.current_academic_year() returns text
language sql stable set search_path = '' as $$
  select case when extract(month from current_date) >= 7
    then extract(year from current_date)::int || '/' || (extract(year from current_date)::int + 1)
    else (extract(year from current_date)::int - 1) || '/' || extract(year from current_date)::int end
$$;

-- Service role only. Called after the app server verified the Google ID token. Creates the account,
-- active SMP membership, consents and the Google link in one transaction. Never links an identity
-- that already belongs to an account, and never touches existing accounts.
create or replace function public.svc_self_register_smp(p_issuer text, p_subject text, p_google_kind text,
  p_email text, p_email_verified boolean, p_hosted_domain text, p_grade integer, p_city text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_city private.regions;
  v_school uuid;
  v_class uuid;
  v_year text := private.current_academic_year();
  v_account uuid;
begin
  if p_issuer is null or p_subject is null or length(p_subject) > 255
     or p_google_kind not in ('personal', 'institution') then
    return jsonb_build_object('ok', false, 'reason', 'invalid_identity');
  end if;
  if not coalesce(p_email_verified, false) then
    return jsonb_build_object('ok', false, 'reason', 'email_unverified');
  end if;
  if p_grade is null or p_grade not between 7 and 9 then
    return jsonb_build_object('ok', false, 'reason', 'invalid_grade');
  end if;
  select * into v_city from private.regions r where r.code = p_city and r.kind = 'kota';
  if not found then return jsonb_build_object('ok', false, 'reason', 'invalid_city'); end if;
  if exists (select 1 from private.login_identities i where i.issuer = p_issuer and i.subject = p_subject) then
    insert into private.identity_conflicts (kind) values ('google_already_linked');
    return jsonb_build_object('ok', false, 'reason', 'identity_already_linked');
  end if;

  -- Per-city self-signup school and its grade class for this academic year (created on first use).
  select s.id into v_school from private.schools s where s.self_signup and s.region_code = v_city.code;
  if v_school is null then
    insert into private.schools (name, status, region_code, self_signup)
      values ('Pendaftaran Mandiri SMP ' || v_city.name, 'verified', v_city.code, true)
      on conflict do nothing returning id into v_school;
    if v_school is null then
      select s.id into v_school from private.schools s where s.self_signup and s.region_code = v_city.code;
    end if;
  end if;
  insert into private.school_classes (school_id, level, name, academic_year)
    values (v_school, 'smp', p_grade || ' MANDIRI', v_year)
    on conflict (school_id, level, name, academic_year) do nothing;
  select c.id into v_class from private.school_classes c
    where c.school_id = v_school and c.level = 'smp' and c.name = p_grade || ' MANDIRI' and c.academic_year = v_year;

  insert into private.accounts (status) values ('active') returning id into v_account;
  insert into private.school_students (school_id, local_code, account_id, nickname)
    values (v_school, 'M' || substr(replace(v_account::text, '-', ''), 1, 19), v_account, 'Siswa mandiri');
  insert into private.student_memberships (account_id, school_id, class_id, level)
    values (v_account, v_school, v_class, 'smp');
  insert into private.consents (account_id, scope, version, status) values
    (v_account, 'student_data', 'mandiri-1', 'granted'),
    (v_account, 'personal_google', 'mandiri-1', 'granted');
  insert into private.login_identities (account_id, method, issuer, subject, google_kind, email, hosted_domain)
    values (v_account, 'google', p_issuer, p_subject, p_google_kind, lower(p_email), lower(p_hosted_domain));
  perform private.audit_as(v_account, 'smp_self_signup', 'account', v_account,
    jsonb_build_object('grade', p_grade, 'city', v_city.code));
  return jsonb_build_object('ok', true, 'account_id', v_account);
exception when unique_violation then
  -- A concurrent sign-up linked this Google identity first. Whole transaction is rolled back.
  return jsonb_build_object('ok', false, 'reason', 'identity_already_linked');
end $$;

revoke all on function private.current_academic_year() from public, anon, authenticated;
revoke all on function public.svc_self_register_smp(text, text, text, text, boolean, text, integer, text)
  from public, anon, authenticated;
grant execute on function public.svc_self_register_smp(text, text, text, text, boolean, text, integer, text) to service_role;
