-- Class rank (migration 22; ordered by duel points since migration 42). Run as postgres after all migrations. Fictional fixtures; rolled back.
begin;

create function public.zz_u(n integer) returns uuid language sql immutable as
$$ select ('75000000-0000-0000-0000-' || lpad(n::text, 12, '0'))::uuid $$;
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

-- Grades unused by demo accounts. 1,5,6 SD kelas 4 Bandung; 2 SD kelas 4 Surabaya; 3 SD kelas 3 Bandung; 4 SMP kelas 7 Bandung.
insert into auth.users (id) select public.zz_u(n) from generate_series(1, 6) n;
insert into private.institutions (id, region_code) values
  ('75000000-0000-0000-0001-000000000001', '3273'), ('75000000-0000-0000-0001-000000000002', '3578');
insert into private.memberships (user_id, role) select public.zz_u(n), 'student' from generate_series(1, 6) n;
insert into private.student_profiles (user_id, birth_date, grade) values
  (public.zz_u(1), current_date - 3400, 4), (public.zz_u(2), current_date - 3400, 4), (public.zz_u(3), current_date - 3000, 3),
  (public.zz_u(4), current_date - 4700, 7), (public.zz_u(5), current_date - 3400, 4), (public.zz_u(6), current_date - 3400, 4);
insert into private.institution_affiliations (user_id, institution_id)
  select public.zz_u(n), '75000000-0000-0000-0001-000000000001'::uuid from unnest(array[1, 3, 4, 5, 6]) n
  union all select public.zz_u(2), '75000000-0000-0000-0001-000000000002'::uuid;
insert into private.demo_accounts (user_id) select public.zz_u(n) from generate_series(1, 6) n;
update private.application_settings set value = 'true' where key = 'demo_mode';
-- Clean board for exact counts (demo seed players exist); rolled back.
delete from private.duel_ratings;

-- XP: user 1 = 3 quizzes, user 2 = 2, user 3 = 3, user 6 = 1, user 5 = none.
create temporary table zz_q as select id, row_number() over (order by id) as k from private.learning_quizzes;
insert into private.learning_completions (user_id, quiz_id)
  select public.zz_u(u), q.id from (values (1, 3), (2, 2), (3, 3), (6, 1)) x(u, cnt) join zz_q q on q.k <= x.cnt;
insert into private.learning_xp_events (user_id, quiz_id, xp)
  select c.user_id, c.quiz_id, 10 from private.learning_completions c where c.user_id::text like '75000000-%';
create temporary table zz_xp as select count(*) as n from private.learning_xp_events;
-- Duel points (migration 42): same order as the XP above; XP no longer decides the board.
insert into private.duel_ratings (user_id, level, points, wins) values
  (public.zz_u(1), 'sd', 90, 3), (public.zz_u(2), 'sd', 60, 2), (public.zz_u(3), 'sd', 90, 3), (public.zz_u(6), 'sd', 30, 1);


select public.zz_as(1);
select public.zz_assert((public.learning_rank('kota') ->> 'region') = 'Kota Bandung', 'city board names the city');
select public.zz_assert(jsonb_array_length(public.learning_rank('kota') -> 'rows') = 2, 'city: only same grade, same city, played duels');
select public.zz_assert((public.learning_rank('kota') -> 'rows' -> 0 ->> 'me')::boolean
  and (public.learning_rank('kota') -> 'me' ->> 'rank')::int = 1, 'most points first');
select public.zz_assert(jsonb_array_length(public.learning_rank('nasional') -> 'rows') = 3, 'national includes other city');
select public.zz_assert(jsonb_array_length(public.learning_rank('provinsi') -> 'rows') = 2, 'province excludes Jawa Timur');
select public.zz_assert(not (public.learning_rank('nasional')::text ~ '75000000|SD Fiktif'), 'no ids or schools leak');
select public.zz_assert((select bool_and(r ? 'pseudonym' and r ? 'avatar' and r ? 'points' and r ? 'tier' and not r ? 'xp' and not r ? 'user_id')
  from jsonb_array_elements(public.learning_rank('nasional') -> 'rows') r), 'row shape');
select public.zz_assert((public.learning_rank('kota') ->> 'my_name') = (public.learning_rank('kota') -> 'rows' -> 0 ->> 'pseudonym'), 'stable pseudonym');

-- SD kelas 6 and SMP see only their own grade.
select public.zz_as(3);
select public.zz_assert(jsonb_array_length(public.learning_rank('nasional') -> 'rows') = 1, 'grade 3 alone');
select public.zz_as(4);
select public.zz_assert((public.learning_rank('nasional') ->> 'level') = 'smp'
  and (public.learning_rank('nasional') ->> 'grade')::int = 7
  and position((select n.pseudonym from private.rank_identity(public.zz_u(1)) n) in (public.learning_rank('nasional') -> 'rows')::text) = 0, 'SMP never sees SD');

-- No duels played: listed nowhere, me is null.
select public.zz_as(5);
select public.zz_assert(public.learning_rank('kota') -> 'me' = 'null'::jsonb, 'no duels, no rank');

-- Hide and show again.
select public.zz_as(6);
select public.zz_assert((public.learning_rank('kota') -> 'me' ->> 'rank')::int = 2, 'user 6 second in city');
select public.set_rank_visibility(false);
select public.zz_assert((public.learning_rank('kota') ->> 'hidden')::boolean and public.learning_rank('kota') -> 'me' = 'null'::jsonb, 'hidden');
select public.zz_as(1);
select public.zz_assert(jsonb_array_length(public.learning_rank('kota') -> 'rows') = 1, 'hidden user not shown to others');
select public.zz_as(6);
select public.set_rank_visibility(true);
select public.zz_assert((public.learning_rank('kota') -> 'me' ->> 'rank')::int = 2, 'visible again');

-- Bad input, anonymous callers, no XP change.
do $$ begin
  perform public.learning_rank('dunia');
  raise exception 'ASSERT FAILED: bad scope accepted';
exception when sqlstate '22023' then null; end $$;
select public.zz_assert((select count(*) from private.learning_xp_events) = (select n from zz_xp), 'XP untouched');
select public.zz_assert(not has_function_privilege('anon', 'public.learning_rank(text)', 'execute')
  and not has_function_privilege('authenticated', 'private.rank_identity(uuid)', 'execute'), 'privileges');
select public.zz_assert(not has_table_privilege('authenticated', 'private.rank_hidden', 'select'), 'table closed');

-- Own names (migrations 24-25): free text with server-side checks, shown on the board.
select public.zz_as(1);
select public.zz_assert(not (public.my_rank_name() ->> 'chosen')::boolean, 'automatic name first');
select public.zz_assert(public.set_rank_name('koala', '  Bintang   Kecil ') = 'Bintang Kecil', 'own name, spaces tidied');
select public.zz_assert((public.my_rank_name() ->> 'chosen')::boolean and (public.my_rank_name() ->> 'avatar') = 'koala', 'my name reflects choice');
select public.zz_assert((public.learning_rank('kota') -> 'rows' -> 0 ->> 'pseudonym') = 'Bintang Kecil'
  and (public.learning_rank('kota') -> 'rows' -> 0 ->> 'avatar') = 'koala', 'board uses own name');
select public.zz_assert(public.set_rank_name('rubah', 'Caroline 7') = 'Caroline 7', 'short blocked words only match whole words');
create function public.zz_name_err(p_animal text, p_name text) returns text language plpgsql as $$
begin
  perform public.set_rank_name(p_animal, p_name);
  return 'ok';
exception when others then return sqlerrm;
end $$;
select public.zz_assert(public.zz_name_err('koala', 'ab') = 'Invalid name', 'too short');
select public.zz_assert(public.zz_name_err('koala', 'Namaku Panjang Sekali') = 'Invalid name', 'too long');
select public.zz_assert(public.zz_name_err('koala', 'aku@sekolah') = 'Invalid name', 'symbols refused');
select public.zz_assert(public.zz_name_err('koala', 'Wa 0812345') = 'Invalid name', 'phone-like digits refused');
select public.zz_assert(public.zz_name_err('koala', 'Si Goblok') = 'Name not allowed', 'rude word refused');
select public.zz_assert(public.zz_name_err('koala', 'g0bl0k') = 'Name not allowed', 'digit tricks refused');
select public.zz_assert(public.zz_name_err('koala', 'Admin Kelas') = 'Name not allowed', 'staff-like names refused');
select public.zz_assert(public.zz_name_err('koala', 'Ig aku') = 'Name not allowed', 'contact words refused');
select public.zz_assert(public.zz_name_err('naga', 'Bintang') = 'Invalid name', 'unknown animal refused');
select public.zz_as(6);
select public.zz_assert(public.zz_name_err('panda', 'caroline7') = 'Name taken', 'names are unique ignoring case and spaces');
select public.zz_assert(public.set_rank_name('panda', 'Bulan Ceria') = 'Bulan Ceria', 'another student can pick a free name');
select public.zz_assert(not has_function_privilege('anon', 'public.set_rank_name(text,text)', 'execute')
  and not has_table_privilege('authenticated', 'private.rank_names', 'select')
  and not has_function_privilege('authenticated', 'private.rank_name_problem(text)', 'execute'), 'name privileges');

rollback;
