-- Disposable or demo database only. Apply migrations through 20261215000016 first.
-- Fictional fixtures; everything is rolled back.
begin;

insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values
  ('a6000000-0000-0000-0000-0000000000a1', 'uji-admin@sekolah.example', '{}', '{}'),
  ('a6000000-0000-0000-0000-0000000000b1', 'uji-wali@sekolah.example', '{}', '{}'),
  ('a6000000-0000-0000-0000-0000000000c1', 'uji-pemulihan@sekolah.example', '{}', '{}'),
  ('a6000000-0000-0000-0000-0000000000d1', 'uji-pendaftar@sekolah.example', '{}', '{}'),
  ('a6000000-0000-0000-0000-0000000000e1', 'uji-verifikator@savora.example', '{}', '{}'),
  ('a6000000-0000-0000-0000-0000000000f1', null, '{}', '{}');
insert into private.schools (id, name, status) values ('a6100000-0000-0000-0000-000000000001', 'SMP Fiktif Uji Staf', 'verified');
insert into private.school_classes (id, school_id, level, name, academic_year) values
  ('a6200000-0000-0000-0000-000000000001', 'a6100000-0000-0000-0000-000000000001', 'smp', '7A', '2026/2027'),
  ('a6200000-0000-0000-0000-000000000002', 'a6100000-0000-0000-0000-000000000001', 'smp', '7B', '2026/2027');
-- Student f1 has an account row: never staff.
insert into private.accounts (id, username, status) values
  ('a6000000-0000-0000-0000-0000000000f1', 'ujistafsiswa', 'active'),
  ('a6300000-0000-0000-0000-00000000000a', 'ujistafa', 'provisioned'),
  ('a6300000-0000-0000-0000-00000000000b', 'ujistafb', 'provisioned');
insert into private.school_students (school_id, local_code, account_id, nickname) values
  ('a6100000-0000-0000-0000-000000000001', 'S0A', 'a6300000-0000-0000-0000-00000000000a', 'Ayu'),
  ('a6100000-0000-0000-0000-000000000001', 'S0B', 'a6300000-0000-0000-0000-00000000000b', 'Beni');
insert into private.student_memberships (account_id, school_id, class_id, level) values
  ('a6300000-0000-0000-0000-00000000000a', 'a6100000-0000-0000-0000-000000000001', 'a6200000-0000-0000-0000-000000000001', 'smp'),
  ('a6300000-0000-0000-0000-00000000000b', 'a6100000-0000-0000-0000-000000000001', 'a6200000-0000-0000-0000-000000000002', 'smp');
insert into private.staff_assignments (user_id, school_id, role) values
  ('a6000000-0000-0000-0000-0000000000a1', 'a6100000-0000-0000-0000-000000000001', 'school_admin');
insert into private.platform_verifiers (user_id) values ('a6000000-0000-0000-0000-0000000000e1');

set local role authenticated;

-- Admin with MFA invites a homeroom teacher for 7A and a recovery officer.
set local request.jwt.claims = '{"sub":"a6000000-0000-0000-0000-0000000000a1","role":"authenticated","aal":"aal2"}';
do $$
declare r jsonb; s uuid := 'a6100000-0000-0000-0000-000000000001';
begin
  r := public.admin_invite_staff(s, 'homeroom', 'a6200000-0000-0000-0000-000000000001', encode(extensions.digest('STAF-WALI', 'sha256'), 'hex'));
  if not (r ->> 'ok')::boolean then raise exception 'invite homeroom: %', r; end if;
  r := public.admin_invite_staff(s, 'recovery_officer', null, encode(extensions.digest('STAF-PULIH', 'sha256'), 'hex'));
  if not (r ->> 'ok')::boolean then raise exception 'invite officer: %', r; end if;
  r := public.admin_invite_staff(s, 'homeroom', null, encode(extensions.digest('STAF-X', 'sha256'), 'hex'));
  if r ->> 'reason' is distinct from 'invalid' then raise exception 'homeroom without class accepted: %', r; end if;
  r := public.admin_invite_staff(s, 'school_admin', null, encode(extensions.digest('STAF-Y', 'sha256'), 'hex'));
  if r ->> 'reason' is distinct from 'invalid' then raise exception 'admin invite accepted: %', r; end if;
end $$;

-- A student account cannot redeem a staff code.
set local request.jwt.claims = '{"sub":"a6000000-0000-0000-0000-0000000000f1","role":"authenticated","aal":"aal2"}';
do $$ begin
  if public.staff_redeem_invite(encode(extensions.digest('STAF-WALI', 'sha256'), 'hex')) ->> 'reason' is distinct from 'student_account' then
    raise exception 'student became staff';
  end if;
  if public.school_register('SMP Fiktif Siswa', '99999990', array['smp'], 'Siswa') ->> 'reason' is distinct from 'student_account' then
    raise exception 'student registered a school';
  end if;
end $$;

-- Homeroom teacher joins and only sees and manages class 7A.
set local request.jwt.claims = '{"sub":"a6000000-0000-0000-0000-0000000000b1","role":"authenticated","aal":"aal1"}';
do $$
declare r jsonb; s uuid := 'a6100000-0000-0000-0000-000000000001';
begin
  r := public.staff_redeem_invite(encode(extensions.digest('STAF-WALI', 'sha256'), 'hex'));
  if not (r ->> 'ok')::boolean then raise exception 'redeem: %', r; end if;
  if public.staff_redeem_invite(encode(extensions.digest('STAF-WALI', 'sha256'), 'hex')) ->> 'reason' is distinct from 'invalid_code' then
    raise exception 'staff code reused';
  end if;
  if not ('school' = any (public.my_experience_roles())) then raise exception 'staff role not granted'; end if;
  -- No MFA yet.
  if public.admin_school_overview(s) ->> 'reason' is distinct from 'mfa_required' then raise exception 'homeroom without MFA allowed'; end if;
end $$;
set local request.jwt.claims = '{"sub":"a6000000-0000-0000-0000-0000000000b1","role":"authenticated","aal":"aal2"}';
do $$
declare r jsonb; s uuid := 'a6100000-0000-0000-0000-000000000001';
begin
  r := public.admin_school_overview(s);
  if r ->> 'role' <> 'homeroom' or jsonb_array_length(r -> 'students') <> 1 or r -> 'students' -> 0 ->> 'local_code' <> 'S0A' then
    raise exception 'homeroom scope wrong: %', r;
  end if;
  r := public.admin_issue_code(s, 'a6300000-0000-0000-0000-00000000000a', 'activation', encode(extensions.digest('KODE-AYU', 'sha256'), 'hex'), 14);
  if not (r ->> 'ok')::boolean then raise exception 'homeroom issue own class: %', r; end if;
  r := public.admin_issue_code(s, 'a6300000-0000-0000-0000-00000000000b', 'activation', encode(extensions.digest('KODE-BENI', 'sha256'), 'hex'), 14);
  if r ->> 'reason' is distinct from 'forbidden' then raise exception 'homeroom issued for other class: %', r; end if;
  if public.admin_import_students(s, '[]'::jsonb, false) ->> 'reason' is distinct from 'forbidden' then raise exception 'homeroom can import'; end if;
  if public.admin_list_staff(s) ->> 'reason' is distinct from 'forbidden' then raise exception 'homeroom can list staff'; end if;
end $$;

-- Recovery officer: reset/device for everyone, no activation codes, no admin tasks.
set local request.jwt.claims = '{"sub":"a6000000-0000-0000-0000-0000000000c1","role":"authenticated","aal":"aal2"}';
do $$
declare r jsonb; s uuid := 'a6100000-0000-0000-0000-000000000001';
begin
  r := public.staff_redeem_invite(encode(extensions.digest('STAF-PULIH', 'sha256'), 'hex'));
  if not (r ->> 'ok')::boolean then raise exception 'officer redeem: %', r; end if;
  if jsonb_array_length(public.admin_school_overview(s) -> 'students') <> 2 then raise exception 'officer should see all'; end if;
  r := public.admin_issue_code(s, 'a6300000-0000-0000-0000-00000000000b', 'activation', encode(extensions.digest('KODE-BENI2', 'sha256'), 'hex'), 14);
  if r ->> 'reason' is distinct from 'forbidden' then raise exception 'officer issued activation: %', r; end if;
  r := public.admin_issue_code(s, 'a6300000-0000-0000-0000-00000000000b', 'reset', encode(extensions.digest('KODE-BENI3', 'sha256'), 'hex'), 3);
  if r ->> 'reason' is distinct from 'not_active' then raise exception 'officer reset path: %', r; end if;
  if public.admin_set_login_policy(s, 'smp', true, false, '{}', true) ->> 'reason' is distinct from 'forbidden' then raise exception 'officer set policy'; end if;
end $$;

-- Admin sees the staff and can end an assignment but not their own.
set local request.jwt.claims = '{"sub":"a6000000-0000-0000-0000-0000000000a1","role":"authenticated","aal":"aal2"}';
do $$
declare r jsonb; s uuid := 'a6100000-0000-0000-0000-000000000001'; v_self uuid; v_wali uuid;
begin
  r := public.admin_list_staff(s);
  if jsonb_array_length(r -> 'staff') <> 3 then raise exception 'staff list: %', r; end if;
  select (x ->> 'id')::uuid into v_self from jsonb_array_elements(r -> 'staff') x where (x ->> 'self')::boolean;
  select (x ->> 'id')::uuid into v_wali from jsonb_array_elements(r -> 'staff') x where x ->> 'role' = 'homeroom';
  if public.admin_end_staff(s, v_self) ->> 'reason' is distinct from 'self' then raise exception 'admin ended self'; end if;
  if not (public.admin_end_staff(s, v_wali) ->> 'ok')::boolean then raise exception 'end staff failed'; end if;
end $$;
set local request.jwt.claims = '{"sub":"a6000000-0000-0000-0000-0000000000b1","role":"authenticated","aal":"aal2"}';
do $$ begin
  if public.admin_school_overview('a6100000-0000-0000-0000-000000000001') ->> 'reason' is distinct from 'forbidden' then raise exception 'ended homeroom still has access'; end if;
end $$;

-- School registration: applicant submits; verifier without MFA is stopped; verifier approves.
set local request.jwt.claims = '{"sub":"a6000000-0000-0000-0000-0000000000d1","role":"authenticated","aal":"aal1"}';
do $$
declare r jsonb;
begin
  r := public.school_register('SMA Fiktif Uji Daftar', '99999991', array['sma'], 'Operator sekolah');
  if not (r ->> 'ok')::boolean then raise exception 'register: %', r; end if;
  if public.school_register('SMA Fiktif Uji Daftar 2', '99999992', array['sma'], 'Operator sekolah') ->> 'reason' is distinct from 'already_pending' then
    raise exception 'second pending accepted';
  end if;
  if public.verifier_registrations() ->> 'reason' is distinct from 'forbidden' then raise exception 'applicant can verify'; end if;
  if jsonb_array_length(public.my_school_registrations()) <> 1 then raise exception 'own registrations'; end if;
end $$;
set local request.jwt.claims = '{"sub":"a6000000-0000-0000-0000-0000000000e1","role":"authenticated","aal":"aal1"}';
do $$ begin
  if public.verifier_registrations() ->> 'reason' is distinct from 'mfa_required' then raise exception 'verifier without MFA allowed'; end if;
end $$;
set local request.jwt.claims = '{"sub":"a6000000-0000-0000-0000-0000000000e1","role":"authenticated","aal":"aal2"}';
do $$
declare r jsonb; v_id uuid;
begin
  select (x ->> 'id')::uuid into v_id from jsonb_array_elements(public.verifier_registrations() -> 'registrations') x
    where x ->> 'institution_ref' = '99999991';
  if public.verifier_decide(v_id, false, '') ->> 'reason' is distinct from 'note_required' then raise exception 'reject without note'; end if;
  r := public.verifier_decide(v_id, true, null);
  if not (r ->> 'ok')::boolean then raise exception 'approve: %', r; end if;
  if public.verifier_decide(v_id, true, null) ->> 'reason' is distinct from 'not_pending' then raise exception 'decided twice'; end if;
end $$;
set local request.jwt.claims = '{"sub":"a6000000-0000-0000-0000-0000000000d1","role":"authenticated","aal":"aal2"}';
do $$ begin
  if (public.admin_my_schools() -> 0 ->> 'role') <> 'school_admin' or (public.admin_my_schools() -> 0 ->> 'name') <> 'SMA Fiktif Uji Daftar' then
    raise exception 'applicant not admin of new school: %', public.admin_my_schools();
  end if;
end $$;
reset role;

select 'school_staff: semua pemeriksaan lulus' as result;
rollback;
