-- Fictional demo prototype only. Additive; no row is deleted.
-- 1. Student inbox ("Kabar"): what happened to the student's own stories, questions and reports,
--    with server-side "seen" markers per area so badges survive devices and reloads.
-- 2. Study Circle: the asker can mark one approved answer from someone else as the best answer,
--    and the list can be searched. Still no counts, no authors, no direct messages.

-- ---------------------------------------------------------------------------------------------
-- 1. Inbox
create table private.student_seen (
  user_id uuid not null references auth.users(id) on delete cascade,
  area text not null check (area in ('kabar', 'safe_space', 'komunitas', 'lapor')),
  seen_at timestamptz not null default now(),
  primary key (user_id, area)
);
alter table private.student_seen enable row level security;
revoke all on private.student_seen from public, anon, authenticated;

-- 2. Best answer columns (added before the inbox so its events can include them).
alter table private.study_posts
  add column if not exists best_reply_id uuid references private.study_replies(id),
  add column if not exists best_marked_at timestamptz;

-- Every event for one student. Only the student's own content; other people stay anonymous.
-- kind: story_published | story_needs_revision | story_rejected | support | response
--       post_published | post_needs_revision | post_rejected | reply | best
--       report_update
create function private.student_events(p_uid uuid)
returns table (area text, kind text, ref_id uuid, detail text, occurred_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select 'safe_space', 'story_' || s.state, s.id, s.category, s.updated_at
  from public.stories s
  where s.author_id = p_uid and s.state in ('published', 'needs_revision', 'rejected')
  union all
  select 'safe_space', 'support', s.id, sp.support_key, sp.created_at
  from private.story_supports sp join public.stories s on s.id = sp.story_id
  where s.author_id = p_uid and sp.user_id <> p_uid and s.state = 'published'
  union all
  select 'safe_space', 'response', s.id, null, r.published_at
  from private.story_responses r join public.stories s on s.id = r.story_id
  where s.author_id = p_uid and r.author_id <> p_uid and r.status = 'approved' and r.published_at is not null
  union all
  select 'komunitas', 'post_' || p.status, p.id, p.topic, p.updated_at
  from private.study_posts p
  where p.author_id = p_uid and p.status in ('published', 'needs_revision', 'rejected')
  union all
  select 'komunitas', 'reply', p.id, p.topic, r.published_at
  from private.study_replies r join private.study_posts p on p.id = r.post_id
  where p.author_id = p_uid and r.author_id <> p_uid and r.status = 'approved' and r.published_at is not null
  union all
  select 'komunitas', 'best', p.id, p.topic, p.best_marked_at
  from private.study_posts p join private.study_replies r on r.id = p.best_reply_id
  where r.author_id = p_uid and p.author_id <> p_uid and p.best_marked_at is not null
  union all
  select 'lapor', 'report_update', rep.id, u.status, u.created_at
  from public.reports rep join public.cases c on c.report_id = rep.id
  join private.case_student_updates u on u.case_id = c.id
  where rep.reporter_id = p_uid and u.status <> 'submitted'
$$;

create function private.seen_at(p_uid uuid, p_area text) returns timestamptz
language sql stable security definer set search_path = '' as $$
  -- Never-opened areas count from account creation, so old history is not shown as new.
  select coalesce(
    (select s.seen_at from private.student_seen s where s.user_id = p_uid and s.area = p_area),
    (select u.created_at from auth.users u where u.id = p_uid),
    '-infinity'::timestamptz)
$$;

-- Latest 40 events, newest first, each marked unread when newer than the inbox was last opened.
create function public.my_inbox()
returns table (area text, kind text, ref_id uuid, detail text, occurred_at timestamptz, unread boolean)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare v_uid uuid := private.require_role('student'); v_seen timestamptz;
begin
  v_seen := private.seen_at(v_uid, 'kabar');
  return query select e.area, e.kind, e.ref_id, e.detail, e.occurred_at, e.occurred_at > v_seen
  from private.student_events(v_uid) e
  order by e.occurred_at desc, e.kind, e.ref_id
  limit 40;
end $$;

-- Badge numbers: new items for the bell and for each area's menu dot.
create function public.my_unread()
returns table (kabar integer, safe_space integer, komunitas integer, lapor integer)
language plpgsql stable security definer set search_path = '' as $$
declare v_uid uuid := private.require_role('student');
begin
  return query
  with e as (select * from private.student_events(v_uid))
  select
    (select count(*)::integer from e where e.occurred_at > private.seen_at(v_uid, 'kabar')),
    (select count(*)::integer from e where e.area = 'safe_space' and e.occurred_at > private.seen_at(v_uid, 'safe_space')),
    (select count(*)::integer from e where e.area = 'komunitas' and e.occurred_at > private.seen_at(v_uid, 'komunitas')),
    (select count(*)::integer from e where e.area = 'lapor' and e.occurred_at > private.seen_at(v_uid, 'lapor'));
end $$;

create function public.mark_seen(p_area text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.require_role('student');
begin
  if p_area is null or p_area not in ('kabar', 'safe_space', 'komunitas', 'lapor') then
    raise exception 'Invalid area' using errcode = '22023';
  end if;
  insert into private.student_seen (user_id, area, seen_at) values (v_uid, p_area, now())
  on conflict (user_id, area) do update set seen_at = excluded.seen_at;
end $$;

-- ---------------------------------------------------------------------------------------------
-- 2. Study Circle: search, "answered" flags, post detail and best answer

drop function public.list_study_posts(text);
create function public.list_study_posts(p_topic text default null, p_query text default null)
returns table (id uuid, alias text, topic text, body text, published_at timestamptz, answered boolean, has_best boolean)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_uid uuid := private.require_studier();
  v_q text := nullif(trim(coalesce(p_query, '')), '');
begin
  if p_topic is not null and p_topic not in ('matematika', 'bahasa_indonesia', 'ipa', 'ips', 'bahasa_inggris') then
    raise exception 'Invalid topic' using errcode = '22023';
  end if;
  if v_q is not null and length(v_q) > 60 then
    raise exception 'Invalid query' using errcode = '22023';
  end if;
  -- The search text is matched literally: LIKE wildcards in it are escaped.
  v_q := replace(replace(replace(v_q, '\', '\\'), '%', '\%'), '_', '\_');
  return query select p.id, p.alias, p.topic, p.body, p.published_at,
    exists (select 1 from private.study_replies r where r.post_id = p.id and r.status = 'approved'),
    p.best_reply_id is not null
  from private.study_posts p
  where p.status = 'published'
    and (p_topic is null or p.topic = p_topic)
    and (v_q is null or p.body ilike '%' || v_q || '%' escape '\')
  order by p.published_at desc, p.id;
end $$;

-- One published post, with whether the caller asked it (to show "mark best" controls).
create function public.study_post_detail(p_post_id uuid)
returns table (id uuid, alias text, topic text, body text, published_at timestamptz, is_mine boolean, best_reply_id uuid)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare v_uid uuid := private.require_studier();
begin
  return query select p.id, p.alias, p.topic, p.body, p.published_at, p.author_id = v_uid, p.best_reply_id
  from private.study_posts p where p.id = p_post_id and p.status = 'published';
end $$;

drop function public.list_study_replies(uuid);
create function public.list_study_replies(p_post_id uuid)
returns table (id uuid, body text, published_at timestamptz, is_best boolean, is_mine boolean)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare v_uid uuid := private.require_studier();
begin
  return query select r.id, r.body, r.published_at, p.best_reply_id is not distinct from r.id, r.author_id = v_uid
  from private.study_replies r join private.study_posts p on p.id = r.post_id
  where r.post_id = p_post_id and r.status = 'approved' and p.status = 'published'
  order by (p.best_reply_id is not distinct from r.id) desc, r.published_at, r.id;
end $$;

-- Only the asker, only on a published post, only an approved answer by someone else.
-- p_reply_id null removes the mark.
create function public.mark_best_reply(p_post_id uuid, p_reply_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.require_studier();
begin
  if not exists (select 1 from private.study_posts p where p.id = p_post_id and p.author_id = v_uid and p.status = 'published') then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if p_reply_id is not null and not exists (
    select 1 from private.study_replies r
    where r.id = p_reply_id and r.post_id = p_post_id and r.status = 'approved' and r.author_id <> v_uid) then
    raise exception 'Invalid reply' using errcode = '22023';
  end if;
  update private.study_posts set best_reply_id = p_reply_id,
    best_marked_at = case when p_reply_id is null then null else now() end
  where id = p_post_id;
  perform private.audit('study_best_marked', 'study_post', p_post_id, jsonb_build_object('cleared', p_reply_id is null));
end $$;

revoke all on function private.student_events(uuid), private.seen_at(uuid, text) from public, anon, authenticated;
revoke all on function public.my_inbox(), public.my_unread(), public.mark_seen(text),
  public.list_study_posts(text, text), public.study_post_detail(uuid), public.list_study_replies(uuid),
  public.mark_best_reply(uuid, uuid) from public, anon, authenticated;
grant execute on function public.my_inbox(), public.my_unread(), public.mark_seen(text),
  public.list_study_posts(text, text), public.study_post_detail(uuid), public.list_study_replies(uuid),
  public.mark_best_reply(uuid, uuid) to authenticated;
