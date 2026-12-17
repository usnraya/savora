-- UNVERIFIED. Fictional test fixtures only; run after all migrations through 20261214000008.
-- One transaction, rolled back. The database may already contain other demo accounts and XP.
begin;
create function public.zz_u(n integer) returns uuid language sql immutable as $$ select ('74000000-0000-0000-0000-' || lpad(n::text, 12, '0'))::uuid $$;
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

-- 1 SMP, 2 SD, 3 SMA, 4 moderator, 5 SMP (not demo), 6 another SMP.
insert into auth.users (id) select public.zz_u(n) from generate_series(1, 6) n;
insert into private.memberships (user_id, role) values (public.zz_u(1), 'student'), (public.zz_u(2), 'student'), (public.zz_u(3), 'student'), (public.zz_u(4), 'moderator'), (public.zz_u(5), 'student'), (public.zz_u(6), 'student');
insert into private.student_profiles (user_id, birth_date, grade) values
  (public.zz_u(1), (current_date - interval '14 years')::date, 8),
  (public.zz_u(2), (current_date - interval '10 years')::date, 5),
  (public.zz_u(3), (current_date - interval '16 years')::date, 11),
  (public.zz_u(5), (current_date - interval '14 years')::date, 8),
  (public.zz_u(6), (current_date - interval '13 years')::date, 7);
insert into private.demo_accounts (user_id) select public.zz_u(n) from generate_series(1, 6) n where n <> 5;
update private.application_settings set value = 'true' where key = 'demo_mode';
select public.zz_assert((select count(*) from private.smp_quizzes) = 6, 'six quizzes seeded');
select public.zz_assert(has_function_privilege('authenticated', 'public.submit_smp_quiz(text,smallint[])', 'execute') and has_function_privilege('authenticated', 'public.my_smp_progress()', 'execute'), 'authenticated functions granted');
select public.zz_assert(not has_function_privilege('anon', 'public.submit_smp_quiz(text,smallint[])', 'execute') and not has_function_privilege('anon', 'public.my_smp_progress()', 'execute'), 'anon functions closed');
select public.zz_assert(not has_function_privilege('authenticated', 'private.require_smp()', 'execute') and not has_function_privilege('authenticated', 'private.smp_total_xp(uuid)', 'execute'), 'helpers closed');
select public.zz_assert(not exists (select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'private' and c.relkind = 'r' and c.relname like 'smp\_%' and not c.relrowsecurity), 'RLS enabled');

set local role authenticated;
select public.zz_as(2);
select public.zz_expect($q$select * from public.my_smp_progress()$q$, '42501', 'Not authorized');
select public.zz_as(3);
select public.zz_expect($q$select * from public.submit_smp_quiz('smp-matematika', array[1,0,1,0]::smallint[])$q$, '42501', 'Not authorized');
select public.zz_as(4);
select public.zz_expect($q$select * from public.my_smp_progress()$q$, '42501', 'Not authorized');
select public.zz_as(5);
select public.zz_expect($q$select * from public.my_smp_progress()$q$, '42501', 'Demo mode required');
select public.zz_as(1);
select public.zz_expect($q$select * from private.smp_completions$q$, '42501', 'permission denied for table smp_completions');
select public.zz_expect($q$insert into private.smp_xp_events (user_id, quiz_id, xp) values (public.zz_u(1), 'smp-matematika', 1000)$q$, '42501', 'permission denied for table smp_xp_events');
select public.zz_expect($q$select * from public.submit_smp_quiz('bad', array[1,0,1,0]::smallint[])$q$, '22023', 'Invalid quiz or answers');
select public.zz_expect($q$select * from public.submit_smp_quiz('smp-matematika', array[1,0,null,0]::smallint[])$q$, '22023', 'Invalid quiz or answers');
select public.zz_expect($q$select * from public.submit_smp_quiz('smp-matematika', array[1,0,1]::smallint[])$q$, '22023', 'Invalid quiz or answers');
select public.zz_expect($q$select * from public.submit_smp_quiz('smp-matematika', array[1,0,1,3]::smallint[])$q$, '22023', 'Invalid quiz or answers');
select public.zz_assert((select total_xp = 0 and level = 1 and completed_quizzes = '{}' from public.my_smp_progress()), 'fresh progress');
select public.zz_assert((select score = 3 and not completed and xp_awarded = 0 from public.submit_smp_quiz('smp-matematika', array[1,0,0,0]::smallint[])), 'wrong answer gives no XP');
select public.zz_assert((select score = 4 and completed and xp_awarded = 10 from public.submit_smp_quiz('smp-matematika', array[1,0,1,0]::smallint[])), 'first completion');
select public.zz_assert((select score = 4 and completed and xp_awarded = 0 from public.submit_smp_quiz('smp-matematika', array[1,0,1,0]::smallint[])), 'retry no XP');
select public.zz_expect($q$select public.claim_smp_challenge('smp-langkah-awal')$q$, '22023', 'Challenge not complete');
select public.zz_assert((select xp_awarded = 10 from public.submit_smp_quiz('smp-ipa', array[0,1,1,0]::smallint[])), 'second quiz');
select public.zz_assert((select claimable_challenges = array['smp-langkah-awal'] from public.my_smp_progress()), 'challenge claimable');
select public.zz_assert(public.claim_smp_challenge('smp-langkah-awal') = 10, 'challenge claim');
select public.zz_expect($q$select public.claim_smp_challenge('smp-langkah-awal')$q$, '23505', 'Challenge already claimed');
select public.zz_assert((select total_xp = 30 and level = 2 and level_min_xp = 25 and next_level_xp = 50 from public.my_smp_progress()), 'level 2 at 30 XP');
select public.zz_as(6);
select public.zz_assert((select total_xp = 0 and level = 1 and completed_quizzes = '{}' from public.my_smp_progress()), 'other student isolated');
select public.zz_expect($q$select public.claim_smp_challenge('smp-langkah-awal')$q$, '22023', 'Challenge not complete');
reset role;
select public.zz_assert((select count(*) from private.smp_xp_events where user_id = public.zz_u(1)) = 2 and (select sum(xp) from private.smp_xp_events where user_id = public.zz_u(1)) = 20 and (select sum(xp) from private.smp_challenge_claims where user_id = public.zz_u(1)) = 10, 'own ledger totals');
select public.zz_assert((select count(*) from private.audit_log where actor_id = public.zz_u(1) and action in ('smp_quiz_xp', 'smp_challenge_xp')) = 3, 'events audited');
rollback;
