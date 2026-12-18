-- UNVERIFIED. Run only as a privileged user (postgres) after ALL migrations through 20261214000007.
-- Fictional fixtures; everything is rolled back. Replaces the obsolete learning_foundation.sql
-- (which asserted that clients had NO access, no longer true after migration 7).
begin;

create function public.zz_u(n integer) returns uuid language sql immutable as
$$ select ('73000000-0000-0000-0000-' || lpad(n::text, 12, '0'))::uuid $$;
create function public.zz_as(n integer) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', public.zz_u(n)::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', public.zz_u(n), 'role', 'authenticated')::text, true);
end $$;
create function public.zz_assert(p_ok boolean, p_msg text) returns void language plpgsql as $$
begin
  if p_ok is not true then raise exception 'ASSERT FAILED: %', p_msg; end if;
end $$;
create function public.zz_expect(p_sql text, p_state text, p_msg text) returns void language plpgsql as $$
declare v_failed boolean := false; v_state text; v_text text;
begin
  begin
    execute p_sql;
  exception when others then
    v_failed := true; v_state := sqlstate; v_text := sqlerrm;
  end;
  if not v_failed then raise exception 'EXPECTED FAILURE, got success: %', p_sql; end if;
  if v_state <> p_state or v_text not like p_msg then
    raise exception 'WRONG ERROR for %: expected % / %, got % / %', p_sql, p_state, p_msg, v_state, v_text;
  end if;
end $$;
grant execute on function public.zz_u(integer), public.zz_as(integer), public.zz_assert(boolean, text),
  public.zz_expect(text, text, text) to anon, authenticated;

-- 1 SD student (grade 5)  2 SMP student (grade 8)  3 moderator  4 SD student NOT demo-flagged  5 SD student (grade 1)
insert into auth.users (id) select public.zz_u(n) from generate_series(1, 5) n;
insert into private.memberships (user_id, role) values
  (public.zz_u(1), 'student'), (public.zz_u(2), 'student'), (public.zz_u(3), 'moderator'),
  (public.zz_u(4), 'student'), (public.zz_u(5), 'student');
insert into private.student_profiles (user_id, birth_date, grade) values
  (public.zz_u(1), (current_date - interval '10 years')::date, 5),
  (public.zz_u(2), (current_date - interval '14 years')::date, 8),
  (public.zz_u(4), (current_date - interval '10 years')::date, 5),
  (public.zz_u(5), (current_date - interval '7 years')::date, 1);
insert into private.demo_accounts (user_id) select public.zz_u(n) from generate_series(1, 5) n where n <> 4;
update private.application_settings set value = 'true' where key = 'demo_mode';

-- privileges
select public.zz_assert(has_function_privilege('authenticated', 'public.submit_learning_quiz(text,smallint[])', 'execute')
  and has_function_privilege('authenticated', 'public.my_learning_progress()', 'execute')
  and has_function_privilege('authenticated', 'public.claim_learning_challenge(text)', 'execute'), 'client functions granted');
select public.zz_assert(not has_function_privilege('anon', 'public.submit_learning_quiz(text,smallint[])', 'execute')
  and not has_function_privilege('anon', 'public.my_learning_progress()', 'execute')
  and not has_function_privilege('anon', 'public.claim_learning_challenge(text)', 'execute'), 'anon has no access');
select public.zz_assert(not has_function_privilege('authenticated', 'private.require_sd()', 'execute')
  and not has_function_privilege('authenticated', 'private.challenge_met(uuid,text)', 'execute')
  and not has_function_privilege('authenticated', 'private.learning_total_xp(uuid)', 'execute'), 'helpers closed');
select public.zz_assert(not exists (
  select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'private' and c.relkind = 'r' and not c.relrowsecurity
    and c.relname like 'learning\_%'), 'RLS on learning tables');
select public.zz_assert((select count(*) from private.learning_quizzes) = 32, 'thirty-two quizzes seeded (migrations 26 and 36)');
select public.zz_assert(has_function_privilege('authenticated', 'public.my_learning_plan()', 'execute')
  and not has_function_privilege('anon', 'public.my_learning_plan()', 'execute')
  and not has_function_privilege('authenticated', 'private.sd_grade(uuid)', 'execute'), 'plan granted, grade helper closed');

-- anon
select set_config('request.jwt.claim.sub', '', true), set_config('request.jwt.claims', '', true);
set local role anon;
select public.zz_expect($q$select * from public.my_learning_progress()$q$, '42501', 'permission denied for function my_learning_progress');
reset role;

set local role authenticated;
-- not demo-flagged, not SD, not a student
select public.zz_as(4);
select public.zz_expect($q$select * from public.my_learning_progress()$q$, '42501', 'Demo mode required');
select public.zz_as(2);
select public.zz_expect($q$select * from public.my_learning_progress()$q$, '42501', 'Not authorized');
select public.zz_expect($q$select * from public.submit_learning_quiz('pertemanan', array[0,1,2]::smallint[])$q$, '42501', 'Not authorized');
select public.zz_expect($q$select public.claim_learning_challenge('mulai-hebat')$q$, '42501', 'Not authorized');
select public.zz_as(3);
select public.zz_expect($q$select * from public.my_learning_progress()$q$, '42501', 'Not authorized');

-- direct table access
select public.zz_as(1);
select public.zz_expect($q$select * from private.learning_completions$q$, '42501', 'permission denied for table learning_completions');
select public.zz_expect($q$insert into private.learning_xp_events (user_id, quiz_id, xp) values (public.zz_u(1), 'matematika', 1000)$q$, '42501', 'permission denied for table learning_xp_events');
select public.zz_expect($q$select * from private.learning_challenge_claims$q$, '42501', 'permission denied for table learning_challenge_claims');
select public.zz_expect($q$select * from private.learning_levels$q$, '42501', 'permission denied for table learning_levels');

-- invalid input
select public.zz_expect($q$select * from public.submit_learning_quiz('tidak-ada', array[0,1,2]::smallint[])$q$, '22023', 'Invalid quiz or answers');
select public.zz_expect($q$select * from public.submit_learning_quiz('berani-bersuara', array[1,0,null]::smallint[])$q$, '22023', 'Invalid quiz or answers');
select public.zz_expect($q$select * from public.submit_learning_quiz('berani-bersuara', array[1,0]::smallint[])$q$, '22023', 'Invalid quiz or answers');
select public.zz_expect($q$select * from public.submit_learning_quiz('berani-bersuara', array[1,0,3]::smallint[])$q$, '22023', 'Invalid quiz or answers');
select public.zz_expect($q$select * from public.submit_learning_quiz('berani-bersuara', null)$q$, '22023', 'Invalid quiz or answers');
select public.zz_expect($q$select public.claim_learning_challenge('tidak-ada')$q$, '22023', 'Invalid challenge');

-- starting point
select public.zz_assert((select total_xp = 0 and level = 1 and level_min_xp = 0 and next_level_xp = 15
  and completed_quizzes = '{}' and claimed_challenges = '{}' and claimable_challenges = '{}' from public.my_learning_progress()), 'fresh progress');
select public.zz_assert((select string_agg(k, ',' order by k) from jsonb_object_keys(to_jsonb((select p from public.my_learning_progress() p))) k)
  = 'claimable_challenges,claimed_challenges,completed_quizzes,level,level_min_xp,next_level_xp,total_xp', 'progress shape');

-- grading
select public.zz_assert((select score = 2 and not completed and xp_awarded = 0 from public.submit_learning_quiz('berani-bersuara', array[1,0,0]::smallint[])), 'wrong answer gives no XP');
select public.zz_assert((select total_xp = 0 from public.my_learning_progress()), 'still zero');
select public.zz_assert((select score = 3 and completed and xp_awarded = 10 from public.submit_learning_quiz('berani-bersuara', array[1,0,2]::smallint[])), 'first completion awards XP');
select public.zz_assert((select score = 3 and completed and xp_awarded = 0 from public.submit_learning_quiz('berani-bersuara', array[1,0,2]::smallint[])), 'retry awards nothing');
select public.zz_assert((select total_xp = 10 and level = 1 and completed_quizzes = array['berani-bersuara'] from public.my_learning_progress()), '10 XP after one quiz');

-- challenges
select public.zz_expect($q$select public.claim_learning_challenge('mulai-hebat')$q$, '22023', 'Challenge not complete');
select public.zz_expect($q$select public.claim_learning_challenge('semua-latihan')$q$, '22023', 'Challenge not complete');
select public.zz_assert((select xp_awarded = 10 from public.submit_learning_quiz('bahasa-indonesia', array[0,1,2]::smallint[])), 'second quiz');
select public.zz_assert((select total_xp = 20 and level = 2 and level_min_xp = 15 and next_level_xp = 30
  and claimable_challenges = array['mulai-hebat'] from public.my_learning_progress()), 'level 2 and one challenge claimable');
select public.zz_expect($q$select public.claim_learning_challenge('teman-aman')$q$, '22023', 'Invalid challenge');
select public.zz_expect($q$select public.claim_learning_challenge('aman-k5')$q$, '22023', 'Challenge not complete');
select public.zz_assert(public.claim_learning_challenge('mulai-hebat') = 10, 'claim awards challenge XP');
select public.zz_expect($q$select public.claim_learning_challenge('mulai-hebat')$q$, '23505', 'Challenge already claimed');
select public.zz_assert((select total_xp = 30 and level = 3 and claimed_challenges = array['mulai-hebat'] and claimable_challenges = '{}' from public.my_learning_progress()), 'no double XP');
select public.zz_assert((select xp_awarded = 10 from public.submit_learning_quiz('jejak-digital', array[1,0,2,1]::smallint[])), 'third quiz');
select public.zz_assert((select claimable_challenges = array['aman-k5'] from public.my_learning_progress()), 'aman-k5 claimable');
select public.zz_assert(public.claim_learning_challenge('aman-k5') = 15, 'aman-k5 XP');
select public.zz_assert((select total_xp = 55 and level = 4 and next_level_xp = 70 from public.my_learning_progress()), 'level 4');
select public.zz_expect($q$select public.claim_learning_challenge('semua-latihan')$q$, '22023', 'Challenge not complete');
select public.zz_assert((select xp_awarded = 10 from public.submit_learning_quiz('matematika', array[1,0,1]::smallint[])), 'fourth quiz');
select public.zz_expect($q$select public.claim_learning_challenge('semua-latihan')$q$, '22023', 'Challenge not complete');
select public.zz_assert((select xp_awarded = 10 from public.submit_learning_quiz('ipa', array[0,0,1,1,2]::smallint[])), 'fifth quiz');
select public.zz_assert(public.claim_learning_challenge('semua-latihan') = 25, 'all-quizzes XP');
select public.zz_assert((select total_xp = 100 and level = 6 and next_level_xp is null and claimable_challenges = '{}' and cardinality(completed_quizzes) = 5 from public.my_learning_progress()), 'maximum');

-- isolation: another SD student is unaffected, and cannot see or claim these
select public.zz_as(5);
select public.zz_assert((select total_xp = 0 and level = 1 and completed_quizzes = '{}' from public.my_learning_progress()), 'other student has no progress');
select public.zz_expect($q$select public.claim_learning_challenge('mulai-hebat')$q$, '22023', 'Challenge not complete');

-- one grade each (migration 36): kelas 1 sees and submits only kelas 1 quizzes and challenges
select public.zz_assert(public.my_learning_plan() = jsonb_build_object('grade', 1,
  'quizzes', jsonb_build_array('berhitung', 'membaca', 'panca-indra', 'perasaanku', 'tubuhku'),
  'challenges', jsonb_build_array('aman-awal', 'jelajah-awal', 'mulai-hebat')), 'kelas 1 plan');
select public.zz_expect($q$select * from public.submit_learning_quiz('pertemanan', array[0,1,2]::smallint[])$q$, '42501', 'Quiz not for this grade');
select public.zz_expect($q$select * from public.submit_learning_quiz('matematika', array[1,0,1]::smallint[])$q$, '42501', 'Quiz not for this grade');
select public.zz_expect($q$select public.claim_learning_challenge('teman-aman')$q$, '22023', 'Invalid challenge');
select public.zz_assert((select xp_awarded = 10 from public.submit_learning_quiz('tubuhku', array[1,0,2]::smallint[])), 'kelas 1 quiz');
select public.zz_expect($q$select * from public.submit_learning_quiz('berbagi', array[0,1,2]::smallint[])$q$, '42501', 'Quiz not for this grade');
select public.zz_expect($q$select public.claim_learning_challenge('aman-k2')$q$, '22023', 'Invalid challenge');
select public.zz_assert((select xp_awarded = 10 from public.submit_learning_quiz('perasaanku', array[0,1,0]::smallint[])), 'kelas 1 second quiz');
select public.zz_assert((select claimable_challenges = array['aman-awal', 'mulai-hebat'] from public.my_learning_progress()), 'kelas 1 challenges claimable');
select public.zz_assert(public.claim_learning_challenge('aman-awal') = 15, 'aman-awal XP');

-- kelas 5 cannot submit kelas 1 or kelas 4 quizzes; its plan lists its own five
select public.zz_as(1);
select public.zz_expect($q$select * from public.submit_learning_quiz('berhitung', array[0,1,2]::smallint[])$q$, '42501', 'Quiz not for this grade');
select public.zz_expect($q$select * from public.submit_learning_quiz('pertemanan', array[0,1,2]::smallint[])$q$, '42501', 'Quiz not for this grade');
select public.zz_assert(public.my_learning_plan() = jsonb_build_object('grade', 5,
  'quizzes', jsonb_build_array('bahasa-indonesia', 'berani-bersuara', 'ipa', 'jejak-digital', 'matematika'),
  'challenges', jsonb_build_array('aman-k5', 'mulai-hebat', 'semua-latihan')), 'kelas 5 plan');
reset role;

select public.zz_assert((select count(*) from private.learning_xp_events where user_id = public.zz_u(1)) = 5 and (select count(*) from private.learning_challenge_claims where user_id = public.zz_u(1)) = 3
  and (select sum(xp) from private.learning_xp_events where user_id = public.zz_u(1)) = 50 and (select sum(xp) from private.learning_challenge_claims where user_id = public.zz_u(1)) = 50, 'ledger totals');
select public.zz_assert(not exists (select 1 from private.learning_completions where user_id in (public.zz_u(2), public.zz_u(3), public.zz_u(4))), 'other fixtures have no completions');
select public.zz_assert((select count(*) from private.learning_completions where user_id = public.zz_u(5)) = 2, 'kelas 1 completions only from its grade');
select public.zz_assert((select count(*) from private.audit_log where actor_id = public.zz_u(1) and action in ('learning_quiz_xp', 'learning_challenge_xp')) = 8, 'XP events audited');
select public.zz_assert(not exists (select 1 from private.audit_log where action like 'learning%' and detail::text ~* 'answer|jawab'), 'answers never logged');

rollback;
