-- UNVERIFIED. Fictional demo prototype only. Additive; no Safe Space function or table is changed.
-- Study Circle: moderated study questions and answers for grades 7-12. No direct messages, no counts,
-- no real names. Every post and reply is read by a human moderator before it becomes visible.

create table private.study_posts (
  id uuid primary key default pg_catalog.gen_random_uuid(),
  author_id uuid not null references auth.users(id),
  topic text not null check (topic in ('matematika', 'bahasa_indonesia', 'ipa', 'ips', 'bahasa_inggris')),
  body text not null check (length(trim(body)) between 1 and 2000),
  alias text not null check (length(alias) between 3 and 60),
  status text not null default 'pending_review' check (status in ('pending_review', 'needs_revision', 'published', 'rejected')),
  revision_message text check (revision_message is null or length(revision_message) <= 500),
  created_at timestamptz not null default now(),
  published_at timestamptz,
  updated_at timestamptz not null default now()
);
create table private.study_replies (
  id uuid primary key default pg_catalog.gen_random_uuid(),
  post_id uuid not null references private.study_posts(id),
  author_id uuid not null references auth.users(id),
  body text not null check (length(trim(body)) between 1 and 1000),
  status text not null default 'pending_review' check (status in ('pending_review', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  published_at timestamptz
);
alter table private.study_posts enable row level security;
alter table private.study_replies enable row level security;
revoke all on private.study_posts, private.study_replies from public, anon, authenticated;

create function private.require_studier() returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare v_uid uuid := private.require_role('student');
begin
  if not private.can_socialize() then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  return v_uid;
end $$;

create function public.submit_study_post(p_topic text, p_body text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_studier(); v_id uuid;
  v_adj text[] := array['Bintang', 'Awan', 'Pelangi', 'Embun', 'Senja', 'Fajar', 'Samudra', 'Rimba'];
  v_col text[] := array['Biru', 'Hijau', 'Jingga', 'Perak', 'Lembut', 'Berani', 'Tenang', 'Cerah'];
begin
  if p_topic is null or p_topic not in ('matematika', 'bahasa_indonesia', 'ipa', 'ips', 'bahasa_inggris') then
    raise exception 'Invalid topic' using errcode = '22023';
  end if;
  if coalesce(length(trim(p_body)), 0) not between 1 and 2000 then
    raise exception 'Invalid body' using errcode = '22023';
  end if;
  insert into private.study_posts (author_id, topic, body, alias) values (v_uid, p_topic, trim(p_body),
    v_adj[1 + floor(random() * 8)::integer] || ' ' || v_col[1 + floor(random() * 8)::integer] || ' ' || (1000 + floor(random() * 9000))::integer)
  returning id into v_id;
  perform private.audit('study_post_submitted', 'study_post', v_id, jsonb_build_object('topic', p_topic));
  return v_id;
end $$;

create function public.resubmit_study_post(p_post_id uuid, p_body text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.require_studier();
begin
  if coalesce(length(trim(p_body)), 0) not between 1 and 2000 then
    raise exception 'Invalid body' using errcode = '22023';
  end if;
  update private.study_posts set body = trim(p_body), status = 'pending_review', revision_message = null, updated_at = now()
  where id = p_post_id and author_id = v_uid and status = 'needs_revision';
  if not found then
    raise exception 'Post not revisable' using errcode = '22023';
  end if;
  perform private.audit('study_post_resubmitted', 'study_post', p_post_id);
end $$;

create function public.my_study_posts()
returns table (id uuid, topic text, status text, revision_message text, created_at timestamptz)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare v_uid uuid := private.require_studier();
begin
  return query select p.id, p.topic, p.status, p.revision_message, p.created_at
  from private.study_posts p where p.author_id = v_uid order by p.created_at desc, p.id;
end $$;

-- Only published posts; alias, topic, text and time. No author, no counts.
create function public.list_study_posts(p_topic text default null)
returns table (id uuid, alias text, topic text, body text, published_at timestamptz)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare v_uid uuid := private.require_studier();
begin
  if p_topic is not null and p_topic not in ('matematika', 'bahasa_indonesia', 'ipa', 'ips', 'bahasa_inggris') then
    raise exception 'Invalid topic' using errcode = '22023';
  end if;
  return query select p.id, p.alias, p.topic, p.body, p.published_at
  from private.study_posts p
  where p.status = 'published' and (p_topic is null or p.topic = p_topic)
  order by p.published_at desc, p.id;
end $$;

create function public.submit_study_reply(p_post_id uuid, p_body text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.require_studier(); v_id uuid;
begin
  if coalesce(length(trim(p_body)), 0) not between 1 and 1000 then
    raise exception 'Invalid body' using errcode = '22023';
  end if;
  if not exists (select 1 from private.study_posts p where p.id = p_post_id and p.status = 'published') then
    raise exception 'Post not available' using errcode = '22023';
  end if;
  insert into private.study_replies (post_id, author_id, body) values (p_post_id, v_uid, trim(p_body)) returning id into v_id;
  perform private.audit('study_reply_submitted', 'study_reply', v_id);
  return v_id;
end $$;

create function public.list_study_replies(p_post_id uuid)
returns table (id uuid, body text, published_at timestamptz)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare v_uid uuid := private.require_studier();
begin
  return query select r.id, r.body, r.published_at
  from private.study_replies r join private.study_posts p on p.id = r.post_id
  where r.post_id = p_post_id and r.status = 'approved' and p.status = 'published'
  order by r.published_at, r.id;
end $$;

-- Moderators see content only: no author, no reports, no cases.
create function public.study_moderation_queue()
returns table (kind text, item_id uuid, post_id uuid, topic text, body text, status text, created_at timestamptz)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare v_uid uuid := private.require_role('moderator');
begin
  return query select q.kind, q.item_id, q.post_id, q.topic, q.body, q.status, q.created_at from (
    select 'post'::text as kind, p.id as item_id, p.id as post_id, p.topic, p.body, p.status, p.created_at
    from private.study_posts p where p.status = 'pending_review'
    union all
    select 'reply'::text, r.id, r.post_id, null::text, r.body, r.status, r.created_at
    from private.study_replies r where r.status = 'pending_review'
  ) q order by q.created_at, q.item_id;
end $$;

create function public.moderate_study_post(p_post_id uuid, p_decision text, p_message text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_role('moderator'); v_author uuid; v_state text; v_to text;
  v_msg text := nullif(trim(coalesce(p_message, '')), '');
begin
  if p_decision is null or p_decision not in ('publish', 'request_revision', 'reject') then
    raise exception 'Invalid decision' using errcode = '22023';
  end if;
  if v_msg is not null and length(v_msg) > 500 then
    raise exception 'Invalid student message' using errcode = '22023';
  end if;
  if p_decision = 'request_revision' and v_msg is null then
    raise exception 'Revision explanation required' using errcode = '22023';
  end if;
  select p.author_id, p.status into v_author, v_state from private.study_posts p where p.id = p_post_id for update;
  if not found then
    raise exception 'Post not found' using errcode = '22023';
  end if;
  if v_author = v_uid then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if v_state <> 'pending_review' then
    raise exception 'Invalid post transition' using errcode = '22023';
  end if;
  v_to := case p_decision when 'publish' then 'published' when 'request_revision' then 'needs_revision' else 'rejected' end;
  update private.study_posts set status = v_to, updated_at = now(),
    revision_message = case when v_to in ('needs_revision', 'rejected') then v_msg else null end,
    published_at = case when v_to = 'published' then now() else published_at end
  where id = p_post_id;
  perform private.audit('study_post_moderated', 'study_post', p_post_id, jsonb_build_object('decision', p_decision));
end $$;

create function public.moderate_study_reply(p_reply_id uuid, p_decision text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.require_role('moderator');
begin
  if p_decision is null or p_decision not in ('approve', 'reject') then
    raise exception 'Invalid decision' using errcode = '22023';
  end if;
  update private.study_replies r
  set status = case p_decision when 'approve' then 'approved' else 'rejected' end,
      published_at = case p_decision when 'approve' then now() else null end
  where r.id = p_reply_id and r.status = 'pending_review' and r.author_id <> v_uid;
  if not found then
    raise exception 'Reply not pending' using errcode = '22023';
  end if;
  perform private.audit('study_reply_moderated', 'study_reply', p_reply_id, jsonb_build_object('decision', p_decision));
end $$;

revoke all on function private.require_studier() from public, anon, authenticated;
revoke all on function public.submit_study_post(text, text), public.resubmit_study_post(uuid, text), public.my_study_posts(),
  public.list_study_posts(text), public.submit_study_reply(uuid, text), public.list_study_replies(uuid),
  public.study_moderation_queue(), public.moderate_study_post(uuid, text, text), public.moderate_study_reply(uuid, text)
  from public, anon, authenticated;
grant execute on function public.submit_study_post(text, text), public.resubmit_study_post(uuid, text), public.my_study_posts(),
  public.list_study_posts(text), public.submit_study_reply(uuid, text), public.list_study_replies(uuid),
  public.study_moderation_queue(), public.moderate_study_post(uuid, text, text), public.moderate_study_reply(uuid, text)
  to authenticated;
