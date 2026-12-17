-- Push notifications for Kabar (product owner request, 17 Dec 2026).
--   * A student turns notifications on in Profil; the browser's push endpoint and keys are stored per user.
--   * The same events that appear in Kabar (migration 30) queue the student once in an outbox. Several
--     events before the next send collapse into one row, so a student never gets a burst.
--   * The server (service role) takes the outbox and sends one generic message ("Ada kabar baru").
--     No story, report or name is ever put in a notification: it can show on a shared or locked screen.
--   * Only devices of the queued student receive it. Gone endpoints are removed by the sender.

create table private.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  endpoint text not null unique check (endpoint ~ '^https://' and char_length(endpoint) <= 1000),
  p256dh text not null check (p256dh ~ '^[A-Za-z0-9_-]+=*$' and char_length(p256dh) between 40 and 200),
  auth text not null check (auth ~ '^[A-Za-z0-9_-]+=*$' and char_length(auth) between 10 and 100),
  created_at timestamptz not null default now(),
  last_sent_at timestamptz
);
create index push_subscriptions_user on private.push_subscriptions (user_id);
alter table private.push_subscriptions enable row level security;
revoke all on private.push_subscriptions from public, anon, authenticated;

create table private.push_outbox (
  user_id uuid primary key references auth.users (id) on delete cascade,
  queued_at timestamptz not null default now()
);
alter table private.push_outbox enable row level security;
revoke all on private.push_outbox from public, anon, authenticated;

-- Queues a student only when they have at least one device turned on.
create function private.queue_push(p_user uuid) returns void
language sql security definer set search_path = '' as $$
  insert into private.push_outbox (user_id)
  select p_user where p_user is not null
    and exists (select 1 from private.push_subscriptions s where s.user_id = p_user)
  on conflict (user_id) do nothing
$$;

-- Triggers: one per source table, mirroring private.student_events.
create function private.push_on_story() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.state in ('published', 'needs_revision', 'rejected') and new.state is distinct from old.state then
    perform private.queue_push(new.author_id);
  end if;
  return null;
end $$;
create trigger push_on_story after update of state on public.stories
  for each row execute function private.push_on_story();

create function private.push_on_support() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_author uuid;
begin
  select s.author_id into v_author from public.stories s where s.id = new.story_id and s.state = 'published';
  if v_author is not null and v_author <> new.user_id then perform private.queue_push(v_author); end if;
  return null;
end $$;
create trigger push_on_support after insert on private.story_supports
  for each row execute function private.push_on_support();

create function private.push_on_response() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_author uuid;
begin
  if new.status = 'approved' and new.published_at is not null
     and (tg_op = 'INSERT' or old.status is distinct from 'approved' or old.published_at is null) then
    select s.author_id into v_author from public.stories s where s.id = new.story_id;
    if v_author is not null and v_author <> new.author_id then perform private.queue_push(v_author); end if;
  end if;
  return null;
end $$;
create trigger push_on_response after insert or update on private.story_responses
  for each row execute function private.push_on_response();

create function private.push_on_post() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_reply_author uuid;
begin
  if new.status in ('published', 'needs_revision', 'rejected') and new.status is distinct from old.status then
    perform private.queue_push(new.author_id);
  end if;
  if new.best_reply_id is not null and new.best_reply_id is distinct from old.best_reply_id then
    select r.author_id into v_reply_author from private.study_replies r where r.id = new.best_reply_id;
    if v_reply_author is not null and v_reply_author <> new.author_id then perform private.queue_push(v_reply_author); end if;
  end if;
  return null;
end $$;
create trigger push_on_post after update on private.study_posts
  for each row execute function private.push_on_post();

create function private.push_on_reply() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_author uuid;
begin
  if new.status = 'approved' and new.published_at is not null
     and (tg_op = 'INSERT' or old.status is distinct from 'approved' or old.published_at is null) then
    select p.author_id into v_author from private.study_posts p where p.id = new.post_id;
    if v_author is not null and v_author <> new.author_id then perform private.queue_push(v_author); end if;
  end if;
  return null;
end $$;
create trigger push_on_reply after insert or update on private.study_replies
  for each row execute function private.push_on_reply();

create function private.push_on_case_update() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_reporter uuid;
begin
  if new.status <> 'submitted' then
    select rep.reporter_id into v_reporter
    from public.cases c join public.reports rep on rep.id = c.report_id where c.id = new.case_id;
    perform private.queue_push(v_reporter);
  end if;
  return null;
end $$;
create trigger push_on_case_update after insert on private.case_student_updates
  for each row execute function private.push_on_case_update();

-- Student: turn this device on. A device used by another account before moves to the signed-in student.
-- At most 5 devices per student; the oldest is dropped.
create function public.save_push_subscription(p_endpoint text, p_p256dh text, p_auth text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.require_role('student'); v_id uuid;
begin
  if p_endpoint is null or p_endpoint !~ '^https://' or char_length(p_endpoint) > 1000
     or p_p256dh is null or p_p256dh !~ '^[A-Za-z0-9_-]+=*$' or char_length(p_p256dh) not between 40 and 200
     or p_auth is null or p_auth !~ '^[A-Za-z0-9_-]+=*$' or char_length(p_auth) not between 10 and 100 then
    raise exception 'Invalid subscription' using errcode = '22023';
  end if;
  insert into private.push_subscriptions (user_id, endpoint, p256dh, auth)
  values (v_uid, p_endpoint, p_p256dh, p_auth)
  on conflict (endpoint) do update set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth, created_at = now()
  returning id into v_id;
  delete from private.push_subscriptions s
  where s.user_id = v_uid and s.id not in (
    select k.id from private.push_subscriptions k where k.user_id = v_uid order by k.created_at desc limit 5);
  return v_id;
end $$;

-- Own devices only: one by endpoint or id (this device), or all of them (sign out everywhere).
create function public.delete_push_subscription(p_endpoint text default null, p_id uuid default null, p_all boolean default false)
returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid());
begin
  if v_uid is null then raise exception 'Not authorized' using errcode = '42501'; end if;
  delete from private.push_subscriptions s
  where s.user_id = v_uid and (p_all or s.endpoint = p_endpoint or s.id = p_id);
end $$;

-- Server sender (service role only): takes up to p_limit queued students and returns their devices.
create function public.svc_take_push_batch(p_limit integer default 50)
returns table (user_id uuid, endpoint text, p256dh text, auth text)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
begin
  return query
  with taken as (
    delete from private.push_outbox o
    where o.user_id in (select q.user_id from private.push_outbox q order by q.queued_at
                        limit least(greatest(coalesce(p_limit, 50), 1), 200) for update skip locked)
    returning o.user_id
  ), sent as (
    update private.push_subscriptions s set last_sent_at = now()
    from taken t where s.user_id = t.user_id
    returning s.user_id, s.endpoint, s.p256dh, s.auth
  )
  select sent.user_id, sent.endpoint, sent.p256dh, sent.auth from sent;
end $$;

create function public.svc_drop_push_subscription(p_endpoint text) returns void
language sql security definer set search_path = '' as $$
  delete from private.push_subscriptions s where s.endpoint = p_endpoint
$$;

revoke all on function private.queue_push(uuid), private.push_on_story(), private.push_on_support(),
  private.push_on_response(), private.push_on_post(), private.push_on_reply(), private.push_on_case_update()
  from public, anon, authenticated;
revoke all on function public.save_push_subscription(text, text, text), public.delete_push_subscription(text, uuid, boolean),
  public.svc_take_push_batch(integer), public.svc_drop_push_subscription(text) from public, anon, authenticated;
grant execute on function public.save_push_subscription(text, text, text), public.delete_push_subscription(text, uuid, boolean)
  to authenticated;
grant execute on function public.svc_take_push_batch(integer), public.svc_drop_push_subscription(text) to service_role;
