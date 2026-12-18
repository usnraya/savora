-- Daily duels and duel-point rank (migration 42). Run as postgres after all migrations.
-- Fictional fixtures; everything (including clearing open duels for a clean queue) is rolled back.
begin;

create function public.zz_u(n integer) returns uuid language sql immutable as
$$ select ('74200000-0000-0000-0000-' || lpad(n::text, 12, '0'))::uuid $$;
create function public.zz_as(n integer) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', public.zz_u(n)::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', public.zz_u(n), 'role', 'authenticated', 'aal', 'aal1')::text, true);
end $$;
create function public.zz_assert(p_ok boolean, p_msg text) returns void language plpgsql as $$
begin
  if p_ok is not true then raise exception 'ASSERT FAILED: %', p_msg; end if;
end $$;
-- Answers for a duel: the first p_right questions correct, the rest wrong.
create function public.zz_answers(p_duel uuid, p_right integer) returns smallint[] language sql as $$
  select array_agg(case when s.i <= p_right then d.keys[s.i] else ((d.keys[s.i] + 1) % 3)::smallint end order by s.i)
  from private.duels d cross join lateral generate_subscripts(d.keys, 1) s(i) where d.id = p_duel
$$;
create function public.zz_err(p_sql text) returns text language plpgsql as $$
begin
  execute p_sql;
  return 'ok';
exception when others then return sqlstate || ' ' || sqlerrm;
end $$;
create function public.zz_points(n integer, p_level text) returns integer language sql as $$
  select r.points from private.duel_ratings r where r.user_id = public.zz_u(n) and r.level = p_level
$$;
grant execute on function public.zz_u(integer), public.zz_as(integer), public.zz_assert(boolean, text),
  public.zz_answers(uuid, integer), public.zz_err(text), public.zz_points(integer, text) to authenticated;

-- 1, 2, 5, 6: SD kelas 4 Bandung; 3: SD kelas 4 Surabaya; 4: SMP kelas 7 Bandung.
insert into auth.users (id) select public.zz_u(n) from generate_series(1, 6) n;
insert into private.institutions (id, region_code) values
  ('74200000-0000-0000-0001-000000000001', '3273'), ('74200000-0000-0000-0001-000000000002', '3578');
insert into private.memberships (user_id, role) select public.zz_u(n), 'student' from generate_series(1, 6) n;
insert into private.student_profiles (user_id, birth_date, grade) values
  (public.zz_u(1), current_date - 3400, 4), (public.zz_u(2), current_date - 3400, 4), (public.zz_u(3), current_date - 3400, 4),
  (public.zz_u(4), current_date - 4700, 7), (public.zz_u(5), current_date - 3400, 4), (public.zz_u(6), current_date - 3400, 4);
insert into private.institution_affiliations (user_id, institution_id)
  select public.zz_u(n), '74200000-0000-0000-0001-000000000001'::uuid from unnest(array[1, 2, 4, 5, 6]) n
  union all select public.zz_u(3), '74200000-0000-0000-0001-000000000002'::uuid;
insert into private.demo_accounts (user_id) select public.zz_u(n) from generate_series(1, 6) n;
update private.application_settings set value = 'true' where key = 'demo_mode';
delete from private.duels;
delete from private.duel_ratings;

create temporary table zz_d (k text primary key, id uuid);
grant all on zz_d to authenticated;

-- 1 opens a duel: 5 questions, no answer keys, same duel on a second tap.
select public.zz_as(1);
insert into zz_d select 'a', public.duel_start();
select public.zz_assert(public.duel_start() = (select id from zz_d where k = 'a'), 'second tap returns the same duel');
select public.zz_assert(jsonb_array_length(public.duel_state() -> 'current' -> 'questions') = 5, 'five questions');
select public.zz_assert((select bool_and(q ? 'quiz' and q ? 'i' and (q ->> 'i')::int >= 0)
  from jsonb_array_elements(public.duel_state() -> 'current' -> 'questions') q), 'question shape');
select public.zz_assert((select bool_and(q.grade_min <= 4 and q.grade_max >= 4) from jsonb_array_elements(public.duel_state() -> 'current' -> 'questions') x
  join private.learning_quizzes q on q.id = x ->> 'quiz'), 'SD questions come from the own grade');
select public.zz_assert(not (public.duel_state()::text ~ 'keys|answers'), 'no answer keys sent');
select public.zz_assert((public.duel_state() ->> 'points')::int = 0 and (public.duel_state() ->> 'tier') = 'Perunggu'
  and (public.duel_state() ->> 'gain')::int = 30 and (public.duel_state() ->> 'loss')::int = 5, 'start in Perunggu');

-- SMP never joins an SD duel; 2 (same level and grade) joins 1's duel.
select public.zz_as(4);
select public.zz_assert(public.duel_start() <> (select id from zz_d where k = 'a'), 'SMP opens its own duel');
select public.zz_as(2);
select public.zz_assert(public.duel_start() = (select id from zz_d where k = 'a'), 'same grade joins the open duel');
select public.zz_assert((select status from private.duels where id = (select id from zz_d where k = 'a')) = 'active', 'duel active');

-- Bad answers and outsiders.
select public.zz_assert(public.zz_err(format('select public.duel_submit(%L, %L)', (select id from zz_d where k = 'a'), '{0,1}')) like '22023%', 'wrong length refused');
select public.zz_assert(public.zz_err(format('select public.duel_submit(%L, %L)', (select id from zz_d where k = 'a'), '{3,0,0,0,0}')) like '22023%', 'SD has three options');
select public.zz_as(3);
select public.zz_assert(public.zz_err(format('select public.duel_submit(%L, %L)', (select id from zz_d where k = 'a'), '{0,0,0,0,0}')) like '42501%', 'outsider refused');

-- 1 answers all 5 right and waits; 2 answers 2 right and loses. Loss is capped by own points (0).
select public.zz_as(1);
select public.zz_assert(public.duel_submit((select id from zz_d where k = 'a'), public.zz_answers((select id from zz_d where k = 'a'), 5)) = 'menunggu', 'waits for opponent');
select public.zz_assert((public.duel_state() -> 'history' -> 0 ->> 'result') = 'menunggu'
  and public.duel_state() -> 'history' -> 0 -> 'opp_score' = 'null'::jsonb, 'opponent score hidden while waiting');
select public.zz_assert(public.zz_err(format('select public.duel_submit(%L, %L)', (select id from zz_d where k = 'a'), '{0,0,0,0,0}')) like 'P0001%Duel closed', 'one answer per player');
select public.zz_as(2);
select public.zz_assert(public.duel_submit((select id from zz_d where k = 'a'), public.zz_answers((select id from zz_d where k = 'a'), 2)) = 'kalah', 'lower score loses');
select public.zz_assert(public.zz_points(1, 'sd') = 30 and public.zz_points(2, 'sd') = 0, 'Perunggu: +30 for the winner, loser stays at 0');
select public.zz_assert((select wins from private.duel_ratings where user_id = public.zz_u(1)) = 1
  and (select losses from private.duel_ratings where user_id = public.zz_u(2)) = 1, 'win and loss counted');
select public.zz_assert((public.duel_state() -> 'history' -> 0 ->> 'my_score')::int = 2
  and (public.duel_state() -> 'history' -> 0 ->> 'opp_score')::int = 5
  and (public.duel_state() -> 'history' -> 0 ->> 'delta')::int = 0
  and (public.duel_state() -> 'history' -> 0 -> 'opponent' ->> 'pseudonym') is not null, 'loser sees result');
select private.duel_settle((select id from zz_d where k = 'a'));
select public.zz_assert(public.zz_points(1, 'sd') = 30, 'settling twice changes nothing');

-- Higher tiers: smaller gain, bigger loss. 1 is Berlian (1400), 2 is Emas (500); 2 wins.
update private.duel_ratings set points = 1400 where user_id = public.zz_u(1);
update private.duel_ratings set points = 500 where user_id = public.zz_u(2);
select public.zz_as(2);
insert into zz_d select 'b', public.duel_start();
select public.zz_as(1);
select public.zz_assert(public.duel_start() = (select id from zz_d where k = 'b'), '1 joins 2');
select public.zz_assert(public.duel_submit((select id from zz_d where k = 'b'), public.zz_answers((select id from zz_d where k = 'b'), 1)) = 'menunggu', 'joined player may answer first');
select public.zz_as(2);
select public.zz_assert(public.duel_submit((select id from zz_d where k = 'b'), public.zz_answers((select id from zz_d where k = 'b'), 4)) = 'menang', 'higher score wins');
select public.zz_assert(public.zz_points(2, 'sd') = 520 and public.zz_points(1, 'sd') = 1375, 'Emas +20, Berlian -25');

-- Partial loss floor: 3 points left, Perunggu loss 5, ends at 0, never negative.
update private.duel_ratings set points = 3 where user_id = public.zz_u(1);
update private.duel_ratings set points = 900 where user_id = public.zz_u(2);
select public.zz_as(1);
insert into zz_d select 'c', public.duel_start();
select public.duel_submit((select id from zz_d where k = 'c'), public.zz_answers((select id from zz_d where k = 'c'), 0));
select public.zz_as(2);
select public.duel_start();
select public.zz_assert(public.duel_submit((select id from zz_d where k = 'c'), public.zz_answers((select id from zz_d where k = 'c'), 3)) = 'menang', 'Platinum wins');
select public.zz_assert(public.zz_points(1, 'sd') = 0 and public.zz_points(2, 'sd') = 915, 'floor at 0; Platinum +15');

-- Draw: no points move.
select public.zz_as(5);
insert into zz_d select 'd', public.duel_start();
select public.duel_submit((select id from zz_d where k = 'd'), public.zz_answers((select id from zz_d where k = 'd'), 3));
select public.zz_as(6);
select public.duel_start();
select public.zz_assert(public.duel_submit((select id from zz_d where k = 'd'), public.zz_answers((select id from zz_d where k = 'd'), 3)) = 'seri', 'equal score draws');
select public.zz_assert(public.zz_points(5, 'sd') = 0 and public.zz_points(6, 'sd') = 0
  and (select draws from private.duel_ratings where user_id = public.zz_u(6)) = 1, 'draw: no points, draw counted');

-- Board: ordered by points, same grade, all scopes; SMP and unplayed students absent.
select public.zz_as(1);
select public.zz_assert((public.learning_rank('kota') -> 'rows' -> 0 ->> 'points')::int = 915
  and (public.learning_rank('kota') -> 'rows' -> 0 ->> 'tier') = 'Platinum', 'most points first with tier');
select public.zz_assert(jsonb_array_length(public.learning_rank('kota') -> 'rows') = 4, 'played SD kelas 4 Bandung only');
select public.zz_assert((public.learning_rank('kota') -> 'me' ->> 'points')::int = 0, 'own row even at 0 points');
select public.zz_assert(jsonb_array_length(public.learning_rank('nasional') -> 'rows') = 4, '3 never played, not listed');
select public.zz_assert(not (public.learning_rank('nasional')::text ~ '74200000'), 'no ids leak');

-- Expiry: unanswered open duel after 24h expires; joined duel where one side never answered is forfeited.
select public.zz_as(3);
insert into zz_d select 'e', public.duel_start();
update private.duels set created_at = now() - interval '25 hours' where id = (select id from zz_d where k = 'e');
select public.duel_state();
select public.zz_assert((select status from private.duels where id = (select id from zz_d where k = 'e')) = 'expired', 'unanswered open duel expires');
select public.zz_assert((public.duel_state() -> 'history' -> 0 ->> 'result') = 'batal' and public.duel_state() -> 'current' = 'null'::jsonb, 'shown as cancelled');
insert into zz_d select 'f', public.duel_start();
select public.duel_submit((select id from zz_d where k = 'f'), public.zz_answers((select id from zz_d where k = 'f'), 2));
select public.zz_as(5);
select public.zz_assert(public.duel_start() = (select id from zz_d where k = 'f'), '5 joins 3');
update private.duels set joined_at = now() - interval '25 hours' where id = (select id from zz_d where k = 'f');
select public.duel_state();
select public.zz_assert((select status from private.duels where id = (select id from zz_d where k = 'f')) = 'done'
  and public.zz_points(3, 'sd') = 30 and (select score from private.duel_players where duel_id = (select id from zz_d where k = 'f') and user_id = public.zz_u(5)) = 0,
  'no answer within 24h forfeits');

-- An answered open duel waits for a challenger past 24 hours.
select public.zz_as(6);
insert into zz_d select 'g', public.duel_start();
select public.duel_submit((select id from zz_d where k = 'g'), public.zz_answers((select id from zz_d where k = 'g'), 1));
update private.duels set created_at = now() - interval '3 days' where id = (select id from zz_d where k = 'g');
select public.duel_state();
select public.zz_assert((select status from private.duels where id = (select id from zz_d where k = 'g')) = 'waiting', 'answered open duel stays open');

-- Daily limit: 10 duels a day.
select public.zz_as(2);
select public.zz_assert((public.duel_state() ->> 'today')::int = 3, 'today counts duels joined today');
insert into private.duels (id, level, grade, questions, keys, status)
  select ('74200000-0000-0000-0002-' || lpad(n::text, 12, '0'))::uuid, 'sd', 4, '[]', '{0}', 'done' from generate_series(1, 7) n;
insert into private.duel_players (duel_id, user_id, slot, score, submitted_at)
  select ('74200000-0000-0000-0002-' || lpad(n::text, 12, '0'))::uuid, public.zz_u(2), 1, 0, now() from generate_series(1, 7) n;
select public.zz_assert(public.zz_err('select public.duel_start()') like 'P0001%Daily duel limit', 'eleventh duel refused');

-- Privileges.
select public.zz_assert(not has_function_privilege('anon', 'public.duel_start()', 'execute')
  and not has_function_privilege('anon', 'public.duel_submit(uuid,smallint[])', 'execute')
  and not has_function_privilege('anon', 'public.duel_state()', 'execute'), 'anon blocked');
select public.zz_assert(not has_function_privilege('authenticated', 'private.duel_settle(uuid)', 'execute')
  and not has_function_privilege('authenticated', 'private.duel_pick(text,smallint)', 'execute'), 'helpers private');
select public.zz_assert(not has_table_privilege('authenticated', 'private.duels', 'select')
  and not has_table_privilege('authenticated', 'private.duel_ratings', 'update'), 'tables closed');

rollback;
