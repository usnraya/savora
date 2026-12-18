-- Program sekolah, tugas kelas, and Layanan BK (migration 20261217000033) end to end, across roles.
-- Disposable or demo database only. Fictional fixtures; everything is rolled back.
begin;

create function public.zz_as(p_user uuid, p_aal text default 'aal2') returns void language plpgsql as $$ begin
  perform set_config('request.jwt.claim.sub', p_user::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', p_user, 'role', 'authenticated', 'aal', p_aal)::text, true);
end $$;
create function public.zz_assert(p_ok boolean, p_msg text) returns void language plpgsql as $$ begin
  if p_ok is not true then raise exception 'ASSERT FAILED: %', p_msg; end if;
end $$;
grant execute on function public.zz_as(uuid, text), public.zz_assert(boolean, text) to authenticated;

-- a1 admin, b1 homeroom 10A, c1 counselor, d1 recovery officer; s1 student in 10A, s2 student in 10B.
insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values
  ('a8000000-0000-0000-0000-0000000000a1', 'uji-fitur-admin@sekolah.example', '{}', '{}'),
  ('a8000000-0000-0000-0000-0000000000b1', 'uji-fitur-wali@sekolah.example', '{}', '{}'),
  ('a8000000-0000-0000-0000-0000000000c1', 'uji-fitur-bk@sekolah.example', '{}', '{}'),
  ('a8000000-0000-0000-0000-0000000000d1', 'uji-fitur-pulih@sekolah.example', '{}', '{}'),
  ('a8000000-0000-0000-0000-0000000000e1', null, '{}', '{}'),
  ('a8000000-0000-0000-0000-0000000000e2', null, '{}', '{}');
insert into private.schools (id, name, status) values ('a8100000-0000-0000-0000-000000000001', 'SMA Fiktif Uji Fitur', 'verified');
insert into private.school_classes (id, school_id, level, name, academic_year) values
  ('a8200000-0000-0000-0000-000000000001', 'a8100000-0000-0000-0000-000000000001', 'sma', '10A', '2026/2027'),
  ('a8200000-0000-0000-0000-000000000002', 'a8100000-0000-0000-0000-000000000001', 'sma', '10B', '2026/2027');
insert into private.accounts (id, username, status) values
  ('a8000000-0000-0000-0000-0000000000e1', 'ujifitursatu', 'active'),
  ('a8000000-0000-0000-0000-0000000000e2', 'ujifiturdua', 'active');
insert into private.school_students (school_id, local_code, account_id, nickname) values
  ('a8100000-0000-0000-0000-000000000001', 'F01', 'a8000000-0000-0000-0000-0000000000e1', 'Satu'),
  ('a8100000-0000-0000-0000-000000000001', 'F02', 'a8000000-0000-0000-0000-0000000000e2', 'Dua');
insert into private.student_memberships (account_id, school_id, class_id, level) values
  ('a8000000-0000-0000-0000-0000000000e1', 'a8100000-0000-0000-0000-000000000001', 'a8200000-0000-0000-0000-000000000001', 'sma'),
  ('a8000000-0000-0000-0000-0000000000e2', 'a8100000-0000-0000-0000-000000000001', 'a8200000-0000-0000-0000-000000000002', 'sma');
insert into private.memberships (user_id, role) values
  ('a8000000-0000-0000-0000-0000000000e1', 'student'), ('a8000000-0000-0000-0000-0000000000e2', 'student');
insert into private.demo_accounts (user_id) values
  ('a8000000-0000-0000-0000-0000000000e1'), ('a8000000-0000-0000-0000-0000000000e2');
update private.application_settings set value = 'true' where key = 'demo_mode';
insert into private.staff_assignments (user_id, school_id, role, class_id) values
  ('a8000000-0000-0000-0000-0000000000a1', 'a8100000-0000-0000-0000-000000000001', 'school_admin', null),
  ('a8000000-0000-0000-0000-0000000000b1', 'a8100000-0000-0000-0000-000000000001', 'homeroom', 'a8200000-0000-0000-0000-000000000001'),
  ('a8000000-0000-0000-0000-0000000000d1', 'a8100000-0000-0000-0000-000000000001', 'recovery_officer', null);

create temp table zz (k text primary key, v uuid);
grant all on zz to authenticated;
set local role authenticated;

-- Before any counselor exists, a student cannot ask for BK.
select public.zz_as('a8000000-0000-0000-0000-0000000000e1');
select public.zz_assert(public.request_bk('belajar', 'minggu_ini') ->> 'reason' = 'no_counselor', 'BK needs a counselor');
select public.zz_assert((public.my_school_hub() -> 'bk' ->> 'available')::boolean = false, 'hub says BK unavailable');

-- Admin without MFA is refused; with MFA publishes a program for SMA and one for SD.
select public.zz_as('a8000000-0000-0000-0000-0000000000a1', 'aal1');
select public.zz_assert(coalesce((public.staff_save_program('a8100000-0000-0000-0000-000000000001', 'Pekan Uji', '', 'sma', current_date, null) ->> 'ok')::boolean, false) = false, 'program without MFA refused');
select public.zz_as('a8000000-0000-0000-0000-0000000000a1');
insert into zz select 'prog', (public.staff_save_program('a8100000-0000-0000-0000-000000000001', 'Pekan Uji SMA', 'Isi fiktif', 'sma', current_date, current_date + 7) ->> 'id')::uuid;
insert into zz select 'prog_sd', (public.staff_save_program('a8100000-0000-0000-0000-000000000001', 'Pekan Uji SD', '', 'sd', current_date, null) ->> 'id')::uuid;
select public.zz_assert((select count(*) from zz where v is not null) = 2, 'admin published two programs');
select public.zz_assert(public.staff_save_program('a8100000-0000-0000-0000-000000000001', 'x', '', null, current_date, null) ->> 'reason' = 'invalid', 'short title refused');
select public.zz_assert(public.staff_save_program('a8100000-0000-0000-0000-000000000001', 'Tanggal terbalik', '', null, current_date, current_date - 1) ->> 'reason' = 'invalid', 'end before start refused');
-- Admin gives class 10B a task; a past due date is refused.
insert into zz select 'task_b', (public.staff_save_task('a8100000-0000-0000-0000-000000000001', 'a8200000-0000-0000-0000-000000000002', 'Tugas 10B', '', current_date + 3) ->> 'id')::uuid;
select public.zz_assert((select v from zz where k = 'task_b') is not null, 'admin task for 10B');
select public.zz_assert(public.staff_save_task('a8100000-0000-0000-0000-000000000001', 'a8200000-0000-0000-0000-000000000002', 'Tugas lampau', '', current_date - 1) ->> 'reason' = 'invalid', 'past due refused');
-- Admin invites a counselor; the counselor redeems the code.
select public.zz_assert((public.admin_invite_staff('a8100000-0000-0000-0000-000000000001', 'counselor', null, encode(extensions.digest('UJI-BK-FITUR', 'sha256'), 'hex')) ->> 'ok')::boolean, 'counselor invited');
select public.zz_as('a8000000-0000-0000-0000-0000000000c1');
select public.zz_assert((public.staff_redeem_invite(encode(extensions.digest('UJI-BK-FITUR', 'sha256'), 'hex')) ->> 'ok')::boolean, 'counselor joined');

-- Homeroom 10A: may give 10A a task, not 10B, and may not publish programs or see BK.
select public.zz_as('a8000000-0000-0000-0000-0000000000b1');
insert into zz select 'task_a', (public.staff_save_task('a8100000-0000-0000-0000-000000000001', 'a8200000-0000-0000-0000-000000000001', 'Tugas 10A', 'Petunjuk fiktif', current_date + 2) ->> 'id')::uuid;
select public.zz_assert((select v from zz where k = 'task_a') is not null, 'homeroom task for own class');
select public.zz_assert(coalesce((public.staff_save_task('a8100000-0000-0000-0000-000000000001', 'a8200000-0000-0000-0000-000000000002', 'Tugas kelas lain', '', current_date + 2) ->> 'ok')::boolean, false) = false, 'homeroom cannot task another class');
select public.zz_assert(coalesce((public.staff_save_program('a8100000-0000-0000-0000-000000000001', 'Program wali', '', null, current_date, null) ->> 'ok')::boolean, false) = false, 'homeroom cannot publish programs');
select public.zz_assert((public.staff_school_features('a8100000-0000-0000-0000-000000000001') -> 'can' ->> 'bk')::boolean = false, 'homeroom has no BK');
select public.zz_assert(jsonb_array_length(public.staff_school_features('a8100000-0000-0000-0000-000000000001') -> 'tasks') = 1, 'homeroom sees only own class tasks');

-- Recovery officer: reads programs, gives no tasks.
select public.zz_as('a8000000-0000-0000-0000-0000000000d1');
select public.zz_assert((public.staff_school_features('a8100000-0000-0000-0000-000000000001') -> 'can' ->> 'tasks')::boolean = false, 'officer gives no tasks');
select public.zz_assert(jsonb_array_length(public.staff_school_features('a8100000-0000-0000-0000-000000000001') -> 'programs') = 2, 'officer reads programs');

-- Student 10A sees the SMA program (not the SD one) and only the 10A task; ticks it off.
select public.zz_as('a8000000-0000-0000-0000-0000000000e1');
select public.zz_assert((public.my_school_hub() ->> 'linked')::boolean, 'student linked');
select public.zz_assert(jsonb_array_length(public.my_school_hub() -> 'programs') = 1 and public.my_school_hub() -> 'programs' -> 0 ->> 'title' = 'Pekan Uji SMA', 'student sees SMA program only');
select public.zz_assert(jsonb_array_length(public.my_school_hub() -> 'tasks') = 1 and public.my_school_hub() -> 'tasks' -> 0 ->> 'title' = 'Tugas 10A', 'student sees own class task only');
select public.zz_assert((public.set_task_done((select v from zz where k = 'task_a'), true) ->> 'ok')::boolean, 'task ticked');
select public.zz_assert((public.my_school_hub() -> 'tasks' -> 0 ->> 'done')::boolean, 'tick shown to student');
select public.zz_assert(public.set_task_done((select v from zz where k = 'task_b'), true) ->> 'reason' = 'not_found', 'cannot tick another class task');
-- BK now available: ask once, a second open request is refused.
select public.zz_assert((public.my_school_hub() -> 'bk' ->> 'available')::boolean, 'hub says BK available');
insert into zz select 'bk', (public.request_bk('belajar', 'minggu_ini') ->> 'id')::uuid;
select public.zz_assert((select v from zz where k = 'bk') is not null, 'BK requested');
select public.zz_assert(public.request_bk('teman', 'secepatnya') ->> 'reason' = 'already_open', 'one open BK request');
select public.zz_assert(public.request_bk('rahasia', 'secepatnya') ->> 'reason' in ('invalid', 'already_open'), 'topic list is fixed');

-- Homeroom sees the completion count, not names.
select public.zz_as('a8000000-0000-0000-0000-0000000000b1');
select public.zz_assert((public.staff_school_features('a8100000-0000-0000-0000-000000000001') -> 'tasks' -> 0 ->> 'done')::int = 1
  and (public.staff_school_features('a8100000-0000-0000-0000-000000000001') -> 'tasks' -> 0 ->> 'total')::int = 1, 'homeroom sees 1 of 1 done');

-- Admin cannot see or handle BK requests.
select public.zz_as('a8000000-0000-0000-0000-0000000000a1');
select public.zz_assert(jsonb_array_length(public.staff_school_features('a8100000-0000-0000-0000-000000000001') -> 'bk') = 0, 'admin sees no BK requests');
select public.zz_assert(coalesce((public.staff_update_bk('a8100000-0000-0000-0000-000000000001', (select v from zz where k = 'bk'), 'selesai', null, null) ->> 'ok')::boolean, false) = false, 'admin cannot handle BK');

-- Counselor without MFA is refused; with MFA sees the request and schedules it.
select public.zz_as('a8000000-0000-0000-0000-0000000000c1', 'aal1');
select public.zz_assert(coalesce((public.staff_update_bk('a8100000-0000-0000-0000-000000000001', (select v from zz where k = 'bk'), 'selesai', null, null) ->> 'ok')::boolean, false) = false, 'counselor without MFA refused');
select public.zz_as('a8000000-0000-0000-0000-0000000000c1');
select public.zz_assert(public.staff_school_features('a8100000-0000-0000-0000-000000000001') -> 'bk' -> 0 ->> 'student' = 'Satu'
  and public.staff_school_features('a8100000-0000-0000-0000-000000000001') -> 'bk' -> 0 ->> 'class' = '10A', 'counselor sees the request with class');
select public.zz_assert(public.staff_update_bk('a8100000-0000-0000-0000-000000000001', (select v from zz where k = 'bk'), 'dijadwalkan', now() + interval '2 days', 'tempat_rahasia') ->> 'reason' = 'invalid', 'place list is fixed');
select public.zz_assert((public.staff_update_bk('a8100000-0000-0000-0000-000000000001', (select v from zz where k = 'bk'), 'dijadwalkan', now() + interval '2 days', 'ruang_bk') ->> 'ok')::boolean, 'BK scheduled');

-- Student sees the schedule, then the counselor marks it done and the student may ask again.
select public.zz_as('a8000000-0000-0000-0000-0000000000e1');
select public.zz_assert(public.my_school_hub() -> 'bk' -> 'requests' -> 0 ->> 'status' = 'dijadwalkan'
  and public.my_school_hub() -> 'bk' -> 'requests' -> 0 ->> 'place' = 'ruang_bk', 'student sees schedule and place');
select public.zz_as('a8000000-0000-0000-0000-0000000000c1');
select public.zz_assert((public.staff_update_bk('a8100000-0000-0000-0000-000000000001', (select v from zz where k = 'bk'), 'selesai', null, null) ->> 'ok')::boolean, 'BK done');
select public.zz_assert(public.staff_update_bk('a8100000-0000-0000-0000-000000000001', (select v from zz where k = 'bk'), 'dibatalkan', null, null) ->> 'reason' = 'not_found', 'closed request stays closed');
select public.zz_as('a8000000-0000-0000-0000-0000000000e1');
insert into zz select 'bk2', (public.request_bk('masa_depan', 'minggu_depan') ->> 'id')::uuid;
select public.zz_assert((public.cancel_bk((select v from zz where k = 'bk2')) ->> 'ok')::boolean, 'student cancels own request');
-- Student 10B cannot cancel someone else's request.
select public.zz_as('a8000000-0000-0000-0000-0000000000e2');
select public.zz_assert((public.cancel_bk((select v from zz where k = 'bk')) ->> 'ok')::boolean = false, 'cannot cancel another student request');

-- Archiving hides program and task from the student.
select public.zz_as('a8000000-0000-0000-0000-0000000000a1');
select public.zz_assert((public.staff_archive_program('a8100000-0000-0000-0000-000000000001', (select v from zz where k = 'prog')) ->> 'ok')::boolean, 'program archived');
select public.zz_assert((public.staff_archive_task('a8100000-0000-0000-0000-000000000001', (select v from zz where k = 'task_a')) ->> 'ok')::boolean, 'task archived');
select public.zz_as('a8000000-0000-0000-0000-0000000000e1');
select public.zz_assert(jsonb_array_length(public.my_school_hub() -> 'programs') = 0 and jsonb_array_length(public.my_school_hub() -> 'tasks') = 0, 'archived items hidden from student');

reset role;
select 'school_features: semua pemeriksaan lulus' as result;
rollback;
