-- Disposable or demo database only. Requires migrations 08 (SMP learning), 10 (SMA growth) and 11–12.
-- Fictional fixtures; everything is rolled back. Requires demo_mode = 'true' (as on the demo project).
begin;

insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values
  ('a9000000-0000-0000-0000-000000000001', 'a9000000-0000-0000-0000-000000000001@akun.savora.invalid', '{}', '{}'),
  ('a9000000-0000-0000-0000-000000000002', 'a9000000-0000-0000-0000-000000000002@akun.savora.invalid', '{}', '{}');
insert into private.schools (id, name, status) values ('a9100000-0000-0000-0000-000000000001', 'Sekolah Fiktif Uji Jenjang', 'verified');
insert into private.school_classes (id, school_id, level, name, academic_year) values
  ('a9200000-0000-0000-0000-000000000001', 'a9100000-0000-0000-0000-000000000001', 'smp', '8A', '2026/2027'),
  ('a9200000-0000-0000-0000-000000000002', 'a9100000-0000-0000-0000-000000000001', 'sma', '11A', '2026/2027');
insert into private.accounts (id, username, status) values
  ('a9000000-0000-0000-0000-000000000001', 'ujijenjangsmp', 'active'),
  ('a9000000-0000-0000-0000-000000000002', 'ujijenjangsma', 'active');
insert into private.school_students (school_id, local_code, account_id, nickname) values
  ('a9100000-0000-0000-0000-000000000001', 'J01', 'a9000000-0000-0000-0000-000000000001', 'Sari'),
  ('a9100000-0000-0000-0000-000000000001', 'J02', 'a9000000-0000-0000-0000-000000000002', 'Tono');
insert into private.student_memberships (account_id, school_id, class_id, level) values
  ('a9000000-0000-0000-0000-000000000001', 'a9100000-0000-0000-0000-000000000001', 'a9200000-0000-0000-0000-000000000001', 'smp'),
  ('a9000000-0000-0000-0000-000000000002', 'a9100000-0000-0000-0000-000000000001', 'a9200000-0000-0000-0000-000000000002', 'sma');
insert into private.consents (account_id, scope, version, status) values
  ('a9000000-0000-0000-0000-000000000001', 'student_data', 'v1', 'granted'),
  ('a9000000-0000-0000-0000-000000000002', 'student_data', 'v1', 'granted');
-- What svc_prepare_account_login does after activation.
select public.svc_prepare_account_login('a9000000-0000-0000-0000-000000000001');
select public.svc_prepare_account_login('a9000000-0000-0000-0000-000000000002');

set local role authenticated;

-- SMP student from the school: SMP learning opens, SMA features stay closed.
set local request.jwt.claims = '{"sub":"a9000000-0000-0000-0000-000000000001","role":"authenticated"}';
do $$ begin
  perform * from public.my_smp_progress();
  begin
    perform * from public.my_interest_profile();
    raise exception 'SMP student opened SMA features';
  exception when insufficient_privilege then null;
  end;
end $$;

-- SMA student from the school: SMA features open, SMP learning stays closed.
set local request.jwt.claims = '{"sub":"a9000000-0000-0000-0000-000000000002","role":"authenticated"}';
do $$ begin
  perform * from public.my_interest_profile();
  begin
    perform * from public.my_smp_progress();
    raise exception 'SMA student opened SMP learning';
  exception when insufficient_privilege then null;
  end;
end $$;

-- Ending the membership closes access immediately.
reset role;
update private.student_memberships set status = 'ended', ends_on = current_date
  where account_id = 'a9000000-0000-0000-0000-000000000002';
set local role authenticated;
set local request.jwt.claims = '{"sub":"a9000000-0000-0000-0000-000000000002","role":"authenticated"}';
do $$ begin
  begin
    perform * from public.my_interest_profile();
    raise exception 'ended membership still opens SMA features';
  exception when insufficient_privilege then null;
  end;
end $$;

reset role;
select 'v2_level_gates: semua pemeriksaan lulus' as hasil;
rollback;
