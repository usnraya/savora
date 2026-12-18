-- SMA XP, level and class rank (migration 38). Run as postgres after all migrations.
-- Fictional fixtures in Kota Jayapura (no demo account lives there); everything is rolled back.
begin;

create function public.zz_u(n integer) returns uuid language sql immutable as
$$ select ('76000000-0000-0000-0000-' || lpad(n::text, 12, '0'))::uuid $$;
create function public.zz_as(n integer) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', public.zz_u(n)::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', public.zz_u(n), 'role', 'authenticated', 'aal', 'aal1')::text, true);
end $$;
create function public.zz_assert(p_ok boolean, p_msg text) returns void language plpgsql as $$
begin
  if p_ok is not true then raise exception 'ASSERT FAILED: %', p_msg; end if;
end $$;
grant execute on function public.zz_u(integer), public.zz_as(integer), public.zz_assert(boolean, text) to authenticated;

-- 1, 2, 3: SMA kelas 11; 4: SMA kelas 12; 5: SMP kelas 8. All in Kota Jayapura.
insert into auth.users (id) select public.zz_u(n) from generate_series(1, 5) n;
insert into private.institutions (id, region_code) values ('76000000-0000-0000-0001-000000000001', '9171');
insert into private.memberships (user_id, role) select public.zz_u(n), 'student' from generate_series(1, 5) n;
insert into private.student_profiles (user_id, birth_date, grade) values
  (public.zz_u(1), current_date - 5800, 11), (public.zz_u(2), current_date - 5800, 11), (public.zz_u(3), current_date - 5800, 11),
  (public.zz_u(4), current_date - 6200, 12), (public.zz_u(5), current_date - 5000, 8);
insert into private.institution_affiliations (user_id, institution_id)
  select public.zz_u(n), '76000000-0000-0000-0001-000000000001'::uuid from generate_series(1, 5) n;
insert into private.demo_accounts (user_id) select public.zz_u(n) from generate_series(1, 5) n;
update private.application_settings set value = 'true' where key = 'demo_mode';
-- Clean board for exact counts (demo seed players exist); rolled back.
delete from private.duel_ratings;

-- Completions: user 1 = 3 lessons (30 XP), user 2 = 1 (10 XP), user 3 = none, user 4 = 2.
create temporary table zz_q as select id, row_number() over (order by id) as k from private.sma_quizzes;
insert into private.sma_completions (user_id, quiz_id)
  select public.zz_u(u), q.id from (values (1, 3), (2, 1), (4, 2)) x(u, cnt) join zz_q q on q.k <= x.cnt;
-- Duel points (migration 42) decide the board: user 1 = 60, user 2 = 30, user 4 = 30, user 3 never played.
insert into private.duel_ratings (user_id, level, points, wins) values
  (public.zz_u(1), 'sma', 60, 2), (public.zz_u(2), 'sma', 30, 1), (public.zz_u(4), 'sma', 30, 1);

-- Level and XP.
select public.zz_as(1);
select public.zz_assert((select total_xp from public.my_sma_progress()) = 30, 'SMA XP is 10 per completed lesson');
select public.zz_assert((select level from public.my_sma_progress()) = 3, 'level from sma_levels');
select public.zz_assert((select level_min_xp from public.my_sma_progress()) = 20
  and (select next_level_xp from public.my_sma_progress()) = 40, 'level bounds');
select public.zz_assert(cardinality((select completed_quizzes from public.my_sma_progress())) = 3, 'completed lessons listed');
select public.zz_as(3);
select public.zz_assert((select total_xp from public.my_sma_progress()) = 0
  and (select level from public.my_sma_progress()) = 1, 'no completions: level 1');

-- Rank: same level and grade, most duel points first, students without duels not listed.
select public.zz_as(1);
select public.zz_assert((public.learning_rank('kota') ->> 'level') = 'sma'
  and (public.learning_rank('kota') ->> 'grade')::int = 11, 'SMA board for kelas 11');
select public.zz_assert(jsonb_array_length(public.learning_rank('kota') -> 'rows') = 2, 'kelas 11 with duels only');
select public.zz_assert((public.learning_rank('kota') -> 'me' ->> 'rank')::int = 1
  and (public.learning_rank('kota') -> 'me' ->> 'points')::int = 60
  and (public.learning_rank('kota') -> 'me' ->> 'tier') = 'Perunggu', 'most points first');
select public.zz_as(2);
select public.zz_assert((public.learning_rank('kota') -> 'me' ->> 'rank')::int = 2, 'second place');
select public.zz_as(3);
select public.zz_assert(public.learning_rank('kota') -> 'me' = 'null'::jsonb, 'no duels, no rank');
select public.zz_as(4);
select public.zz_assert(jsonb_array_length(public.learning_rank('kota') -> 'rows') = 1, 'kelas 12 sees only kelas 12');
select public.zz_assert(not (public.learning_rank('kota')::text ~ '76000000'), 'no ids leak');

-- Other levels are unaffected and SMP cannot read SMA progress.
select public.zz_as(5);
select public.zz_assert((public.learning_rank('kota') ->> 'level') = 'smp', 'SMP board stays SMP');
do $$ begin
  perform public.my_sma_progress();
  raise exception 'ASSERT FAILED: SMP student read SMA progress';
exception when sqlstate '42501' then null; end $$;

-- Anonymous callers cannot execute.
select public.zz_assert(not has_function_privilege('anon', 'public.my_sma_progress()', 'execute'), 'anon blocked');
select public.zz_assert(not has_function_privilege('authenticated', 'private.sma_total_xp(uuid)', 'execute'), 'helper private');

rollback;
