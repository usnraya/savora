-- Fictional demo prototype only. No row is deleted.
-- SMP and SMA practice questions now have four options (A-D). This updates the answer keys and lets the
-- SMP and SMA submit functions accept answer indexes 0-3. SD functions and keys are unchanged.
-- Completions and XP already earned stay as they are.

update private.smp_quizzes q set answers = v.answers
from (values
  ('smp-matematika', array[1,3,2,0]::smallint[]),
  ('smp-bahasa-indonesia', array[1,2,3,0]::smallint[]),
  ('smp-ipa', array[1,2,3,1]::smallint[]),
  ('smp-bahasa-inggris', array[2,3,1,0]::smallint[]),
  ('smp-keamanan-digital', array[2,1,3,2]::smallint[]),
  ('smp-empati', array[2,3,0,1]::smallint[])
) as v(id, answers)
where q.id = v.id;

update private.sma_quizzes q set answers = v.answers
from (values
  ('sma-matematika', array[2,3,0,1]::smallint[]),
  ('sma-fisika', array[2,1,3,0]::smallint[]),
  ('sma-kimia', array[1,3,0,2]::smallint[]),
  ('sma-bahasa-indonesia', array[2,3,0,1]::smallint[]),
  ('sma-bahasa-inggris', array[1,3,0,2]::smallint[]),
  ('sma-keamanan-digital', array[2,1,0,3]::smallint[]),
  ('sma-relasi-sehat', array[3,2,1,0]::smallint[])
) as v(id, answers)
where q.id = v.id;

create or replace function public.submit_smp_quiz(p_quiz_id text, p_answers smallint[])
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
     or exists (select 1 from unnest(p_answers) as a(answer) where a.answer is null or a.answer not between 0 and 3) then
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

create or replace function public.submit_sma_quiz(p_quiz_id text, p_answers smallint[])
returns table (score integer, completed boolean, first_time boolean)
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := private.require_sma();
  v_quiz private.sma_quizzes%rowtype;
  v_score integer;
  v_new boolean := false;
begin
  select * into v_quiz from private.sma_quizzes where id = p_quiz_id;
  if not found or p_answers is null or array_ndims(p_answers) <> 1
     or array_lower(p_answers, 1) <> 1
     or cardinality(p_answers) <> cardinality(v_quiz.answers)
     or exists (select 1 from unnest(p_answers) as a(answer) where a.answer is null or a.answer not between 0 and 3) then
    raise exception 'Invalid quiz or answers' using errcode = '22023';
  end if;
  select count(*)::integer into v_score from generate_subscripts(v_quiz.answers, 1) as s(i)
  where p_answers[s.i] = v_quiz.answers[s.i];
  if v_score = cardinality(v_quiz.answers) then
    insert into private.sma_completions (user_id, quiz_id) values (v_user, v_quiz.id)
    on conflict do nothing returning true into v_new;
  end if;
  return query select v_score, v_score = cardinality(v_quiz.answers), coalesce(v_new, false);
end $$;

-- create or replace keeps existing grants; restate them so the intent is explicit.
revoke all on function public.submit_smp_quiz(text, smallint[]), public.submit_sma_quiz(text, smallint[]) from public, anon, authenticated;
grant execute on function public.submit_smp_quiz(text, smallint[]), public.submit_sma_quiz(text, smallint[]) to authenticated;
