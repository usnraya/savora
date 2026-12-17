-- UNVERIFIED. Fictional fixtures; one rolled-back transaction after migrations through 20261214000010.
begin;
create function public.zz_u(n integer) returns uuid language sql immutable as $$ select ('76000000-0000-0000-0000-' || lpad(n::text, 12, '0'))::uuid $$;
create function public.zz_as(n integer) returns void language plpgsql as $$ begin
  perform set_config('request.jwt.claim.sub', public.zz_u(n)::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', public.zz_u(n), 'role', 'authenticated')::text, true);
end $$;
create function public.zz_assert(p_ok boolean, p_msg text) returns void language plpgsql as $$ begin
  if p_ok is not true then raise exception 'ASSERT FAILED: %', p_msg; end if;
end $$;
create function public.zz_expect(p_sql text, p_state text, p_msg text) returns void language plpgsql as $$
declare v_failed boolean := false; v_state text; v_text text;
begin
  begin execute p_sql; exception when others then v_failed := true; v_state := sqlstate; v_text := sqlerrm; end;
  if not v_failed then raise exception 'EXPECTED FAILURE, got success: %', p_sql; end if;
  if v_state <> p_state or v_text not like p_msg then raise exception 'WRONG ERROR for %: expected % / %, got % / %', p_sql, p_state, p_msg, v_state, v_text; end if;
end $$;
grant execute on function public.zz_u(integer), public.zz_as(integer), public.zz_assert(boolean, text), public.zz_expect(text, text, text) to anon, authenticated;

-- 1 SMA grade 11  2 SMA grade 12  3 SMP grade 8  4 moderator  5 SMA not demo
insert into auth.users (id) select public.zz_u(n) from generate_series(1, 5) n;
insert into private.memberships (user_id, role) values (public.zz_u(1), 'student'), (public.zz_u(2), 'student'), (public.zz_u(3), 'student'), (public.zz_u(4), 'moderator'), (public.zz_u(5), 'student');
insert into private.student_profiles (user_id, birth_date, grade) values
  (public.zz_u(1), (current_date - interval '16 years')::date, 11), (public.zz_u(2), (current_date - interval '17 years')::date, 12),
  (public.zz_u(3), (current_date - interval '14 years')::date, 8), (public.zz_u(5), (current_date - interval '16 years')::date, 11);
insert into private.demo_accounts (user_id) select public.zz_u(n) from generate_series(1, 4) n;
update private.application_settings set value = 'true' where key = 'demo_mode';

select public.zz_assert(not exists (select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'private' and c.relname in ('sma_interest_profiles', 'sma_goals', 'sma_reflections') and not c.relrowsecurity), 'RLS on');
select public.zz_assert(has_function_privilege('authenticated', 'public.add_goal(text,text,date)', 'execute') and not has_function_privilege('anon', 'public.add_goal(text,text,date)', 'execute') and not has_function_privilege('authenticated', 'private.require_sma()', 'execute'), 'grants');

set local role authenticated;
select public.zz_as(3);
select public.zz_expect($q$select * from public.my_goals()$q$, '42501', 'Not authorized');
select public.zz_expect($q$select public.add_goal('Tujuan', 'kuliah')$q$, '42501', 'Not authorized');
select public.zz_as(4);
select public.zz_expect($q$select * from public.growth_summary()$q$, '42501', 'Not authorized');
select public.zz_as(5);
select public.zz_expect($q$select * from public.my_goals()$q$, '42501', 'Demo mode required');
select public.zz_as(1);
select public.zz_expect($q$select * from private.sma_goals$q$, '42501', 'permission denied for table sma_goals');
select public.zz_expect($q$select * from private.sma_reflections$q$, '42501', 'permission denied for table sma_reflections');
select public.zz_expect($q$select public.add_goal('   ', 'kuliah')$q$, '22023', 'Invalid title');
select public.zz_expect($q$select public.add_goal('Tujuan', 'jabatan')$q$, '22023', 'Invalid category');
select public.zz_expect($q$select public.add_reflection('Catatan', 9::smallint)$q$, '22023', 'Invalid mood');
select public.zz_expect($q$select public.add_reflection(' ', 3::smallint)$q$, '22023', 'Invalid note');
select public.zz_expect($q$select public.save_interest_profile(array[1,2,3]::smallint[])$q$, '22023', 'Invalid answers');
select public.zz_expect($q$select public.save_interest_profile(array[1,2,3,4,1,2,3,4,1,2,3,4,1,2,3,4,1,5]::smallint[])$q$, '22023', 'Invalid answers');
select public.zz_expect($q$select public.save_interest_profile(array[1,2,3,4,1,2,3,4,1,2,3,4,1,2,3,4,1,null]::smallint[])$q$, '22023', 'Invalid answers');
select public.zz_assert((select has_profile = false and goals_active = 0 and goals_done = 0 and reflections = 0 from public.growth_summary()), 'fresh summary');

-- scores: indexes 0,6,12 -> type 0 ; 1,7,13 -> type 1 ...
select public.zz_assert(public.save_interest_profile(array[4,1,1,1,1,1, 4,1,1,1,1,1, 4,1,1,1,1,2]::smallint[]) = array[12,3,3,3,3,4]::smallint[], 'scores computed on the server');
select public.zz_assert((select scores = array[12,3,3,3,3,4]::smallint[] from public.my_interest_profile()), 'profile stored');
select public.zz_assert(public.save_interest_profile(array[1,1,1,1,1,4, 1,1,1,1,1,4, 1,1,1,1,1,4]::smallint[]) = array[3,3,3,3,3,12]::smallint[], 'retake replaces');
select public.zz_assert((select count(*) from public.my_interest_profile()) = 1, 'single profile row');

select set_config('t.goal', public.add_goal('  Mencari tahu jurusan Teknik  ', 'kuliah', date '2027-03-17')::text, true);
select public.zz_assert((select title = 'Mencari tahu jurusan Teknik' and target_month = date '2027-03-01' and status = 'aktif' from public.my_goals() limit 1), 'goal normalized');
select public.add_goal('Latihan UTBK', 'kemampuan');
select public.zz_assert((select goals_active = 2 from public.growth_summary()), 'two active');
select public.set_goal_status(current_setting('t.goal')::uuid, true);
select public.zz_assert((select goals_done = 1 and goals_active = 1 from public.growth_summary()) and (select status = 'selesai' and completed_at is not null from public.my_goals() where id = current_setting('t.goal')::uuid), 'done');
select public.set_goal_status(current_setting('t.goal')::uuid, false);
select public.zz_assert((select status = 'aktif' and completed_at is null from public.my_goals() where id = current_setting('t.goal')::uuid), 'reopened');
select set_config('t.note', public.add_reflection('Hari ini aku merasa lebih tenang setelah belajar.', 4::smallint)::text, true);
select public.add_reflection('Catatan tanpa suasana hati');
select public.zz_assert((select reflections = 2 from public.growth_summary()) and (select count(*) from public.my_reflections()) = 2, 'two reflections');

-- isolation: another SMA student sees none of this and cannot touch it
select public.zz_as(2);
select public.zz_assert((select count(*) from public.my_goals()) = 0 and (select count(*) from public.my_reflections()) = 0 and (select count(*) from public.my_interest_profile()) = 0, 'other student sees nothing');
select public.zz_expect($q$select public.set_goal_status(current_setting('t.goal')::uuid, true)$q$, '22023', 'Goal not found');
select public.zz_expect($q$select public.delete_goal(current_setting('t.goal')::uuid)$q$, '22023', 'Goal not found');
select public.zz_expect($q$select public.delete_reflection(current_setting('t.note')::uuid)$q$, '22023', 'Reflection not found');
select public.zz_as(1);
select public.delete_goal(current_setting('t.goal')::uuid);
select public.delete_reflection(current_setting('t.note')::uuid);
select public.zz_assert((select count(*) from public.my_goals()) = 1 and (select reflections = 1 from public.growth_summary()), 'own deletes');
-- caps
select public.add_goal('Tujuan ' || n, 'karier') from generate_series(1, 19) n;
select public.zz_expect($q$select public.add_goal('Tujuan lagi', 'karier')$q$, '22023', 'Too many active goals');
reset role;
select public.zz_assert(not exists (select 1 from private.audit_log where action like 'sma_%' and detail::text ~* 'Mencari|Latihan UTBK|tenang'), 'no free text in audit');
select public.zz_assert(exists (select 1 from private.audit_log where action = 'sma_interest_saved'), 'audit written');
rollback;
