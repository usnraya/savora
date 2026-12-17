-- UNVERIFIED. Fictional demo prototype only. No row is deleted.
-- Separate SMP catalogue, progress and grants: the SD functions and XP events remain unchanged.
-- Grade is read from a trusted profile every time. No caller can supply a user, score, XP or grade.

create table private.smp_quizzes (
  id text primary key,
  answers smallint[] not null check (cardinality(answers) = 4),
  xp integer not null check (xp > 0)
);
insert into private.smp_quizzes (id, answers, xp) values
  ('smp-matematika', array[1,0,1,0]::smallint[], 10),
  ('smp-bahasa-indonesia', array[0,0,1,1]::smallint[], 10),
  ('smp-ipa', array[0,1,1,0]::smallint[], 10),
  ('smp-bahasa-inggris', array[1,1,0,2]::smallint[], 10),
  ('smp-keamanan-digital', array[0,1,1,1]::smallint[], 10),
  ('smp-empati', array[1,2,0,2]::smallint[], 10);

create table private.smp_completions (
  user_id uuid not null references auth.users(id) on delete cascade,
  quiz_id text not null references private.smp_quizzes(id),
  completed_at timestamptz not null default now(),
  primary key (user_id, quiz_id)
);
create table private.smp_xp_events (
  user_id uuid not null,
  quiz_id text not null,
  xp integer not null check (xp > 0),
  created_at timestamptz not null default now(),
  primary key (user_id, quiz_id),
  foreign key (user_id, quiz_id) references private.smp_completions(user_id, quiz_id) on delete cascade
);
create table private.smp_levels (
  level integer primary key check (level >= 1),
  min_xp integer not null unique check (min_xp >= 0)
);
insert into private.smp_levels (level, min_xp) values
  (1, 0), (2, 25), (3, 50), (4, 80), (5, 105), (6, 135);
create table private.smp_challenges (
  id text primary key,
  xp integer not null check (xp > 0),
  required_quizzes text[],
  min_count integer not null check (min_count >= 1),
  check (required_quizzes is null or min_count <= cardinality(required_quizzes))
);
insert into private.smp_challenges (id, xp, required_quizzes, min_count) values
  ('smp-langkah-awal', 10, null, 2),
  ('smp-warga-digital', 15, array['smp-keamanan-digital', 'smp-empati'], 2),
  ('smp-pelajar-aktif', 20, null, 4),
  ('smp-semua-latihan', 30, array['smp-matematika', 'smp-bahasa-indonesia', 'smp-ipa', 'smp-bahasa-inggris', 'smp-keamanan-digital', 'smp-empati'], 6);
create table private.smp_challenge_claims (
  user_id uuid not null references auth.users(id) on delete cascade,
  challenge_id text not null references private.smp_challenges(id),
  xp integer not null check (xp > 0),
  claimed_at timestamptz not null default now(),
  primary key (user_id, challenge_id)
);

do $do$
declare t text;
begin
  foreach t in array array['smp_quizzes', 'smp_completions', 'smp_xp_events', 'smp_levels', 'smp_challenges', 'smp_challenge_claims'] loop
    execute format('alter table private.%I enable row level security', t);
    execute format('revoke all on private.%I from public, anon, authenticated', t);
  end loop;
end $do$;

create function private.require_smp() returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare v_uid uuid := private.require_role('student');
begin
  -- Legacy demo profile, or (SAVORA v2) one active, verified, consented SMP membership at a school.
  -- A legacy profile is ignored once the account has a v2 membership, so the level follows the school.
  if not (
    (exists (select 1 from private.student_profiles p where p.user_id = v_uid and p.grade between 7 and 9)
     and not exists (select 1 from private.student_memberships sm where sm.account_id = v_uid))
    or (private.account_status(v_uid) ->> 'state' = 'active' and private.account_status(v_uid) ->> 'level' = 'smp')
  ) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  return v_uid;
end $$;

create function private.smp_total_xp(p_user uuid) returns integer
language sql stable security definer set search_path = '' as $$
  select (coalesce((select sum(e.xp) from private.smp_xp_events e where e.user_id = p_user), 0)
        + coalesce((select sum(c.xp) from private.smp_challenge_claims c where c.user_id = p_user), 0))::integer
$$;

create function private.smp_challenge_met(p_user uuid, p_challenge text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select (select count(*) from private.smp_completions lc
            where lc.user_id = p_user and (c.required_quizzes is null or lc.quiz_id = any (c.required_quizzes))) >= c.min_count
    from private.smp_challenges c where c.id = p_challenge), false)
$$;

create function public.submit_smp_quiz(p_quiz_id text, p_answers smallint[])
returns table (score integer, completed boolean, xp_awarded integer)
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := private.require_smp();
  v_quiz private.smp_quizzes%rowtype;
  v_score integer;
  v_new boolean := false;
begin
  select * into v_quiz from private.smp_quizzes where id = p_quiz_id;
  if not found or p_answers is null or array_ndims(p_answers) <> 1
     or array_lower(p_answers, 1) <> 1
     or cardinality(p_answers) <> cardinality(v_quiz.answers)
     or exists (select 1 from unnest(p_answers) as a(answer) where a.answer is null or a.answer not between 0 and 2) then
    raise exception 'Invalid quiz or answers' using errcode = '22023';
  end if;
  select count(*)::integer into v_score from generate_subscripts(v_quiz.answers, 1) as s(i)
  where p_answers[s.i] = v_quiz.answers[s.i];
  if v_score = cardinality(v_quiz.answers) then
    insert into private.smp_completions (user_id, quiz_id) values (v_user, v_quiz.id)
    on conflict do nothing returning true into v_new;
    if coalesce(v_new, false) then
      insert into private.smp_xp_events (user_id, quiz_id, xp) values (v_user, v_quiz.id, v_quiz.xp);
      perform private.audit('smp_quiz_xp', 'quiz', null, jsonb_build_object('quiz', v_quiz.id, 'xp', v_quiz.xp));
    end if;
  end if;
  return query select v_score, v_score = cardinality(v_quiz.answers), case when coalesce(v_new, false) then v_quiz.xp else 0 end;
end $$;

create function public.my_smp_progress()
returns table (total_xp integer, level integer, level_min_xp integer, next_level_xp integer,
               completed_quizzes text[], claimed_challenges text[], claimable_challenges text[])
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare v_uid uuid := private.require_smp(); v_xp integer; v_level integer;
begin
  v_xp := private.smp_total_xp(v_uid);
  select max(l.level) into v_level from private.smp_levels l where l.min_xp <= v_xp;
  return query select
    v_xp, v_level,
    (select l.min_xp from private.smp_levels l where l.level = v_level),
    (select min(l.min_xp) from private.smp_levels l where l.min_xp > v_xp),
    coalesce((select array_agg(c.quiz_id order by c.quiz_id) from private.smp_completions c where c.user_id = v_uid), '{}'::text[]),
    coalesce((select array_agg(c.challenge_id order by c.challenge_id) from private.smp_challenge_claims c where c.user_id = v_uid), '{}'::text[]),
    coalesce((select array_agg(ch.id order by ch.id) from private.smp_challenges ch
              where private.smp_challenge_met(v_uid, ch.id)
                and not exists (select 1 from private.smp_challenge_claims cl where cl.user_id = v_uid and cl.challenge_id = ch.id)), '{}'::text[]);
end $$;

create function public.claim_smp_challenge(p_challenge_id text) returns integer
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.require_smp(); v_xp integer;
begin
  if not exists (select 1 from private.smp_challenges c where c.id = p_challenge_id) then
    raise exception 'Invalid challenge' using errcode = '22023';
  end if;
  if not private.smp_challenge_met(v_uid, p_challenge_id) then
    raise exception 'Challenge not complete' using errcode = '22023';
  end if;
  insert into private.smp_challenge_claims (user_id, challenge_id, xp)
  select v_uid, c.id, c.xp from private.smp_challenges c where c.id = p_challenge_id
  on conflict do nothing returning xp into v_xp;
  if v_xp is null then
    raise exception 'Challenge already claimed' using errcode = '23505';
  end if;
  perform private.audit('smp_challenge_xp', 'challenge', null, jsonb_build_object('challenge', p_challenge_id, 'xp', v_xp));
  return v_xp;
end $$;

revoke all on function private.require_smp(), private.smp_total_xp(uuid), private.smp_challenge_met(uuid, text) from public, anon, authenticated;
revoke all on function public.submit_smp_quiz(text, smallint[]), public.my_smp_progress(), public.claim_smp_challenge(text) from public, anon, authenticated;
grant execute on function public.submit_smp_quiz(text, smallint[]), public.my_smp_progress(), public.claim_smp_challenge(text) to authenticated;
