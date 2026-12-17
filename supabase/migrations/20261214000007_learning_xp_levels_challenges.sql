-- UNVERIFIED, fictional demo prototype. Additive: no table dropped, no row deleted.
-- SD learning: server-graded quizzes -> XP ledger -> derived level -> optional challenges.
-- Identity, role and grade come only from trusted tables; the caller supplies quiz ids and answers.
-- No leaderboard, streak, timer or comparison with other students is created here.

-- The fourth SD quiz (Bahasa Indonesia). Indexes mirror app/sd/belajar/bahasa-indonesia/quiz.tsx.
insert into private.learning_quizzes (id, answers, xp) values
  ('bahasa-indonesia', array[0,1,2]::smallint[], 10)
  on conflict (id) do nothing;

-- Level thresholds (product assumption, adjustable): 40 quiz XP + 50 challenge XP = 90 in total.
create table if not exists private.learning_levels (
  level integer primary key check (level >= 1),
  min_xp integer not null unique check (min_xp >= 0)
);
insert into private.learning_levels (level, min_xp) values
  (1, 0), (2, 15), (3, 30), (4, 50), (5, 70), (6, 90)
  on conflict do nothing;

-- A challenge is met when enough of its quizzes are completed (null list = any quiz).
create table if not exists private.learning_challenges (
  id text primary key,
  xp integer not null check (xp > 0),
  required_quizzes text[],
  min_count integer not null check (min_count >= 1),
  check (required_quizzes is null or min_count <= cardinality(required_quizzes))
);
insert into private.learning_challenges (id, xp, required_quizzes, min_count) values
  ('mulai-hebat', 10, null, 2),
  ('teman-aman', 15, array['keamanan-digital', 'pertemanan'], 2),
  ('semua-latihan', 25, array['keamanan-digital', 'pertemanan', 'matematika', 'bahasa-indonesia'], 4)
  on conflict do nothing;

create table if not exists private.learning_challenge_claims (
  user_id uuid not null references auth.users(id) on delete cascade,
  challenge_id text not null references private.learning_challenges(id),
  xp integer not null check (xp > 0),
  claimed_at timestamptz not null default now(),
  primary key (user_id, challenge_id)
);

do $do$
declare t text;
begin
  foreach t in array array['private.learning_levels', 'private.learning_challenges', 'private.learning_challenge_claims'] loop
    execute format('alter table %s enable row level security', t);
    execute format('revoke all on %s from public, anon, authenticated', t);
  end loop;
end $do$;

-- Helpers (never callable by clients)
create or replace function private.is_sd_student(p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_user is not null and exists (
    select 1 from private.memberships m join private.student_profiles p on p.user_id = m.user_id
    where m.user_id = p_user and m.role = 'student' and p.grade between 1 and 6)
$$;

create or replace function private.require_sd() returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare v_uid uuid := private.require_role('student');
begin
  if not private.is_sd_student(v_uid) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  return v_uid;
end $$;

create or replace function private.learning_total_xp(p_user uuid) returns integer
language sql stable security definer set search_path = '' as $$
  select (coalesce((select sum(e.xp) from private.learning_xp_events e where e.user_id = p_user), 0)
        + coalesce((select sum(c.xp) from private.learning_challenge_claims c where c.user_id = p_user), 0))::integer
$$;

create or replace function private.challenge_met(p_user uuid, p_challenge text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select (select count(*) from private.learning_completions lc
            where lc.user_id = p_user and (c.required_quizzes is null or lc.quiz_id = any (c.required_quizzes))) >= c.min_count
    from private.learning_challenges c where c.id = p_challenge), false)
$$;

-- Replaces the foundation function (same signature): now SD-only, demo-isolated, and audited.
create or replace function public.submit_learning_quiz(p_quiz_id text, p_answers smallint[])
returns table (score integer, completed boolean, xp_awarded integer)
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := private.require_sd();
  v_quiz private.learning_quizzes%rowtype;
  v_score integer;
  v_new boolean := false;
begin
  select * into v_quiz from private.learning_quizzes where id = p_quiz_id;
  if not found or p_answers is null or array_ndims(p_answers) <> 1
     or array_lower(p_answers, 1) <> 1
     or cardinality(p_answers) <> cardinality(v_quiz.answers)
     or exists (select 1 from unnest(p_answers) as a(answer) where a.answer is null or a.answer not between 0 and 2) then
    raise exception 'Invalid quiz or answers' using errcode = '22023';
  end if;
  select count(*)::integer into v_score
  from generate_subscripts(v_quiz.answers, 1) as s(i)
  where p_answers[s.i] = v_quiz.answers[s.i];
  if v_score = cardinality(v_quiz.answers) then
    insert into private.learning_completions (user_id, quiz_id) values (v_user, v_quiz.id)
    on conflict do nothing returning true into v_new;
    if coalesce(v_new, false) then
      insert into private.learning_xp_events (user_id, quiz_id, xp) values (v_user, v_quiz.id, v_quiz.xp);
      perform private.audit('learning_quiz_xp', 'quiz', null, jsonb_build_object('quiz', v_quiz.id, 'xp', v_quiz.xp));
    end if;
  end if;
  return query select v_score, v_score = cardinality(v_quiz.answers),
    case when coalesce(v_new, false) then v_quiz.xp else 0 end;
end $$;

-- Own progress only. Level is derived from total XP; nothing here can be written by the caller.
create or replace function public.my_learning_progress()
returns table (total_xp integer, level integer, level_min_xp integer, next_level_xp integer,
               completed_quizzes text[], claimed_challenges text[], claimable_challenges text[])
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare v_uid uuid := private.require_sd(); v_xp integer; v_level integer;
begin
  v_xp := private.learning_total_xp(v_uid);
  select max(l.level) into v_level from private.learning_levels l where l.min_xp <= v_xp;
  return query select
    v_xp,
    v_level,
    (select l.min_xp from private.learning_levels l where l.level = v_level),
    (select min(l.min_xp) from private.learning_levels l where l.min_xp > v_xp),
    coalesce((select array_agg(c.quiz_id order by c.quiz_id) from private.learning_completions c where c.user_id = v_uid), '{}'::text[]),
    coalesce((select array_agg(c.challenge_id order by c.challenge_id) from private.learning_challenge_claims c where c.user_id = v_uid), '{}'::text[]),
    coalesce((select array_agg(ch.id order by ch.id) from private.learning_challenges ch
              where private.challenge_met(v_uid, ch.id)
                and not exists (select 1 from private.learning_challenge_claims cl where cl.user_id = v_uid and cl.challenge_id = ch.id)), '{}'::text[]);
end $$;

create or replace function public.claim_learning_challenge(p_challenge_id text) returns integer
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.require_sd(); v_xp integer;
begin
  if not exists (select 1 from private.learning_challenges c where c.id = p_challenge_id) then
    raise exception 'Invalid challenge' using errcode = '22023';
  end if;
  if not private.challenge_met(v_uid, p_challenge_id) then
    raise exception 'Challenge not complete' using errcode = '22023';
  end if;
  insert into private.learning_challenge_claims (user_id, challenge_id, xp)
  select v_uid, c.id, c.xp from private.learning_challenges c where c.id = p_challenge_id
  on conflict do nothing returning xp into v_xp;
  if v_xp is null then
    raise exception 'Challenge already claimed' using errcode = '23505';
  end if;
  perform private.audit('learning_challenge_xp', 'challenge', null, jsonb_build_object('challenge', p_challenge_id, 'xp', v_xp));
  return v_xp;
end $$;

revoke all on function private.is_sd_student(uuid), private.require_sd(), private.learning_total_xp(uuid),
  private.challenge_met(uuid, text) from public, anon, authenticated;
revoke all on function public.submit_learning_quiz(text, smallint[]), public.my_learning_progress(),
  public.claim_learning_challenge(text) from public, anon, authenticated;
grant execute on function public.submit_learning_quiz(text, smallint[]), public.my_learning_progress(),
  public.claim_learning_challenge(text) to authenticated;
