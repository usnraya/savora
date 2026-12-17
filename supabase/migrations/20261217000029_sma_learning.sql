-- Fictional demo prototype only. No row is deleted.
-- SMA lessons: the server scores answers and remembers which lessons a student finished.
-- No XP, levels or ranking for SMA: progress is private and only "done or not".

create table private.sma_quizzes (
  id text primary key,
  answers smallint[] not null check (cardinality(answers) = 4)
);
insert into private.sma_quizzes (id, answers) values
  ('sma-matematika', array[1,1,0,1]::smallint[]),
  ('sma-fisika', array[1,0,1,1]::smallint[]),
  ('sma-kimia', array[2,0,1,1]::smallint[]),
  ('sma-bahasa-indonesia', array[1,1,1,0]::smallint[]),
  ('sma-bahasa-inggris', array[0,2,1,1]::smallint[]),
  ('sma-keamanan-digital', array[1,0,1,0]::smallint[]),
  ('sma-relasi-sehat', array[1,1,2,0]::smallint[])
on conflict (id) do nothing;

create table private.sma_completions (
  user_id uuid not null references auth.users(id) on delete cascade,
  quiz_id text not null references private.sma_quizzes(id),
  completed_at timestamptz not null default now(),
  primary key (user_id, quiz_id)
);

alter table private.sma_quizzes enable row level security;
alter table private.sma_completions enable row level security;
revoke all on private.sma_quizzes, private.sma_completions from public, anon, authenticated;

create function public.submit_sma_quiz(p_quiz_id text, p_answers smallint[])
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
     or exists (select 1 from unnest(p_answers) as a(answer) where a.answer is null or a.answer not between 0 and 2) then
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

create function public.my_sma_learning()
returns table (quiz_id text, completed_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare v_uid uuid := private.require_sma();
begin
  return query select c.quiz_id, c.completed_at from private.sma_completions c
  where c.user_id = v_uid order by c.completed_at;
end $$;

revoke all on function public.submit_sma_quiz(text, smallint[]), public.my_sma_learning() from public, anon, authenticated;
grant execute on function public.submit_sma_quiz(text, smallint[]), public.my_sma_learning() to authenticated;
