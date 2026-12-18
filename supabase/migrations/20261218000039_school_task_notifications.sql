-- Kabar for school tasks and programs: SD, SMP and SMA students in a verified school see a new
-- class task or school program in Kabar (bell count included) and get a push on devices they turned on.
-- Only students with an active membership in that class (tasks) or school and level (programs).

-- 1. Events: same as migration 30, plus two school sources.
-- kind: ... | class_task | school_program
create or replace function private.student_events(p_uid uuid)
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
  union all
  -- Tasks for the student's own class, while they are still shown in Sekolahku.
  select 'sekolah', 'class_task', t.id, t.title, t.created_at
  from private.student_school(p_uid) v join private.class_tasks t on t.class_id = v.class_id
  where v.school_id is not null and t.archived_at is null and t.due_on >= current_date - 7
  union all
  -- Programs for the student's school and level that have not ended.
  select 'sekolah', 'school_program', p.id, p.title, p.created_at
  from private.student_school(p_uid) v join private.school_programs p on p.school_id = v.school_id
  where v.school_id is not null and p.archived_at is null and (p.level is null or p.level = v.level)
    and (p.ends_on is null or p.ends_on >= current_date)
$$;

-- 2. Push: queue every student who would see the new item (queue_push skips those without a device).
create or replace function private.push_on_class_task() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.queue_push(a) from private.active_memberships_in_class(new.class_id) a;
  return null;
end $$;
create trigger push_on_class_task after insert on private.class_tasks
  for each row execute function private.push_on_class_task();

create or replace function private.push_on_school_program() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.queue_push(m.account_id) from private.student_memberships m
  where m.school_id = new.school_id and m.status = 'active'
    and m.starts_on <= current_date and (m.ends_on is null or m.ends_on >= current_date)
    and (new.level is null or m.level = new.level);
  return null;
end $$;
create trigger push_on_school_program after insert on private.school_programs
  for each row execute function private.push_on_school_program();

revoke all on function private.student_events(uuid), private.push_on_class_task(), private.push_on_school_program()
  from public, anon, authenticated;
