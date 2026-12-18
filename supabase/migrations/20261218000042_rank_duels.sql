-- Rank from daily duels ("cerdas cermat") for SD, SMP and SMA.
--
-- A student taps "Tantang pemain": they join the oldest open duel of their own level and grade,
-- or open a new one. Both players answer the same 5 questions from their level's question pool.
-- The server grades answers; clients never send scores. When both have answered the duel settles:
-- higher score wins, equal scores draw (no change). Gains shrink and losses grow with the tier:
--   Perunggu 0-199 +30/-5, Perak 200-499 +25/-10, Emas 500-899 +20/-15,
--   Platinum 900-1399 +15/-20, Berlian 1400+ +10/-25. Points never go below 0.
-- Points are kept per level, so moving from SMP to SMA starts a fresh ladder.
-- Limits: 10 duels a day (Asia/Jakarta), one unanswered duel at a time. A duel nobody answers
-- expires after 24 hours without points; a joined player who never answers within 24 hours forfeits.
-- learning_rank now orders the board by these points (same scopes, pseudonyms and hide option).

create table if not exists private.duels (
  id uuid primary key default gen_random_uuid(),
  level text not null check (level in ('sd', 'smp', 'sma')),
  grade smallint not null check (grade between 1 and 12),
  questions jsonb not null check (jsonb_typeof(questions) = 'array'),
  keys smallint[] not null check (cardinality(keys) between 1 and 10),
  status text not null default 'waiting' check (status in ('waiting', 'active', 'done', 'expired')),
  created_at timestamptz not null default now(),
  joined_at timestamptz,
  settled_at timestamptz
);
create index if not exists duels_waiting on private.duels (level, grade, created_at) where status = 'waiting';

create table if not exists private.duel_players (
  duel_id uuid not null references private.duels (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  slot smallint not null check (slot in (1, 2)),
  answers smallint[],
  score smallint check (score >= 0),
  submitted_at timestamptz,
  delta integer,
  joined_at timestamptz not null default now(),
  primary key (duel_id, user_id),
  unique (duel_id, slot)
);
create index if not exists duel_players_user on private.duel_players (user_id, joined_at desc);

create table if not exists private.duel_ratings (
  user_id uuid not null references auth.users (id) on delete cascade,
  level text not null check (level in ('sd', 'smp', 'sma')),
  points integer not null default 0 check (points >= 0),
  wins integer not null default 0 check (wins >= 0),
  losses integer not null default 0 check (losses >= 0),
  draws integer not null default 0 check (draws >= 0),
  primary key (user_id, level)
);

alter table private.duels enable row level security;
alter table private.duel_players enable row level security;
alter table private.duel_ratings enable row level security;
revoke all on private.duels, private.duel_players, private.duel_ratings from public, anon, authenticated;

-- Tier for a point total: name, points for a win, points lost on a loss.
create or replace function private.duel_tier(p_points integer)
returns table (name text, gain integer, loss integer)
language sql immutable set search_path = '' as $$
  select t.name, t.gain, t.loss from (values
    ('Berlian', 1400, 10, 25), ('Platinum', 900, 15, 20), ('Emas', 500, 20, 15),
    ('Perak', 200, 25, 10), ('Perunggu', 0, 30, 5)) t(name, min_points, gain, loss)
  where coalesce(p_points, 0) >= t.min_points order by t.min_points desc limit 1
$$;

-- Five random questions from the level's pool (SD: the student's own grade). Index i is 0-based.
create or replace function private.duel_pick(p_level text, p_grade smallint, out questions jsonb, out keys smallint[])
language plpgsql volatile security definer set search_path = '' as $$
begin
  with pool as (
    select q.id, s.i, q.answers[s.i] as k from private.learning_quizzes q
      cross join lateral generate_subscripts(q.answers, 1) s(i)
      where p_level = 'sd' and p_grade between q.grade_min and q.grade_max
    union all
    select q.id, s.i, q.answers[s.i] from private.smp_quizzes q
      cross join lateral generate_subscripts(q.answers, 1) s(i) where p_level = 'smp'
    union all
    select q.id, s.i, q.answers[s.i] from private.sma_quizzes q
      cross join lateral generate_subscripts(q.answers, 1) s(i) where p_level = 'sma'
  ), picked as (
    select p.*, row_number() over (order by random()) as n from pool p
  )
  select jsonb_agg(jsonb_build_object('quiz', p.id, 'i', p.i - 1) order by p.n), array_agg(p.k::smallint order by p.n)
  into questions, keys from picked p where p.n <= 5;
  if coalesce(cardinality(keys), 0) < 5 then
    raise exception 'Question pool too small' using errcode = '22023';
  end if;
end $$;

-- Applies points once both players answered. Safe to call twice: only an active, fully answered duel settles.
create or replace function private.duel_settle(p_duel uuid) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_duel private.duels;
  a private.duel_players;
  b private.duel_players;
  w private.duel_players;
  l private.duel_players;
  v_w integer;
  v_l integer;
  v_gain integer;
  v_loss integer;
begin
  select * into v_duel from private.duels where id = p_duel for update;
  if not found or v_duel.status <> 'active' then return; end if;
  select * into a from private.duel_players where duel_id = p_duel and slot = 1;
  select * into b from private.duel_players where duel_id = p_duel and slot = 2;
  if a.user_id is null or b.user_id is null or a.score is null or b.score is null then return; end if;

  insert into private.duel_ratings (user_id, level) values (a.user_id, v_duel.level), (b.user_id, v_duel.level)
  on conflict do nothing;
  perform 1 from private.duel_ratings r where r.level = v_duel.level and r.user_id in (a.user_id, b.user_id)
    order by r.user_id for update;

  if a.score = b.score then
    update private.duel_ratings set draws = draws + 1 where level = v_duel.level and user_id in (a.user_id, b.user_id);
    update private.duel_players set delta = 0 where duel_id = p_duel;
  else
    if a.score > b.score then w := a; l := b; else w := b; l := a; end if;
    select r.points into v_w from private.duel_ratings r where r.user_id = w.user_id and r.level = v_duel.level;
    select r.points into v_l from private.duel_ratings r where r.user_id = l.user_id and r.level = v_duel.level;
    select t.gain into v_gain from private.duel_tier(v_w) t;
    select least(t.loss, v_l) into v_loss from private.duel_tier(v_l) t;
    update private.duel_ratings set points = points + v_gain, wins = wins + 1 where user_id = w.user_id and level = v_duel.level;
    update private.duel_ratings set points = points - v_loss, losses = losses + 1 where user_id = l.user_id and level = v_duel.level;
    update private.duel_players set delta = v_gain where duel_id = p_duel and user_id = w.user_id;
    update private.duel_players set delta = -v_loss where duel_id = p_duel and user_id = l.user_id;
  end if;
  update private.duels set status = 'done', settled_at = now() where id = p_duel;
end $$;

-- Lazy clean-up, run before every duel action.
-- Open duel whose creator never answered: expires after 24 hours. An open duel whose creator answered
-- stays open until a challenger comes. Joined duel older than 24 hours: whoever did not answer scores 0.
create or replace function private.duel_expire() returns void
language plpgsql volatile security definer set search_path = '' as $$
declare v_id uuid;
begin
  update private.duels d set status = 'expired', settled_at = now()
  where d.status = 'waiting' and d.created_at < now() - interval '24 hours'
    and not exists (select 1 from private.duel_players p where p.duel_id = d.id and p.submitted_at is not null);
  for v_id in
    select d.id from private.duels d where d.status = 'active' and d.joined_at < now() - interval '24 hours'
    for update skip locked
  loop
    if exists (select 1 from private.duel_players p where p.duel_id = v_id and p.submitted_at is not null) then
      update private.duel_players set answers = '{}', score = 0, submitted_at = now()
      where duel_id = v_id and submitted_at is null;
      perform private.duel_settle(v_id);
    else
      update private.duels set status = 'expired', settled_at = now() where id = v_id;
    end if;
  end loop;
end $$;

-- Returns the caller's unanswered duel, or joins/opens one. Questions only, never answer keys.
create or replace function public.duel_start() returns uuid
language plpgsql volatile security definer set search_path = '' as $$
declare
  me record;
  v_id uuid;
  v_questions jsonb;
  v_keys smallint[];
begin
  select * into me from private.league_require();
  perform private.duel_expire();
  -- One start at a time per student, so a double tap cannot open two duels.
  perform pg_advisory_xact_lock(hashtextextended('duel:' || me.user_id::text, 0));

  select p.duel_id into v_id from private.duel_players p join private.duels d on d.id = p.duel_id
  where p.user_id = me.user_id and p.submitted_at is null and d.status in ('waiting', 'active') limit 1;
  if v_id is not null then return v_id; end if;

  if (select count(*) from private.duel_players p where p.user_id = me.user_id
      and p.joined_at >= (date_trunc('day', now() at time zone 'Asia/Jakarta') at time zone 'Asia/Jakarta')) >= 10 then
    raise exception 'Daily duel limit' using errcode = 'P0001';
  end if;

  select d.id into v_id from private.duels d
  where d.status = 'waiting' and d.level = me.level and d.grade = me.grade
    and exists (select 1 from private.duel_players p where p.duel_id = d.id and p.slot = 1 and p.user_id <> me.user_id)
  order by d.created_at limit 1
  for update skip locked;

  if v_id is not null then
    insert into private.duel_players (duel_id, user_id, slot) values (v_id, me.user_id, 2);
    update private.duels set status = 'active', joined_at = now() where id = v_id;
  else
    select q.questions, q.keys into v_questions, v_keys from private.duel_pick(me.level, me.grade) q;
    insert into private.duels (level, grade, questions, keys) values (me.level, me.grade, v_questions, v_keys)
    returning id into v_id;
    insert into private.duel_players (duel_id, user_id, slot) values (v_id, me.user_id, 1);
  end if;
  return v_id;
end $$;

-- Grades the caller's answers. Returns 'menang', 'kalah', 'seri' or 'menunggu' (opponent not done yet).
create or replace function public.duel_submit(p_duel uuid, p_answers smallint[]) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  me record;
  v_duel private.duels;
  v_mine private.duel_players;
  v_max smallint;
  v_score integer;
  v_other integer;
begin
  select * into me from private.league_require();
  perform private.duel_expire();
  select * into v_duel from private.duels where id = p_duel for update;
  if not found then raise exception 'Not authorized' using errcode = '42501'; end if;
  select * into v_mine from private.duel_players where duel_id = p_duel and user_id = me.user_id;
  if not found then raise exception 'Not authorized' using errcode = '42501'; end if;
  if v_mine.submitted_at is not null or v_duel.status not in ('waiting', 'active') then
    raise exception 'Duel closed' using errcode = 'P0001';
  end if;

  v_max := case v_duel.level when 'sd' then 2 else 3 end;
  if p_answers is null or array_ndims(p_answers) <> 1 or array_lower(p_answers, 1) <> 1
     or cardinality(p_answers) <> cardinality(v_duel.keys)
     or exists (select 1 from unnest(p_answers) a(x) where a.x is null or a.x not between 0 and v_max) then
    raise exception 'Invalid answers' using errcode = '22023';
  end if;
  select count(*)::integer into v_score from generate_subscripts(v_duel.keys, 1) s(i) where p_answers[s.i] = v_duel.keys[s.i];

  update private.duel_players set answers = p_answers, score = v_score, submitted_at = now()
  where duel_id = p_duel and user_id = me.user_id;
  perform private.duel_settle(p_duel);

  select p.score into v_other from private.duel_players p join private.duels d on d.id = p.duel_id
  where p.duel_id = p_duel and p.user_id <> me.user_id and d.status = 'done';
  return case when v_other is null then 'menunggu' when v_score > v_other then 'menang'
    when v_score < v_other then 'kalah' else 'seri' end;
end $$;

-- Everything the duel screen needs: points, tier, today's count, the open duel's questions, last 10 results.
create or replace function public.duel_state() returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  me record;
  r private.duel_ratings;
  v_points integer;
begin
  select * into me from private.league_require();
  perform private.duel_expire();
  select * into r from private.duel_ratings where user_id = me.user_id and level = me.level;
  v_points := coalesce(r.points, 0);
  return jsonb_build_object(
    'level', me.level, 'grade', me.grade, 'points', v_points,
    'tier', (select t.name from private.duel_tier(v_points) t),
    'gain', (select t.gain from private.duel_tier(v_points) t),
    'loss', (select t.loss from private.duel_tier(v_points) t),
    'wins', coalesce(r.wins, 0), 'losses', coalesce(r.losses, 0), 'draws', coalesce(r.draws, 0),
    'limit', 10,
    'today', (select count(*) from private.duel_players p where p.user_id = me.user_id
      and p.joined_at >= (date_trunc('day', now() at time zone 'Asia/Jakarta') at time zone 'Asia/Jakarta')),
    'current', (select jsonb_build_object('id', d.id, 'questions', d.questions)
      from private.duel_players p join private.duels d on d.id = p.duel_id
      where p.user_id = me.user_id and p.submitted_at is null and d.status in ('waiting', 'active') limit 1),
    'history', coalesce((select jsonb_agg(h.item order by h.at desc) from (
      select p.joined_at as at, jsonb_build_object(
        'id', d.id, 'at', p.joined_at, 'total', cardinality(d.keys), 'my_score', p.score, 'delta', p.delta,
        'result', case
          when d.status = 'expired' then 'batal'
          when d.status <> 'done' then 'menunggu'
          when p.score > o.score then 'menang' when p.score < o.score then 'kalah' else 'seri' end,
        'opp_score', case when d.status = 'done' then o.score end,
        'opponent', case when d.status = 'done' and not exists (select 1 from private.rank_hidden h where h.user_id = o.user_id)
          then (select jsonb_build_object('pseudonym', n.pseudonym, 'avatar', n.avatar) from private.rank_name(o.user_id) n) end) as item
      from private.duel_players p
      join private.duels d on d.id = p.duel_id
      left join private.duel_players o on o.duel_id = p.duel_id and o.user_id <> p.user_id
      where p.user_id = me.user_id and (p.submitted_at is not null or d.status = 'expired')
      order by p.joined_at desc limit 10) h), '[]'::jsonb));
end $$;

-- Same boards as before (school, city, province, national; same level and grade; pseudonyms only),
-- now ordered by duel points. Only students who played at least one finished duel are listed.
create or replace function public.learning_rank(p_scope text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  me record;
  v_region text;
  v_school uuid;
  v_result jsonb;
begin
  select * into me from private.league_require();
  if p_scope is null or p_scope not in ('sekolah', 'kota', 'provinsi', 'nasional') then
    raise exception 'Invalid scope' using errcode = '22023';
  end if;
  if p_scope = 'sekolah' then
    v_school := private.rank_school(me.user_id);
    if v_school is null then
      return jsonb_build_object('scope', p_scope, 'region', null, 'rows', '[]'::jsonb, 'me', null, 'total', 0,
        'level', me.level, 'grade', me.grade, 'locked', true,
        'hidden', exists (select 1 from private.rank_hidden h where h.user_id = me.user_id));
    end if;
  else
    v_region := case p_scope when 'kota' then me.city when 'provinsi' then me.province else 'ID' end;
    if v_region is null then
      return jsonb_build_object('scope', p_scope, 'region', null, 'rows', '[]'::jsonb, 'me', null, 'total', 0,
        'level', me.level, 'grade', me.grade, 'hidden', exists (select 1 from private.rank_hidden h where h.user_id = me.user_id));
    end if;
  end if;

  with peers as (
    select r.user_id as uid, r.points, r.wins from private.duel_ratings r
    cross join lateral private.league_identity(r.user_id) i
    where r.level = me.level and r.wins + r.losses + r.draws > 0
      and i.level = me.level and i.grade = me.grade
      and (p_scope = 'nasional'
        or (p_scope = 'kota' and i.city = v_region)
        or (p_scope = 'provinsi' and i.province = v_region)
        or (p_scope = 'sekolah' and private.rank_school(r.user_id) = v_school))
      and not exists (select 1 from private.rank_hidden h where h.user_id = r.user_id)
  ), ranked as (
    select p.uid, p.points, n.pseudonym, n.avatar, (select t.name from private.duel_tier(p.points) t) as tier,
      row_number() over (order by p.points desc, p.wins desc, n.pseudonym, p.uid)::integer as rank
    from peers p cross join lateral private.rank_name(p.uid) n
  )
  select jsonb_build_object(
    'rows', coalesce((select jsonb_agg(jsonb_build_object('rank', r.rank, 'pseudonym', r.pseudonym, 'avatar', r.avatar,
              'points', r.points, 'tier', r.tier, 'me', r.uid = me.user_id) order by r.rank) from ranked r where r.rank <= 50), '[]'::jsonb),
    'me', (select jsonb_build_object('rank', r.rank, 'points', r.points, 'tier', r.tier) from ranked r where r.uid = me.user_id),
    'total', (select count(*) from ranked))
  into v_result;

  return v_result || jsonb_build_object(
    'scope', p_scope, 'level', me.level, 'grade', me.grade,
    'region', case p_scope when 'nasional' then 'Indonesia'
      when 'sekolah' then (select s.name from private.schools s where s.id = v_school)
      else (select r.name from private.regions r where r.code = v_region) end,
    'hidden', exists (select 1 from private.rank_hidden h where h.user_id = me.user_id),
    'my_name', (select n.pseudonym from private.rank_name(me.user_id) n));
end $$;

revoke all on function private.duel_tier(integer), private.duel_pick(text, smallint), private.duel_settle(uuid),
  private.duel_expire() from public, anon, authenticated;
revoke all on function public.duel_start(), public.duel_submit(uuid, smallint[]), public.duel_state(),
  public.learning_rank(text) from public, anon;
grant execute on function public.duel_start(), public.duel_submit(uuid, smallint[]), public.duel_state(),
  public.learning_rank(text) to authenticated;
