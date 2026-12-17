-- UNVERIFIED. Fictional demo prototype only. Additive; no existing table or function is changed.
-- SMA personal growth: interest profile, personal goals, private reflections. Rows are readable only through
-- functions that filter by the caller's own id. There is no ranking, no sharing and no moderator or institution view.

create table private.sma_interest_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  scores smallint[] not null check (cardinality(scores) = 6),
  updated_at timestamptz not null default now()
);
create table private.sma_goals (
  id uuid primary key default pg_catalog.gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (length(trim(title)) between 1 and 120),
  category text not null check (category in ('kuliah', 'karier', 'beasiswa', 'kemampuan', 'kesejahteraan')),
  target_month date check (target_month is null or target_month = date_trunc('month', target_month)::date),
  status text not null default 'aktif' check (status in ('aktif', 'selesai')),
  created_at timestamptz not null default now(),
  completed_at timestamptz
);
create table private.sma_reflections (
  id uuid primary key default pg_catalog.gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  note text not null check (length(trim(note)) between 1 and 1000),
  mood smallint check (mood is null or mood between 1 and 5),
  created_at timestamptz not null default now()
);
create index sma_goals_user_idx on private.sma_goals (user_id, created_at desc);
create index sma_reflections_user_idx on private.sma_reflections (user_id, created_at desc);

alter table private.sma_interest_profiles enable row level security;
alter table private.sma_goals enable row level security;
alter table private.sma_reflections enable row level security;
revoke all on private.sma_interest_profiles, private.sma_goals, private.sma_reflections from public, anon, authenticated;

create function private.require_sma() returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare v_uid uuid := private.require_role('student');
begin
  -- Legacy demo profile, or (SAVORA v2) one active, verified, consented SMA membership at a school.
  if not (
    (exists (select 1 from private.student_profiles p where p.user_id = v_uid and p.grade between 10 and 12)
     and not exists (select 1 from private.student_memberships sm where sm.account_id = v_uid))
    or (private.account_status(v_uid) ->> 'state' = 'active' and private.account_status(v_uid) ->> 'level' = 'sma')
  ) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  return v_uid;
end $$;

-- 18 answers (1-4). Statement i (0-based) belongs to interest type i % 6; the server computes the scores.
create function public.save_interest_profile(p_answers smallint[]) returns smallint[]
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.require_sma(); v_scores smallint[];
begin
  if p_answers is null or array_ndims(p_answers) <> 1 or array_lower(p_answers, 1) <> 1 or cardinality(p_answers) <> 18
     or exists (select 1 from unnest(p_answers) as a(v) where a.v is null or a.v not between 1 and 4) then
    raise exception 'Invalid answers' using errcode = '22023';
  end if;
  select array_agg(y.s order by y.t) into v_scores from (
    select x.t, sum(x.a)::smallint as s from (
      select (i - 1) % 6 as t, p_answers[i] as a from generate_subscripts(p_answers, 1) as g(i)) x group by x.t) y;
  insert into private.sma_interest_profiles (user_id, scores) values (v_uid, v_scores)
  on conflict (user_id) do update set scores = excluded.scores, updated_at = now();
  perform private.audit('sma_interest_saved', 'interest', null);
  return v_scores;
end $$;

create function public.my_interest_profile() returns table (scores smallint[], updated_at timestamptz)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare v_uid uuid := private.require_sma();
begin
  return query select p.scores, p.updated_at from private.sma_interest_profiles p where p.user_id = v_uid;
end $$;

create function public.add_goal(p_title text, p_category text, p_target_month date default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.require_sma(); v_id uuid;
begin
  if coalesce(length(trim(p_title)), 0) not between 1 and 120 then
    raise exception 'Invalid title' using errcode = '22023';
  end if;
  if p_category is null or p_category not in ('kuliah', 'karier', 'beasiswa', 'kemampuan', 'kesejahteraan') then
    raise exception 'Invalid category' using errcode = '22023';
  end if;
  if (select count(*) from private.sma_goals g where g.user_id = v_uid and g.status = 'aktif') >= 20 then
    raise exception 'Too many active goals' using errcode = '22023';
  end if;
  insert into private.sma_goals (user_id, title, category, target_month)
  values (v_uid, trim(p_title), p_category, case when p_target_month is null then null else date_trunc('month', p_target_month)::date end)
  returning id into v_id;
  perform private.audit('sma_goal_added', 'goal', v_id, jsonb_build_object('category', p_category));
  return v_id;
end $$;

create function public.my_goals()
returns table (id uuid, title text, category text, target_month date, status text, created_at timestamptz, completed_at timestamptz)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare v_uid uuid := private.require_sma();
begin
  return query select g.id, g.title, g.category, g.target_month, g.status, g.created_at, g.completed_at
  from private.sma_goals g where g.user_id = v_uid
  order by (g.status = 'selesai'), g.created_at desc, g.id;
end $$;

create function public.set_goal_status(p_goal_id uuid, p_done boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.require_sma();
begin
  if p_done is null then
    raise exception 'Invalid status' using errcode = '22023';
  end if;
  update private.sma_goals set status = case when p_done then 'selesai' else 'aktif' end,
    completed_at = case when p_done then now() else null end
  where id = p_goal_id and user_id = v_uid;
  if not found then
    raise exception 'Goal not found' using errcode = '22023';
  end if;
  perform private.audit('sma_goal_status', 'goal', p_goal_id, jsonb_build_object('done', p_done));
end $$;

create function public.delete_goal(p_goal_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.require_sma();
begin
  delete from private.sma_goals where id = p_goal_id and user_id = v_uid;
  if not found then
    raise exception 'Goal not found' using errcode = '22023';
  end if;
  perform private.audit('sma_goal_deleted', 'goal', p_goal_id);
end $$;

create function public.add_reflection(p_note text, p_mood smallint default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.require_sma(); v_id uuid;
begin
  if coalesce(length(trim(p_note)), 0) not between 1 and 1000 then
    raise exception 'Invalid note' using errcode = '22023';
  end if;
  if p_mood is not null and p_mood not between 1 and 5 then
    raise exception 'Invalid mood' using errcode = '22023';
  end if;
  if (select count(*) from private.sma_reflections r where r.user_id = v_uid) >= 200 then
    raise exception 'Too many reflections' using errcode = '22023';
  end if;
  insert into private.sma_reflections (user_id, note, mood) values (v_uid, trim(p_note), p_mood) returning id into v_id;
  perform private.audit('sma_reflection_added', 'reflection', v_id);
  return v_id;
end $$;

create function public.my_reflections() returns table (id uuid, note text, mood smallint, created_at timestamptz)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare v_uid uuid := private.require_sma();
begin
  return query select r.id, r.note, r.mood, r.created_at from private.sma_reflections r
  where r.user_id = v_uid order by r.created_at desc, r.id limit 30;
end $$;

create function public.delete_reflection(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.require_sma();
begin
  delete from private.sma_reflections where id = p_id and user_id = v_uid;
  if not found then
    raise exception 'Reflection not found' using errcode = '22023';
  end if;
  perform private.audit('sma_reflection_deleted', 'reflection', p_id);
end $$;

create function public.growth_summary()
returns table (goals_active integer, goals_done integer, reflections integer, has_profile boolean)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare v_uid uuid := private.require_sma();
begin
  return query select
    (select count(*)::integer from private.sma_goals g where g.user_id = v_uid and g.status = 'aktif'),
    (select count(*)::integer from private.sma_goals g where g.user_id = v_uid and g.status = 'selesai'),
    (select count(*)::integer from private.sma_reflections r where r.user_id = v_uid),
    exists (select 1 from private.sma_interest_profiles p where p.user_id = v_uid);
end $$;

revoke all on function private.require_sma() from public, anon, authenticated;
revoke all on function public.save_interest_profile(smallint[]), public.my_interest_profile(), public.add_goal(text, text, date),
  public.my_goals(), public.set_goal_status(uuid, boolean), public.delete_goal(uuid), public.add_reflection(text, smallint),
  public.my_reflections(), public.delete_reflection(uuid), public.growth_summary() from public, anon, authenticated;
grant execute on function public.save_interest_profile(smallint[]), public.my_interest_profile(), public.add_goal(text, text, date),
  public.my_goals(), public.set_goal_status(uuid, boolean), public.delete_goal(uuid), public.add_reflection(text, smallint),
  public.my_reflections(), public.delete_reflection(uuid), public.growth_summary() to authenticated;
