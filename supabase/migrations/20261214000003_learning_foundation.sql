-- Unverified foundation. No client grants until isolated database security tests pass.
-- Answer indexes mirror the current three SD quizzes; content changes require versioning.
create table private.learning_quizzes (
  id text primary key,
  answers smallint[] not null,
  xp integer not null check (xp > 0)
);

create table private.learning_completions (
  user_id uuid not null references auth.users(id) on delete cascade,
  quiz_id text not null references private.learning_quizzes(id),
  completed_at timestamptz not null default now(),
  primary key (user_id, quiz_id)
);

create table private.learning_xp_events (
  user_id uuid not null,
  quiz_id text not null,
  xp integer not null check (xp > 0),
  created_at timestamptz not null default now(),
  primary key (user_id, quiz_id),
  foreign key (user_id, quiz_id) references private.learning_completions(user_id, quiz_id) on delete cascade
);

alter table private.learning_quizzes enable row level security;
alter table private.learning_completions enable row level security;
alter table private.learning_xp_events enable row level security;
revoke all on private.learning_quizzes, private.learning_completions, private.learning_xp_events from public, anon, authenticated;

insert into private.learning_quizzes (id, answers, xp) values
  ('keamanan-digital', array[1,2,0]::smallint[], 10),
  ('pertemanan', array[0,1,2]::smallint[], 10),
  ('matematika', array[1,0,1]::smallint[], 10);

-- A lesson is complete only after every quiz answer is correct. No user ID,
-- score, completion flag or XP amount is accepted from the caller.
create function public.submit_learning_quiz(p_quiz_id text, p_answers smallint[])
returns table (score integer, completed boolean, xp_awarded integer)
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_quiz private.learning_quizzes%rowtype;
  v_score integer;
  v_new boolean := false;
begin
  if v_user is null or not private.has_role('student') then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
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
    end if;
  end if;
  return query select v_score, v_score = cardinality(v_quiz.answers),
    case when coalesce(v_new, false) then v_quiz.xp else 0 end;
end $$;
revoke all on function public.submit_learning_quiz(text, smallint[]) from public, anon, authenticated;
