-- SAVORA: SD learning adapts to the student's grade (kelas 1–2 awal, 3–4 tengah, 5–6 atas).
-- Additive: two columns on quizzes and challenges, seven new quizzes, three new challenges.
-- The grade comes only from trusted school data (private.league_identity); never from the client.
-- Existing completions, XP and claims are kept. Content is a fictional prototype draft for teacher review.

alter table private.learning_quizzes
  add column if not exists grade_min smallint not null default 1,
  add column if not exists grade_max smallint not null default 6;
alter table private.learning_quizzes drop constraint if exists learning_quizzes_grades;
alter table private.learning_quizzes add constraint learning_quizzes_grades
  check (grade_min between 1 and 6 and grade_max between grade_min and 6);

alter table private.learning_challenges
  add column if not exists grade_min smallint not null default 1,
  add column if not exists grade_max smallint not null default 6;
alter table private.learning_challenges drop constraint if exists learning_challenges_grades;
alter table private.learning_challenges add constraint learning_challenges_grades
  check (grade_min between 1 and 6 and grade_max between grade_min and 6);

-- Existing quizzes: subject material for kelas 5–6, safety lessons for kelas 3–6.
update private.learning_quizzes set grade_min = 5, grade_max = 6
  where id in ('matematika', 'bahasa-indonesia', 'ipa', 'ips', 'ppkn');
update private.learning_quizzes set grade_min = 3, grade_max = 6
  where id in ('keamanan-digital', 'pertemanan');

-- New quizzes. Indexes mirror lib/learning/sd-lessons.ts (checked in tests/learning.test.ts).
insert into private.learning_quizzes (id, answers, xp, grade_min, grade_max) values
  ('berhitung', array[0,1,2]::smallint[], 10, 1, 2),
  ('membaca', array[1,2,0]::smallint[], 10, 1, 2),
  ('tubuhku', array[1,0,2]::smallint[], 10, 1, 2),
  ('berbagi', array[0,1,2]::smallint[], 10, 1, 2),
  ('perkalian', array[1,0,2,0]::smallint[], 10, 3, 4),
  ('cerita', array[1,0,2,1]::smallint[], 10, 3, 4),
  ('wujud-benda', array[1,0,2,2]::smallint[], 10, 3, 4)
  on conflict (id) do nothing;

-- Challenges: 'mulai-hebat' stays for every grade; the others belong to one band.
update private.learning_challenges set grade_min = 3, grade_max = 6 where id = 'teman-aman';
update private.learning_challenges set grade_min = 5, grade_max = 6 where id = 'semua-latihan';
insert into private.learning_challenges (id, xp, required_quizzes, min_count, grade_min, grade_max) values
  ('aman-awal', 15, array['tubuhku', 'berbagi'], 2, 1, 2),
  ('jelajah-awal', 25, array['berhitung', 'membaca', 'tubuhku', 'berbagi'], 4, 1, 2),
  ('jelajah-tengah', 25, array['perkalian', 'cerita', 'wujud-benda', 'keamanan-digital', 'pertemanan'], 5, 3, 4)
  on conflict (id) do nothing;

-- Trusted SD grade (1–6) of a user, or null when the school data does not say.
create or replace function private.sd_grade(p_user uuid) returns smallint
language sql stable security definer set search_path = '' as $$
  select i.grade from private.league_identity(p_user) i where i.level = 'sd' and i.grade between 1 and 6 limit 1
$$;

-- Same signature as migration 7; now refuses quizzes outside the student's grade (fails closed on unknown grade).
create or replace function public.submit_learning_quiz(p_quiz_id text, p_answers smallint[])
returns table (score integer, completed boolean, xp_awarded integer)
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := private.require_sd();
  v_grade smallint := private.sd_grade(v_user);
  v_quiz private.learning_quizzes%rowtype;
  v_score integer;
  v_new boolean := false;
begin
  select * into v_quiz from private.learning_quizzes where id = p_quiz_id;
  if found and (v_grade is null or v_grade not between v_quiz.grade_min and v_quiz.grade_max) then
    raise exception 'Quiz not for this grade' using errcode = '42501';
  end if;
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

-- Same columns as before; only challenges of the student's grade can be claimable.
create or replace function public.my_learning_progress()
returns table (total_xp integer, level integer, level_min_xp integer, next_level_xp integer,
               completed_quizzes text[], claimed_challenges text[], claimable_challenges text[])
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare v_uid uuid := private.require_sd(); v_grade smallint; v_xp integer; v_level integer;
begin
  v_grade := private.sd_grade(v_uid);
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
              where v_grade between ch.grade_min and ch.grade_max
                and private.challenge_met(v_uid, ch.id)
                and not exists (select 1 from private.learning_challenge_claims cl where cl.user_id = v_uid and cl.challenge_id = ch.id)), '{}'::text[]);
end $$;

create or replace function public.claim_learning_challenge(p_challenge_id text) returns integer
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.require_sd(); v_grade smallint := private.sd_grade(v_uid); v_xp integer;
begin
  if not exists (select 1 from private.learning_challenges c where c.id = p_challenge_id
                 and v_grade between c.grade_min and c.grade_max) then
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

-- What the app may show this student: own grade plus the quiz and challenge ids of that grade.
create or replace function public.my_learning_plan() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_uid uuid := private.require_sd(); v_grade smallint := private.sd_grade(v_uid);
begin
  return jsonb_build_object(
    'grade', v_grade,
    'quizzes', coalesce((select jsonb_agg(q.id order by q.id) from private.learning_quizzes q
                         where v_grade between q.grade_min and q.grade_max), '[]'::jsonb),
    'challenges', coalesce((select jsonb_agg(c.id order by c.id) from private.learning_challenges c
                            where v_grade between c.grade_min and c.grade_max), '[]'::jsonb));
end $$;

revoke all on function private.sd_grade(uuid) from public, anon, authenticated;
revoke all on function public.submit_learning_quiz(text, smallint[]), public.my_learning_progress(),
  public.claim_learning_challenge(text), public.my_learning_plan() from public, anon, authenticated;
grant execute on function public.submit_learning_quiz(text, smallint[]), public.my_learning_progress(),
  public.claim_learning_challenge(text), public.my_learning_plan() to authenticated;
