-- Ranking sekolah per jenjang untuk sosialisasi (migration 20261218000040).
-- Disposable or demo database only. Fictional fixtures; everything is rolled back.
begin;

create function public.zz_as(p_user uuid) returns void language plpgsql as $$ begin
  perform set_config('request.jwt.claim.sub', p_user::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', p_user, 'role', 'authenticated', 'aal', 'aal1')::text, true);
end $$;
create function public.zz_assert(p_ok boolean, p_msg text) returns void language plpgsql as $$ begin
  if p_ok is not true then raise exception 'ASSERT FAILED: %', p_msg; end if;
end $$;
create function public.zz_expect(p_sql text, p_state text) returns void language plpgsql as $$ begin
  begin execute p_sql; exception when others then
    if sqlstate = p_state then return; end if;
    raise exception 'ASSERT FAILED: expected % got % for %', p_state, sqlstate, p_sql;
  end;
  raise exception 'ASSERT FAILED: expected % for %', p_state, p_sql;
end $$;
create function public.zz_u(n integer) returns uuid language sql immutable as $$ select ('aa000000-0000-0000-0000-' || lpad(n::text, 12, '0'))::uuid $$;
grant execute on function public.zz_as(uuid), public.zz_assert(boolean, text), public.zz_expect(text, text), public.zz_u(integer) to authenticated;

-- Users 1-20: fictional students; 90 government officer; 91 student (not government).
insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data)
  select public.zz_u(n), null, '{}'::jsonb, '{}'::jsonb from generate_series(1, 20) n
  union all select public.zz_u(90), 'uji-rank-gov@pemerintah.example', '{}', '{}'
  union all select public.zz_u(91), null, '{}', '{}';
insert into private.demo_accounts (user_id) select public.zz_u(n) from generate_series(1, 20) n
  union all select public.zz_u(90) union all select public.zz_u(91);
update private.application_settings set value = 'true' where key = 'demo_mode';
insert into private.government_memberships (user_id) values (public.zz_u(90));
insert into private.government_roles (user_id, is_supervisor) values (public.zz_u(90), false);
insert into private.memberships (user_id, role) values (public.zz_u(91), 'student');

-- Three SMP schools and one SD school in fictional Kota Bandung (3273); one SMP in Surabaya (3578).
insert into private.schools (id, name, status, region_code) values
  ('aa100000-0000-0000-0000-000000000001', 'SMP Uji Rangking A', 'verified', '3273'),
  ('aa100000-0000-0000-0000-000000000002', 'SMP Uji Rangking B', 'verified', '3273'),
  ('aa100000-0000-0000-0000-000000000003', 'SMP Uji Rangking C', 'verified', '3273'),
  ('aa100000-0000-0000-0000-000000000004', 'SD Uji Rangking', 'verified', '3273'),
  ('aa100000-0000-0000-0000-000000000005', 'SMP Uji Rangking Surabaya', 'verified', '3578'),
  ('aa100000-0000-0000-0000-000000000006', 'SMP Uji Belum Verifikasi', 'pending', '3273');
insert into private.school_classes (id, school_id, level, name, academic_year)
  select ('aa200000-0000-0000-0000-00000000000' || i)::uuid, ('aa100000-0000-0000-0000-00000000000' || i)::uuid,
         case when i = 4 then 'sd' else 'smp' end, '7A', '2026/2027'
  from generate_series(1, 6) i;
insert into private.accounts (id, username, status) select public.zz_u(n), 'ujirank' || n, 'active' from generate_series(1, 20) n;
-- Students 1-6 at A, 7-8 at B, 9 at C... (C gets none), 10-11 at SD, 12 at Surabaya, 13 at the unverified school.
insert into private.student_memberships (account_id, school_id, class_id, level)
  select public.zz_u(n),
    ('aa100000-0000-0000-0000-00000000000' || s)::uuid, ('aa200000-0000-0000-0000-00000000000' || s)::uuid,
    case when s = 4 then 'sd' else 'smp' end
  from (values (1,1),(2,1),(3,1),(4,1),(5,1),(6,1),(7,2),(8,2),(9,3),(10,4),(11,4),(12,5),(13,6)) v(n, s);

-- Reports: A has 6 (one urgent open, one closed), B has 2, C none, SD 2, Surabaya 1, unverified 1.
insert into public.reports (id, reporter_id, route, body, category, needs_immediate_help, contact_preference)
  select public.zz_u(100 + n), public.zz_u(n), 'independent', 'Laporan fiktif uji rangking.',
    case when n in (1, 2, 3) then 'bullying_verbal' else 'cyberbullying' end, n = 1, 'aplikasi_saja'
  from generate_series(1, 8) n
  union all select public.zz_u(110), public.zz_u(10), 'independent', 'Laporan fiktif uji rangking.', 'pengucilan_sosial', false, 'aplikasi_saja'
  union all select public.zz_u(111), public.zz_u(11), 'independent', 'Laporan fiktif uji rangking.', 'pengucilan_sosial', false, 'aplikasi_saja'
  union all select public.zz_u(112), public.zz_u(12), 'independent', 'Laporan fiktif uji rangking.', 'intimidasi', false, 'aplikasi_saja'
  union all select public.zz_u(113), public.zz_u(13), 'independent', 'Laporan fiktif uji rangking.', 'intimidasi', false, 'aplikasi_saja';
update public.reports set created_at = now() - interval '60 days' where id = public.zz_u(106);
insert into public.cases (id, report_id, route, case_reference, workflow_status)
  select public.zz_u(200 + n), public.zz_u(100 + n), 'independent', 'ASG-UJIRANK-' || n,
    case when n = 2 then 'closed' else 'in_progress' end
  from (select generate_series(1, 8) union all select unnest(array[10, 11, 12, 13])) g(n);

set local role authenticated;

-- Not for students; bad input refused.
select public.zz_as(public.zz_u(91));
select public.zz_expect($q$select * from public.gov_school_case_ranking('smp')$q$, '42501');
select public.zz_as(public.zz_u(90));
select public.zz_expect($q$select * from public.gov_school_case_ranking('smk')$q$, '22023');
select public.zz_expect($q$select * from public.gov_school_case_ranking('smp', 'x')$q$, '22023');

-- SMP in Bandung: A (6) > B (2) > C (0); the unverified school is not listed.
create temp table r as select * from public.gov_school_case_ranking('smp', '3273');
select public.zz_assert((select array_agg(t.school_name order by t.ord)
  from public.gov_school_case_ranking('smp', '3273') with ordinality t(school_id, school_name, region_name, total, last_30_days, open_cases, urgent_open, top_category, ord)
  where t.school_name like 'SMP Uji%')
  = array['SMP Uji Rangking A', 'SMP Uji Rangking B', 'SMP Uji Rangking C'], 'Bandung SMP order by cases');
select public.zz_assert((select total from r where school_name = 'SMP Uji Rangking A') = 6, 'A counts 6 reports');
select public.zz_assert((select last_30_days from r where school_name = 'SMP Uji Rangking A') = 5, 'A has 5 in the last 30 days');
select public.zz_assert((select open_cases from r where school_name = 'SMP Uji Rangking A') = 5, 'A has 5 open');
select public.zz_assert((select urgent_open from r where school_name = 'SMP Uji Rangking A') = 1, 'A has 1 urgent open');
select public.zz_assert((select top_category from r where school_name = 'SMP Uji Rangking A') in ('bullying_verbal', 'cyberbullying'), 'A has a top category');
select public.zz_assert((select total from r where school_name = 'SMP Uji Rangking C') = 0, 'C listed with 0');
select public.zz_assert((select region_name from r limit 1) is not null, 'city name shown');

-- All cities: Surabaya joins; SD schools are not in the SMP list; SD list has only the SD school.
select public.zz_assert(exists (select 1 from public.gov_school_case_ranking('smp') where school_name = 'SMP Uji Rangking Surabaya' and total = 1), 'all cities');
select public.zz_assert(not exists (select 1 from public.gov_school_case_ranking('smp') where school_name = 'SD Uji Rangking'), 'SD not in SMP');
select public.zz_assert((select total from public.gov_school_case_ranking('sd') where school_name = 'SD Uji Rangking') = 2, 'SD school counts 2');

-- Only counts and labels leave the database.
select public.zz_assert((select count(*) from information_schema.routines where routine_schema = 'public'
  and routine_name = 'gov_school_case_ranking') = 1, 'one ranking function');

reset role;
select public.zz_assert(not has_function_privilege('authenticated', 'private.case_school(uuid)', 'execute'), 'helper private');
select public.zz_assert(not has_function_privilege('anon', 'public.gov_school_case_ranking(text,text)', 'execute'), 'anon cannot rank');

rollback;
