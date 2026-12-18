-- Kabar and push for school tasks and programs (migration 20261218000039).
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

-- a1 admin; e1 SMA 10A, e2 SMA 10B, e3 SD 4A (all one fictional school). e1 and e3 have a push device.
insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data, created_at) values
  ('a9000000-0000-0000-0000-0000000000a1', 'uji-kabar-admin@sekolah.example', '{}', '{}', now() - interval '1 day'),
  ('a9000000-0000-0000-0000-0000000000e1', null, '{}', '{}', now() - interval '1 day'),
  ('a9000000-0000-0000-0000-0000000000e2', null, '{}', '{}', now() - interval '1 day'),
  ('a9000000-0000-0000-0000-0000000000e3', null, '{}', '{}', now() - interval '1 day');
insert into private.schools (id, name, status) values ('a9100000-0000-0000-0000-000000000001', 'Sekolah Fiktif Uji Kabar', 'verified');
insert into private.school_classes (id, school_id, level, name, academic_year) values
  ('a9200000-0000-0000-0000-000000000001', 'a9100000-0000-0000-0000-000000000001', 'sma', '10A', '2026/2027'),
  ('a9200000-0000-0000-0000-000000000002', 'a9100000-0000-0000-0000-000000000001', 'sma', '10B', '2026/2027'),
  ('a9200000-0000-0000-0000-000000000003', 'a9100000-0000-0000-0000-000000000001', 'sd', '4A', '2026/2027');
insert into private.accounts (id, username, status) values
  ('a9000000-0000-0000-0000-0000000000e1', 'ujikabarsatu', 'active'),
  ('a9000000-0000-0000-0000-0000000000e2', 'ujikabardua', 'active'),
  ('a9000000-0000-0000-0000-0000000000e3', 'ujikabartiga', 'active');
insert into private.school_students (school_id, local_code, account_id, nickname) values
  ('a9100000-0000-0000-0000-000000000001', 'K01', 'a9000000-0000-0000-0000-0000000000e1', 'Satu'),
  ('a9100000-0000-0000-0000-000000000001', 'K02', 'a9000000-0000-0000-0000-0000000000e2', 'Dua'),
  ('a9100000-0000-0000-0000-000000000001', 'K03', 'a9000000-0000-0000-0000-0000000000e3', 'Tiga');
insert into private.student_memberships (account_id, school_id, class_id, level) values
  ('a9000000-0000-0000-0000-0000000000e1', 'a9100000-0000-0000-0000-000000000001', 'a9200000-0000-0000-0000-000000000001', 'sma'),
  ('a9000000-0000-0000-0000-0000000000e2', 'a9100000-0000-0000-0000-000000000001', 'a9200000-0000-0000-0000-000000000002', 'sma'),
  ('a9000000-0000-0000-0000-0000000000e3', 'a9100000-0000-0000-0000-000000000001', 'a9200000-0000-0000-0000-000000000003', 'sd');
insert into private.memberships (user_id, role) values
  ('a9000000-0000-0000-0000-0000000000e1', 'student'), ('a9000000-0000-0000-0000-0000000000e2', 'student'),
  ('a9000000-0000-0000-0000-0000000000e3', 'student');
insert into private.demo_accounts (user_id) values
  ('a9000000-0000-0000-0000-0000000000e1'), ('a9000000-0000-0000-0000-0000000000e2'), ('a9000000-0000-0000-0000-0000000000e3');
update private.application_settings set value = 'true' where key = 'demo_mode';
insert into private.staff_assignments (user_id, school_id, role, class_id) values
  ('a9000000-0000-0000-0000-0000000000a1', 'a9100000-0000-0000-0000-000000000001', 'school_admin', null);
insert into private.push_subscriptions (user_id, endpoint, p256dh, auth) values
  ('a9000000-0000-0000-0000-0000000000e1', 'https://push.example/uji-kabar-1', repeat('A', 60), repeat('B', 16)),
  ('a9000000-0000-0000-0000-0000000000e3', 'https://push.example/uji-kabar-3', repeat('A', 60), repeat('B', 16));
delete from private.push_outbox where user_id in ('a9000000-0000-0000-0000-0000000000e1', 'a9000000-0000-0000-0000-0000000000e3');

set local role authenticated;

-- Before anything is given, the school adds no Kabar.
select public.zz_as('a9000000-0000-0000-0000-0000000000e1');
select public.zz_assert(not exists (select 1 from public.my_inbox() where area = 'sekolah'), 'no school news yet');

-- Admin gives 10A a task and publishes an SMA program and an SD program.
select public.zz_as('a9000000-0000-0000-0000-0000000000a1');
select public.zz_assert((public.staff_save_task('a9100000-0000-0000-0000-000000000001', 'a9200000-0000-0000-0000-000000000001', 'Rangkum bab 3', 'Isi fiktif', current_date + 3) ->> 'ok')::boolean, 'task for 10A');
select public.zz_assert((public.staff_save_program('a9100000-0000-0000-0000-000000000001', 'Pekan Literasi SMA', '', 'sma', current_date, current_date + 7) ->> 'ok')::boolean, 'SMA program');
select public.zz_assert((public.staff_save_program('a9100000-0000-0000-0000-000000000001', 'Hari Cuci Tangan SD', '', 'sd', current_date, null) ->> 'ok')::boolean, 'SD program');

-- e1 (10A, SMA): sees the task and the SMA program, unread, counted on the bell; not the SD program.
select public.zz_as('a9000000-0000-0000-0000-0000000000e1');
select public.zz_assert((select count(*) from public.my_inbox() where kind = 'class_task' and detail = 'Rangkum bab 3' and unread) = 1, '10A student sees the task as new');
select public.zz_assert((select count(*) from public.my_inbox() where kind = 'school_program' and detail = 'Pekan Literasi SMA') = 1, 'SMA student sees SMA program');
select public.zz_assert(not exists (select 1 from public.my_inbox() where detail = 'Hari Cuci Tangan SD'), 'SMA student does not see SD program');
select public.zz_assert((select kabar from public.my_unread()) = 2, 'bell counts task and program');
select public.mark_seen('kabar');
select public.zz_assert((select kabar from public.my_unread()) = 0, 'opening Kabar clears the bell');

-- e2 (10B): no task from 10A, but the SMA program.
select public.zz_as('a9000000-0000-0000-0000-0000000000e2');
select public.zz_assert(not exists (select 1 from public.my_inbox() where kind = 'class_task'), 'other class sees no task');
select public.zz_assert(exists (select 1 from public.my_inbox() where kind = 'school_program'), '10B sees the SMA program');

-- e3 (SD 4A): SD program only.
select public.zz_as('a9000000-0000-0000-0000-0000000000e3');
select public.zz_assert((select count(*) from public.my_inbox() where area = 'sekolah') = 1, 'SD student sees one school item');
select public.zz_assert(exists (select 1 from public.my_inbox() where detail = 'Hari Cuci Tangan SD'), 'SD student sees the SD program');

reset role;
-- Push: e1 queued (task and program), e3 queued (SD program), e2 has no device so is never queued.
select public.zz_assert(exists (select 1 from private.push_outbox where user_id = 'a9000000-0000-0000-0000-0000000000e1'), 'push queued for 10A student');
select public.zz_assert(exists (select 1 from private.push_outbox where user_id = 'a9000000-0000-0000-0000-0000000000e3'), 'push queued for SD student');
select public.zz_assert(not exists (select 1 from private.push_outbox where user_id = 'a9000000-0000-0000-0000-0000000000e2'), 'no push without a device');

-- Archived tasks leave Kabar.
update private.class_tasks set archived_at = now() where title = 'Rangkum bab 3' and school_id = 'a9100000-0000-0000-0000-000000000001';
set local role authenticated;
select public.zz_as('a9000000-0000-0000-0000-0000000000e1');
select public.zz_assert(not exists (select 1 from public.my_inbox() where kind = 'class_task'), 'archived task leaves Kabar');

reset role;
-- Helpers stay private.
select public.zz_assert(not has_function_privilege('authenticated', 'private.student_events(uuid)', 'execute'), 'student_events private');
select public.zz_assert(not has_function_privilege('authenticated', 'private.push_on_class_task()', 'execute'), 'push trigger private');

rollback;
