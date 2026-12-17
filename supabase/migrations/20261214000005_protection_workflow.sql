-- UNVERIFIED, fictional demo prototype. Additive: no data table is dropped, no row is deleted.
-- Every client path is a SECURITY DEFINER function with search_path = '' and explicit auth.uid()
-- plus trusted-role checks. New tables have RLS enabled and NO policies and NO client grants.
-- Trusted provisioning (memberships, affiliations, demo flags, assignments) is done by a
-- privileged operator outside client sessions; see docs/protection-workflow.md.

-- ---------------------------------------------------------------------------------------------
-- 0. Roles: add trusted 'intake'. Only the role CHECK constraint is replaced; rows are untouched.
-- ---------------------------------------------------------------------------------------------
do $do$
declare c record;
begin
  for c in select conname from pg_constraint
           where conrelid = 'private.memberships'::regclass and contype = 'c' loop
    execute format('alter table private.memberships drop constraint %I', c.conname);
  end loop;
end $do$;
alter table private.memberships add constraint memberships_role_check
  check (role in ('student', 'moderator', 'school', 'independent', 'intake'));

-- ---------------------------------------------------------------------------------------------
-- 1. Demo isolation, audit
-- ---------------------------------------------------------------------------------------------
create table if not exists private.application_settings (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);
-- Fail closed: operator must set demo_mode = 'true' on a disposable demo project.
insert into private.application_settings (key, value) values ('demo_mode', 'false')
  on conflict (key) do nothing;

create table if not exists private.demo_accounts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  is_demo boolean not null default true
);

create table if not exists private.audit_log (
  id bigint generated always as identity primary key,
  occurred_at timestamptz not null default now(),
  actor_id uuid, -- deliberately no FK: the log must outlive users
  action text not null,
  entity text not null,
  entity_id uuid,
  detail jsonb not null default '{}'::jsonb check (length(detail::text) <= 500)
);

create or replace function private.append_only() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'Append-only table: %', tg_table_name using errcode = '42501';
end $$;

drop trigger if exists audit_log_no_change on private.audit_log;
create trigger audit_log_no_change before update or delete on private.audit_log
  for each row execute function private.append_only();
drop trigger if exists audit_log_no_truncate on private.audit_log;
create trigger audit_log_no_truncate before truncate on private.audit_log
  for each statement execute function private.append_only();
revoke update, delete, truncate on private.audit_log from public, anon, authenticated;

-- Only codes and ids are logged; never free text.
create or replace function private.audit(p_action text, p_entity text, p_entity_id uuid,
  p_detail jsonb default '{}'::jsonb) returns void
language sql security definer set search_path = '' as $$
  insert into private.audit_log (actor_id, action, entity, entity_id, detail)
  values ((select auth.uid()), p_action, p_entity, p_entity_id, p_detail)
$$;

create or replace function private.user_has_role(p_user uuid, p_role text) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_user is not null and exists (
    select 1 from private.memberships m where m.user_id = p_user and m.role = p_role)
$$;

-- Refuses unless demo_mode is on AND the caller is flagged is_demo in a trusted table.
create or replace function private.require_demo() returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid());
begin
  if v_uid is null then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if coalesce((select s.value from private.application_settings s where s.key = 'demo_mode'), 'false') <> 'true'
     or not exists (select 1 from private.demo_accounts d where d.user_id = v_uid and d.is_demo) then
    raise exception 'Demo mode required' using errcode = '42501';
  end if;
  return v_uid;
end $$;

create or replace function private.require_role(p_role text) returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare v_uid uuid := private.require_demo();
begin
  if not private.user_has_role(v_uid, p_role) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  return v_uid;
end $$;

create or replace function private.require_gov(p_supervisor boolean default false) returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare v_uid uuid := private.require_demo();
begin
  if not exists (select 1 from private.government_memberships g where g.user_id = v_uid)
     or (p_supervisor and not exists (
       select 1 from private.government_roles r where r.user_id = v_uid and r.is_supervisor)) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  return v_uid;
end $$;

-- ---------------------------------------------------------------------------------------------
-- 2. Safe Space tables. public.stories is reused; its state check is widened (legacy 'pending'
--    kept so old rows stay valid; legacy rows are never readable: only 'published' is listed).
-- ---------------------------------------------------------------------------------------------
do $do$
declare c record;
begin
  for c in select conname from pg_constraint
           where conrelid = 'public.stories'::regclass and contype = 'c'
             and pg_get_constraintdef(oid) like '%state%' loop
    execute format('alter table public.stories drop constraint %I', c.conname);
  end loop;
end $do$;
alter table public.stories
  add column if not exists category text,
  add column if not exists revision_message text,  -- student-visible explanation only
  add column if not exists published_at timestamptz,
  add column if not exists updated_at timestamptz not null default now();
alter table public.stories alter column state set default 'pending_review';
alter table public.stories add constraint stories_state_check check (state in
  ('pending', 'draft', 'pending_review', 'needs_revision', 'approved', 'published', 'rejected', 'archived'));
alter table public.stories drop constraint if exists stories_category_check;
alter table public.stories add constraint stories_category_check check (category is null or category in
  ('pertemanan', 'bullying', 'cyberbullying', 'kehidupan_sekolah', 'tekanan_akademik', 'dukungan', 'cerita_positif'));
alter table public.stories drop constraint if exists stories_revision_message_check;
alter table public.stories add constraint stories_revision_message_check
  check (revision_message is null or length(revision_message) <= 1000);
-- Remove legacy direct-access policies (grants were already revoked; functions are the only path).
drop policy if exists story_read on public.stories;
drop policy if exists story_submit on public.stories;
revoke all on public.stories from public, anon, authenticated;

create table if not exists private.story_aliases (
  story_id uuid primary key references public.stories(id) on delete cascade,
  alias text not null check (length(alias) between 3 and 60)
);
create table if not exists private.story_moderation_notes (
  id bigint generated always as identity primary key,
  story_id uuid not null references public.stories(id) on delete cascade,
  moderator_id uuid not null references auth.users(id),
  note text not null check (length(trim(note)) between 1 and 1000),
  created_at timestamptz not null default now()
);
create table if not exists private.story_supports (
  story_id uuid not null references public.stories(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  support_key text not null check (support_key in
    ('aku_mendukungmu', 'terima_kasih_sudah_bercerita', 'kamu_tidak_sendiri')),
  created_at timestamptz not null default now(),
  primary key (story_id, user_id)
);
create table if not exists private.story_responses (
  id uuid primary key default pg_catalog.gen_random_uuid(),
  story_id uuid not null references public.stories(id) on delete cascade,
  author_id uuid not null references auth.users(id),
  body text not null check (length(trim(body)) between 1 and 1000),
  status text not null default 'pending_review' check (status in ('pending_review', 'approved', 'rejected')),
  published_at timestamptz,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------------------------
-- 3. Report and case lifecycle tables. public.reports / public.cases are extended in place.
--    Legacy cases.status / case_history stay untouched (legacy functions remain revoked);
--    the new lifecycle lives in workflow_status and private.case_status_history.
-- ---------------------------------------------------------------------------------------------
create sequence if not exists private.case_reference_seq;

alter table public.reports
  add column if not exists category text,
  add column if not exists needs_immediate_help boolean not null default false,
  add column if not exists contact_preference text,
  add column if not exists involves_school_staff boolean not null default false;
alter table public.reports drop constraint if exists reports_category_check;
alter table public.reports add constraint reports_category_check check (category is null or category in
  ('bullying_verbal', 'bullying_fisik', 'cyberbullying', 'pengucilan_sosial', 'intimidasi',
   'merasa_tidak_aman', 'lainnya'));
alter table public.reports drop constraint if exists reports_contact_preference_check;
alter table public.reports add constraint reports_contact_preference_check check (contact_preference is null
  or contact_preference in ('aplikasi_saja', 'jangan_hubungi_dulu', 'wali_terpercaya'));

alter table public.cases
  add column if not exists case_reference text unique,
  add column if not exists workflow_status text not null default 'submitted',
  add column if not exists risk_level text not null default 'pending_assessment',
  add column if not exists updated_at timestamptz not null default now();
alter table public.cases drop constraint if exists cases_workflow_status_check;
alter table public.cases add constraint cases_workflow_status_check check (workflow_status in
  ('submitted', 'received', 'under_assessment', 'action_required', 'referred', 'in_progress',
   'follow_up', 'closed', 'reopened'));
alter table public.cases drop constraint if exists cases_risk_level_check;
alter table public.cases add constraint cases_risk_level_check check (risk_level in
  ('pending_assessment', 'low', 'medium', 'high', 'critical'));
-- Independent cases of reporters without a single known institution may have no institution_id;
-- conflict checks still run against the reporter's affiliations. School assignments still need one.
alter table public.cases drop constraint if exists assigned_case_has_institution;
alter table public.cases drop constraint if exists assigned_case_has_institution_v2;
alter table public.cases add constraint assigned_case_has_institution_v2
  check (assigned_to is null or route = 'independent' or institution_id is not null) not valid;

create table if not exists private.case_transitions (
  from_status text not null,
  to_status text not null,
  primary key (from_status, to_status)
);
insert into private.case_transitions (from_status, to_status) values
  ('submitted', 'received'),
  ('received', 'under_assessment'),
  ('under_assessment', 'action_required'), ('under_assessment', 'referred'),
  ('under_assessment', 'in_progress'), ('under_assessment', 'closed'),
  ('action_required', 'under_assessment'), ('action_required', 'in_progress'),
  ('action_required', 'referred'), ('action_required', 'closed'),
  ('referred', 'under_assessment'), ('referred', 'in_progress'),
  ('referred', 'follow_up'), ('referred', 'closed'),
  ('in_progress', 'action_required'), ('in_progress', 'referred'),
  ('in_progress', 'follow_up'), ('in_progress', 'closed'),
  ('follow_up', 'in_progress'), ('follow_up', 'closed'),
  ('closed', 'reopened'),
  ('reopened', 'under_assessment'), ('reopened', 'in_progress'),
  ('reopened', 'referred'), ('reopened', 'closed')
  on conflict do nothing;

-- Student-visible updates. Nothing internal and no actor identity is ever stored here.
create table if not exists private.case_student_updates (
  id bigint generated always as identity primary key,
  case_id uuid not null references public.cases(id),
  status text not null,
  message text not null check (length(trim(message)) between 1 and 500),
  created_at timestamptz not null default now()
);
-- Internal notes: never returned to students.
create table if not exists private.case_internal_notes (
  id bigint generated always as identity primary key,
  case_id uuid not null references public.cases(id),
  author_id uuid not null references auth.users(id),
  author_role text not null,
  note text not null check (length(trim(note)) between 1 and 2000),
  created_at timestamptz not null default now()
);
create table if not exists private.case_status_history (
  id bigint generated always as identity primary key,
  case_id uuid not null references public.cases(id),
  previous_status text,
  new_status text not null,
  actor_id uuid references auth.users(id),
  actor_role text not null,
  internal_reason text,
  student_update_id bigint references private.case_student_updates(id),
  created_at timestamptz not null default now()
);
drop trigger if exists case_status_history_no_change on private.case_status_history;
create trigger case_status_history_no_change before update or delete on private.case_status_history
  for each row execute function private.append_only();
revoke update, delete on private.case_status_history from public, anon, authenticated;

-- Explicit, confirmed transfer only: a snapshot of the student's OWN story.
create table if not exists private.case_attached_stories (
  case_id uuid primary key references public.cases(id),
  story_id uuid not null references public.stories(id),
  body_snapshot text not null,
  transferred_at timestamptz not null default now()
);

create table if not exists private.government_roles (
  user_id uuid primary key references private.government_memberships(user_id) on delete cascade,
  is_supervisor boolean not null default false
);
create table if not exists private.case_referrals (
  id uuid primary key default pg_catalog.gen_random_uuid(),
  case_id uuid not null unique references public.cases(id),
  referred_by uuid not null references auth.users(id),
  reason text not null check (length(trim(reason)) between 10 and 1000),
  assigned_officer uuid references private.government_memberships(user_id),
  assigned_by uuid references auth.users(id),
  assigned_at timestamptz,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------------------------
-- 10. RLS on every new table, no policies, no client grants. Functions are the only path.
-- ---------------------------------------------------------------------------------------------
do $do$
declare t text;
begin
  foreach t in array array[
    'private.application_settings', 'private.demo_accounts', 'private.audit_log',
    'private.story_aliases', 'private.story_moderation_notes', 'private.story_supports',
    'private.story_responses', 'private.case_transitions', 'private.case_student_updates',
    'private.case_internal_notes', 'private.case_status_history', 'private.case_attached_stories',
    'private.government_roles', 'private.case_referrals'] loop
    execute format('alter table %s enable row level security', t);
    execute format('revoke all on %s from public, anon, authenticated', t);
    execute format('comment on table %s is %L', t,
      'RLS aktif tanpa kebijakan dan tanpa hak klien: akses hanya lewat fungsi SECURITY DEFINER yang memeriksa auth.uid() dan peran tepercaya.');
  end loop;
end $do$;
revoke all on sequence private.case_reference_seq from public, anon, authenticated;

-- ---------------------------------------------------------------------------------------------
-- 4. Authorization helpers (re-evaluated on every call; fail closed)
-- ---------------------------------------------------------------------------------------------
-- Conflict of interest for an officer on a case: reporter, affiliated with the case institution,
-- sharing any institution with the reporter, or holding a school role. Missing case => conflict.
create or replace function private.officer_conflict(p_case_id uuid, p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select r.reporter_id = p_user
      or exists (
        select 1 from private.institution_affiliations a
        where a.user_id = p_user and (
          a.institution_id = c.institution_id
          or exists (select 1 from private.institution_affiliations ra
                     where ra.user_id = r.reporter_id and ra.institution_id = a.institution_id)))
      or private.user_has_role(p_user, 'school')
    from public.cases c join public.reports r on r.id = c.report_id
    where c.id = p_case_id
  ), true)
$$;

create or replace function private.is_school_assignee(p_case_id uuid, p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_user is not null and exists (
    select 1 from public.cases c join public.reports r on r.id = c.report_id
    where c.id = p_case_id and c.route = 'school' and c.assigned_to = p_user
      and c.institution_id is not null and r.reporter_id <> p_user
      and private.user_has_role(p_user, 'school')
      and exists (select 1 from private.institution_affiliations a
                  where a.user_id = p_user and a.institution_id = c.institution_id))
$$;

create or replace function private.is_independent_assignee(p_case_id uuid, p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_user is not null and exists (
    select 1 from public.cases c
    where c.id = p_case_id and c.route = 'independent' and c.assigned_to = p_user
      and private.user_has_role(p_user, 'independent')
      and exists (select 1 from private.independent_clearances cl
                  where cl.case_id = c.id and cl.user_id = p_user)
      and not private.officer_conflict(c.id, p_user))
$$;

create or replace function private.is_gov_assignee(p_case_id uuid, p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_user is not null and exists (
    select 1 from private.case_referrals rf
    where rf.case_id = p_case_id and rf.assigned_officer = p_user
      and exists (select 1 from private.government_memberships g where g.user_id = p_user)
      and not private.officer_conflict(p_case_id, p_user))
$$;

create or replace function private.case_actor_role(p_case_id uuid, p_user uuid) returns text
language sql stable security definer set search_path = '' as $$
  select case
    when private.is_school_assignee(p_case_id, p_user) then 'school'
    when private.is_independent_assignee(p_case_id, p_user) then 'independent'
    when private.is_gov_assignee(p_case_id, p_user) then 'government'
    when private.user_has_role(p_user, 'intake')
         and not private.officer_conflict(p_case_id, p_user) then 'intake'
  end
$$;

-- Central lifecycle engine. Callers must already have authorized the actor.
create or replace function private.transition_case(p_case_id uuid, p_to text, p_role text,
  p_internal_reason text, p_student_message text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_from text;
  v_upd bigint;
begin
  select c.workflow_status into v_from from public.cases c where c.id = p_case_id for update;
  if not found then
    raise exception 'Case not found' using errcode = 'P0002';
  end if;
  if not exists (select 1 from private.case_transitions t where t.from_status = v_from and t.to_status = p_to)
     or (v_from = 'submitted' and p_role <> 'intake') then
    raise exception 'Invalid status transition' using errcode = '22023';
  end if;
  if p_to in ('closed', 'reopened') and coalesce(length(trim(p_internal_reason)), 0) < 5 then
    raise exception 'Closure reason required' using errcode = '22023';
  end if;
  if p_student_message is not null and coalesce(length(trim(p_student_message)), 0) not between 1 and 500 then
    raise exception 'Invalid student update' using errcode = '22023';
  end if;
  update public.cases set workflow_status = p_to, updated_at = now() where id = p_case_id;
  if p_student_message is not null then
    insert into private.case_student_updates (case_id, status, message)
    values (p_case_id, p_to, trim(p_student_message)) returning id into v_upd;
  end if;
  insert into private.case_status_history
    (case_id, previous_status, new_status, actor_id, actor_role, internal_reason, student_update_id)
  values (p_case_id, v_from, p_to, (select auth.uid()), p_role, nullif(trim(p_internal_reason), ''), v_upd);
  perform private.audit('case_status_changed', 'case', p_case_id,
    jsonb_build_object('from', v_from, 'to', p_to, 'role', p_role));
end $$;

-- ---------------------------------------------------------------------------------------------
-- 5. Safe Space functions
-- ---------------------------------------------------------------------------------------------
create or replace function public.submit_story(p_category text, p_body text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_role('student');
  v_id uuid;
  v_adj text[] := array['Bintang', 'Awan', 'Pelangi', 'Embun', 'Senja', 'Fajar', 'Samudra', 'Rimba'];
  v_col text[] := array['Biru', 'Hijau', 'Jingga', 'Perak', 'Lembut', 'Berani', 'Tenang', 'Cerah'];
begin
  if not private.can_socialize() then  -- age >= 13 AND grade 7-12, from trusted profile
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if p_category is null or p_category not in ('pertemanan', 'bullying', 'cyberbullying',
       'kehidupan_sekolah', 'tekanan_akademik', 'dukungan', 'cerita_positif') then
    raise exception 'Invalid category' using errcode = '22023';
  end if;
  if coalesce(length(trim(p_body)), 0) not between 1 and 3000 then
    raise exception 'Invalid body' using errcode = '22023';
  end if;
  insert into public.stories (author_id, body, state, category)
  values (v_uid, trim(p_body), 'pending_review', p_category) returning id into v_id;
  -- Random per-story alias: never derived from the author and never links two stories.
  insert into private.story_aliases (story_id, alias) values (v_id,
    v_adj[1 + floor(random() * 8)::integer] || ' ' || v_col[1 + floor(random() * 8)::integer]
    || ' ' || (1000 + floor(random() * 9000))::integer);
  perform private.audit('story_submitted', 'story', v_id, jsonb_build_object('category', p_category));
  return v_id;
end $$;

create or replace function public.resubmit_story(p_story_id uuid, p_body text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.require_role('student');
begin
  if not private.can_socialize() then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if coalesce(length(trim(p_body)), 0) not between 1 and 3000 then
    raise exception 'Invalid body' using errcode = '22023';
  end if;
  update public.stories set body = trim(p_body), state = 'pending_review', revision_message = null,
    updated_at = now()
  where id = p_story_id and author_id = v_uid and state = 'needs_revision';
  if not found then
    raise exception 'Story not revisable' using errcode = '22023';
  end if;
  perform private.audit('story_resubmitted', 'story', p_story_id);
end $$;

create or replace function public.my_stories()
returns table (id uuid, category text, status text, revision_message text,
               created_at timestamptz, updated_at timestamptz)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare v_uid uuid := private.require_role('student');
begin
  return query
    select s.id, s.category, s.state, s.revision_message, s.created_at, s.updated_at
    from public.stories s where s.author_id = v_uid order by s.created_at desc;
end $$;

-- Exactly: id, alias, category, body, published_at. No author, school, counts or supports.
create or replace function public.list_published_stories()
returns table (id uuid, alias text, category text, body text, published_at timestamptz)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare v_uid uuid := private.require_role('student');
begin
  if not private.can_socialize() then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  return query
    select s.id, a.alias, s.category, s.body, s.published_at
    from public.stories s join private.story_aliases a on a.story_id = s.id
    where s.state = 'published' order by s.published_at desc, s.id;
end $$;

-- Write-only for the client: the response carries no counts.
create or replace function public.add_story_support(p_story_id uuid, p_support text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.require_role('student');
begin
  if not private.can_socialize() then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if p_support is null or p_support not in
     ('aku_mendukungmu', 'terima_kasih_sudah_bercerita', 'kamu_tidak_sendiri') then
    raise exception 'Invalid support' using errcode = '22023';
  end if;
  if not exists (select 1 from public.stories s where s.id = p_story_id and s.state = 'published') then
    raise exception 'Story not available' using errcode = '22023';
  end if;
  insert into private.story_supports (story_id, user_id, support_key) values (p_story_id, v_uid, p_support)
  on conflict (story_id, user_id) do update set support_key = excluded.support_key;
  perform private.audit('story_support', 'story', p_story_id);
end $$;

create or replace function public.submit_response(p_story_id uuid, p_body text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.require_role('student'); v_id uuid;
begin
  if not private.can_socialize() then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if coalesce(length(trim(p_body)), 0) not between 1 and 1000 then
    raise exception 'Invalid body' using errcode = '22023';
  end if;
  if not exists (select 1 from public.stories s where s.id = p_story_id and s.state = 'published') then
    raise exception 'Story not available' using errcode = '22023';
  end if;
  insert into private.story_responses (story_id, author_id, body) values (p_story_id, v_uid, trim(p_body))
  returning id into v_id;
  perform private.audit('response_submitted', 'response', v_id);
  return v_id;
end $$;

create or replace function public.list_published_responses(p_story_id uuid)
returns table (id uuid, body text, published_at timestamptz)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare v_uid uuid := private.require_role('student');
begin
  if not private.can_socialize() then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  return query
    select r.id, r.body, r.published_at
    from private.story_responses r join public.stories s on s.id = r.story_id
    where r.story_id = p_story_id and r.status = 'approved' and s.state = 'published'
    order by r.published_at, r.id;
end $$;

-- Moderators see content only: no author id, no reports, no cases.
create or replace function public.moderation_queue()
returns table (kind text, item_id uuid, story_id uuid, category text, body text, status text,
               created_at timestamptz)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare v_uid uuid := private.require_role('moderator');
begin
  return query
    select q.kind, q.item_id, q.story_id, q.category, q.body, q.status, q.created_at from (
      select 'story'::text as kind, s.id as item_id, s.id as story_id, s.category, s.body,
             s.state as status, s.created_at
      from public.stories s where s.state in ('pending_review', 'approved')
      union all
      select 'response'::text, r.id, r.story_id, null::text, r.body, r.status, r.created_at
      from private.story_responses r where r.status = 'pending_review'
    ) q order by q.created_at, q.item_id;
end $$;

create or replace function public.moderate_story(p_story_id uuid, p_decision text, p_student_message text)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_role('moderator');
  v_state text; v_author uuid; v_to text; v_ok boolean;
  v_msg text := nullif(trim(coalesce(p_student_message, '')), '');
begin
  if p_decision is null or p_decision not in ('approve', 'publish', 'request_revision', 'reject', 'archive') then
    raise exception 'Invalid decision' using errcode = '22023';
  end if;
  if v_msg is not null and length(v_msg) > 1000 then
    raise exception 'Invalid student message' using errcode = '22023';
  end if;
  if p_decision = 'request_revision' and v_msg is null then
    raise exception 'Revision explanation required' using errcode = '22023';
  end if;
  select s.state, s.author_id into v_state, v_author from public.stories s where s.id = p_story_id for update;
  if not found then
    raise exception 'Story not found' using errcode = '22023';
  end if;
  if v_author = v_uid then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  v_ok := case
    when p_decision = 'archive' then v_state = 'published'
    when p_decision = 'approve' then v_state = 'pending_review'
    when p_decision in ('publish', 'request_revision') then v_state in ('pending_review', 'approved')
    else v_state in ('pending_review', 'approved', 'needs_revision') end;
  if not v_ok then
    raise exception 'Invalid story transition' using errcode = '22023';
  end if;
  v_to := case p_decision when 'approve' then 'approved' when 'publish' then 'published'
    when 'request_revision' then 'needs_revision' when 'reject' then 'rejected' else 'archived' end;
  update public.stories set state = v_to, updated_at = now(),
    revision_message = case when v_to in ('needs_revision', 'rejected') then v_msg else null end,
    published_at = case when v_to = 'published' then now() else published_at end
  where id = p_story_id;
  perform private.audit('story_moderated', 'story', p_story_id, jsonb_build_object('decision', p_decision));
end $$;

-- Internal moderator note: separate table, never returned to students.
create or replace function public.add_story_internal_note(p_story_id uuid, p_note text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.require_role('moderator');
begin
  if coalesce(length(trim(p_note)), 0) not between 1 and 1000 then
    raise exception 'Invalid note' using errcode = '22023';
  end if;
  if not exists (select 1 from public.stories s where s.id = p_story_id) then
    raise exception 'Story not found' using errcode = '22023';
  end if;
  insert into private.story_moderation_notes (story_id, moderator_id, note)
  values (p_story_id, v_uid, trim(p_note));
  perform private.audit('story_note_added', 'story', p_story_id);
end $$;

create or replace function public.moderate_response(p_response_id uuid, p_decision text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.require_role('moderator');
begin
  if p_decision is null or p_decision not in ('approve', 'reject') then
    raise exception 'Invalid decision' using errcode = '22023';
  end if;
  update private.story_responses r
  set status = case p_decision when 'approve' then 'approved' else 'rejected' end,
      published_at = case p_decision when 'approve' then now() else null end
  where r.id = p_response_id and r.status = 'pending_review' and r.author_id <> v_uid;
  if not found then
    raise exception 'Response not pending' using errcode = '22023';
  end if;
  perform private.audit('response_moderated', 'response', p_response_id,
    jsonb_build_object('decision', p_decision));
end $$;

-- ---------------------------------------------------------------------------------------------
-- 6. Reports (student side). Evidence is never required. Route is computed server-side.
--    Distinct signature (7 args) so it never collides with the revoked legacy submit_report(text,text).
-- ---------------------------------------------------------------------------------------------
create or replace function public.submit_report(
  p_category text, p_description text, p_needs_immediate_help boolean, p_contact_preference text,
  p_involves_school_staff boolean default false, p_story_id uuid default null,
  p_confirm_story_transfer boolean default false)
returns table (report_id uuid, case_reference text)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_uid uuid := private.require_role('student');
  v_n integer; v_inst uuid; v_route text; v_rid uuid; v_cid uuid; v_ref text; v_story text; v_upd bigint;
begin
  if p_category is null or p_category not in ('bullying_verbal', 'bullying_fisik', 'cyberbullying',
       'pengucilan_sosial', 'intimidasi', 'merasa_tidak_aman', 'lainnya') then
    raise exception 'Invalid category' using errcode = '22023';
  end if;
  if coalesce(length(trim(p_description)), 0) not between 1 and 3000 then
    raise exception 'Invalid description' using errcode = '22023';
  end if;
  if p_needs_immediate_help is null
     or p_contact_preference is null
     or p_contact_preference not in ('aplikasi_saja', 'jangan_hubungi_dulu', 'wali_terpercaya') then
    raise exception 'Invalid report options' using errcode = '22023';
  end if;
  if p_story_id is not null then
    -- Never auto-disclose: explicit confirmation and ownership are both required.
    if p_confirm_story_transfer is not true then
      raise exception 'Story transfer requires explicit confirmation' using errcode = '22023';
    end if;
    select s.body into v_story from public.stories s where s.id = p_story_id and s.author_id = v_uid;
    if not found then
      raise exception 'Not authorized' using errcode = '42501';
    end if;
  end if;
  select count(*)::integer, (array_agg(a.institution_id))[1] into v_n, v_inst
  from private.institution_affiliations a where a.user_id = v_uid;
  if v_n <> 1 then v_inst := null; end if;  -- none or ambiguous: no school institution is assumed
  v_route := case when coalesce(p_involves_school_staff, false) or v_n <> 1 then 'independent' else 'school' end;

  insert into public.reports (reporter_id, route, body, category, needs_immediate_help,
                              contact_preference, involves_school_staff)
  values (v_uid, v_route, trim(p_description), p_category, p_needs_immediate_help,
          p_contact_preference, coalesce(p_involves_school_staff, false))
  returning id into v_rid;
  insert into public.cases (report_id, route, institution_id, case_reference)
  values (v_rid, v_route, v_inst,
          'ASG-DEMO-' || lpad(nextval('private.case_reference_seq')::text, 6, '0'))
  returning id, case_reference into v_cid, v_ref;
  if p_story_id is not null then
    insert into private.case_attached_stories (case_id, story_id, body_snapshot) values (v_cid, p_story_id, v_story);
  end if;
  insert into private.case_student_updates (case_id, status, message)
  values (v_cid, 'submitted', 'Laporan tercatat di sistem demonstrasi. Belum ada petugas nyata yang meninjau.')
  returning id into v_upd;
  insert into private.case_status_history (case_id, previous_status, new_status, actor_id, actor_role, student_update_id)
  values (v_cid, null, 'submitted', v_uid, 'student', v_upd);
  perform private.audit('report_submitted', 'case', v_cid,
    jsonb_build_object('route', v_route, 'story_transfer', p_story_id is not null));
  return query select v_rid, v_ref;
end $$;

-- Student view: reference, category, status. No risk level, no assignee, no internal data.
create or replace function public.my_reports()
returns table (report_id uuid, case_reference text, category text, status text,
               created_at timestamptz, updated_at timestamptz)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare v_uid uuid := private.require_role('student');  -- revoked student role => no access
begin
  return query
    select r.id, c.case_reference, r.category, c.workflow_status, r.created_at, c.updated_at
    from public.reports r join public.cases c on c.report_id = r.id
    where r.reporter_id = v_uid and c.case_reference is not null
    order by r.created_at desc, r.id;
end $$;

create or replace function public.my_case_timeline(p_report_id uuid)
returns table (occurred_at timestamptz, status text, message text)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare v_uid uuid := private.require_role('student');
begin
  return query
    select u.created_at, u.status, u.message
    from public.reports r join public.cases c on c.report_id = r.id
    join private.case_student_updates u on u.case_id = c.id
    where r.id = p_report_id and r.reporter_id = v_uid
    order by u.id;
end $$;

-- ---------------------------------------------------------------------------------------------
-- 7. Intake (trusted 'intake' membership), risk, internal notes
-- ---------------------------------------------------------------------------------------------
create or replace function public.intake_queue()
returns table (case_id uuid, case_reference text, category text, needs_immediate_help boolean,
               involves_school_staff boolean, route text, status text, description text,
               created_at timestamptz)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare v_uid uuid := private.require_role('intake');
begin
  return query
    select c.id, c.case_reference, r.category, r.needs_immediate_help, r.involves_school_staff,
           c.route, c.workflow_status, r.body, r.created_at
    from public.cases c join public.reports r on r.id = c.report_id
    where c.case_reference is not null and c.workflow_status in ('submitted', 'received')
      and not private.officer_conflict(c.id, v_uid)
    order by r.needs_immediate_help desc, r.created_at, c.id;
end $$;

-- Sets route after human safety assessment. Cases involving school staff can never go to school.
create or replace function public.intake_review(p_case_id uuid, p_route text, p_internal_reason text)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_role('intake');
  v_status text; v_route text; v_inst uuid; v_rid uuid; v_staff boolean;
begin
  if p_route is null or p_route not in ('school', 'independent') then
    raise exception 'Invalid route' using errcode = '22023';
  end if;
  if coalesce(length(trim(p_internal_reason)), 0) < 5 then
    raise exception 'Reason required' using errcode = '22023';
  end if;
  if private.officer_conflict(p_case_id, v_uid) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  select c.workflow_status, c.route, c.institution_id, c.report_id, r.involves_school_staff
    into v_status, v_route, v_inst, v_rid, v_staff
  from public.cases c join public.reports r on r.id = c.report_id
  where c.id = p_case_id and c.case_reference is not null for update of c;
  if not found then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if v_status not in ('submitted', 'received') then
    raise exception 'Invalid status transition' using errcode = '22023';
  end if;
  if p_route = 'school' and (v_staff or v_inst is null) then
    raise exception 'School route not permitted' using errcode = '22023';
  end if;
  if p_route <> v_route then
    -- reports.route and cases.route are tied by a non-deferrable FK: change both in ONE statement.
    -- Assignment is reset; old clearances become inert because assigned_to no longer matches.
    with r as (update public.reports set route = p_route where id = v_rid returning 1)
    update public.cases set route = p_route, assigned_to = null, updated_at = now() where id = p_case_id;
    perform private.audit('case_route_set', 'case', p_case_id, jsonb_build_object('route', p_route));
  end if;
  if v_status = 'submitted' then
    perform private.transition_case(p_case_id, 'received', 'intake', p_internal_reason,
      'Laporan sedang ditinjau tim penerima (demonstrasi).');
  end if;
end $$;

-- Risk is only ever set by an authorized human; never computed automatically.
create or replace function public.set_case_risk(p_case_id uuid, p_risk text, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.require_demo(); v_role text; v_status text;
begin
  v_role := private.case_actor_role(p_case_id, v_uid);
  if v_role is null then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if p_risk is null or p_risk not in ('low', 'medium', 'high', 'critical')
     or coalesce(length(trim(p_reason)), 0) < 5 then
    raise exception 'Invalid risk assessment' using errcode = '22023';
  end if;
  update public.cases set risk_level = p_risk, updated_at = now()
  where id = p_case_id returning workflow_status into v_status;
  insert into private.case_status_history (case_id, previous_status, new_status, actor_id, actor_role, internal_reason)
  values (p_case_id, v_status, v_status, v_uid, v_role, 'Risiko: ' || p_risk || '. ' || trim(p_reason));
  perform private.audit('case_risk_set', 'case', p_case_id, jsonb_build_object('risk', p_risk, 'role', v_role));
end $$;

create or replace function public.add_case_internal_note(p_case_id uuid, p_note text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.require_demo(); v_role text;
begin
  v_role := private.case_actor_role(p_case_id, v_uid);
  if v_role is null then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if coalesce(length(trim(p_note)), 0) not between 1 and 2000 then
    raise exception 'Invalid note' using errcode = '22023';
  end if;
  insert into private.case_internal_notes (case_id, author_id, author_role, note)
  values (p_case_id, v_uid, v_role, trim(p_note));
  perform private.audit('case_note_added', 'case', p_case_id, jsonb_build_object('role', v_role));
end $$;

-- ---------------------------------------------------------------------------------------------
-- 8. School Protection Center: only assigned school-route cases of the caller's own institution
-- ---------------------------------------------------------------------------------------------
create or replace function public.school_cases()
returns table (case_id uuid, case_reference text, category text, needs_immediate_help boolean,
               contact_preference text, status text, risk_level text, description text,
               attached_story text, created_at timestamptz, updated_at timestamptz)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare v_uid uuid := private.require_role('school');
begin
  return query
    select c.id, c.case_reference, r.category, r.needs_immediate_help, r.contact_preference,
           c.workflow_status, c.risk_level, r.body, s.body_snapshot, r.created_at, c.updated_at
    from public.cases c join public.reports r on r.id = c.report_id
    left join private.case_attached_stories s on s.case_id = c.id
    where private.is_school_assignee(c.id, v_uid)
    order by r.created_at, c.id;
end $$;

create or replace function public.school_update_case(p_case_id uuid, p_status text,
  p_internal_reason text, p_student_update text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.require_role('school');
begin
  if not private.is_school_assignee(p_case_id, v_uid) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if p_status is null or p_status in ('submitted', 'received', 'referred') then
    raise exception 'Invalid status transition' using errcode = '22023';  -- referral: use refer_case
  end if;
  perform private.transition_case(p_case_id, p_status, 'school', p_internal_reason, p_student_update);
end $$;

create or replace function public.refer_case(p_case_id uuid, p_reason text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.require_role('school'); v_id uuid;
begin
  if not private.is_school_assignee(p_case_id, v_uid) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if coalesce(length(trim(p_reason)), 0) not between 10 and 1000 then
    raise exception 'Invalid referral reason' using errcode = '22023';
  end if;
  if exists (select 1 from private.case_referrals rf where rf.case_id = p_case_id) then
    raise exception 'Referral already exists' using errcode = '23505';
  end if;
  perform private.transition_case(p_case_id, 'referred', 'school', p_reason,
    'Kasus diteruskan untuk penanganan lebih lanjut (simulasi demonstrasi).');
  insert into private.case_referrals (case_id, referred_by, reason)
  values (p_case_id, v_uid, trim(p_reason)) returning id into v_id;
  perform private.audit('case_referred', 'case', p_case_id);
  return v_id;
end $$;

-- ---------------------------------------------------------------------------------------------
-- 9. Independent officers (trusted 'independent' + per-case clearance + conflict check)
-- ---------------------------------------------------------------------------------------------
create or replace function public.independent_cases()
returns table (case_id uuid, case_reference text, category text, needs_immediate_help boolean,
               involves_school_staff boolean, contact_preference text, status text, risk_level text,
               description text, attached_story text, created_at timestamptz)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare v_uid uuid := private.require_role('independent');
begin
  return query
    select c.id, c.case_reference, r.category, r.needs_immediate_help, r.involves_school_staff,
           r.contact_preference, c.workflow_status, c.risk_level, r.body, s.body_snapshot, r.created_at
    from public.cases c join public.reports r on r.id = c.report_id
    left join private.case_attached_stories s on s.case_id = c.id
    where private.is_independent_assignee(c.id, v_uid)
    order by r.created_at, c.id;
end $$;

create or replace function public.independent_update_case(p_case_id uuid, p_status text,
  p_internal_reason text, p_student_update text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.require_role('independent');
begin
  if not private.is_independent_assignee(p_case_id, v_uid) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if p_status is null or p_status in ('submitted', 'received', 'referred') then
    raise exception 'Invalid status transition' using errcode = '22023';
  end if;
  perform private.transition_case(p_case_id, p_status, 'independent', p_internal_reason, p_student_update);
end $$;

-- ---------------------------------------------------------------------------------------------
-- 11. Government
-- ---------------------------------------------------------------------------------------------
create or replace function public.gov_referrals()
returns table (referral_id uuid, case_id uuid, case_reference text, category text,
               needs_immediate_help boolean, contact_preference text, status text, risk_level text,
               description text, reason text, referred_at timestamptz)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare v_uid uuid := private.require_gov();
begin
  return query
    select rf.id, c.id, c.case_reference, r.category, r.needs_immediate_help, r.contact_preference,
           c.workflow_status, c.risk_level, r.body, rf.reason, rf.created_at
    from private.case_referrals rf join public.cases c on c.id = rf.case_id
    join public.reports r on r.id = c.report_id
    where rf.assigned_officer = v_uid and private.is_gov_assignee(c.id, v_uid)
    order by rf.created_at, rf.id;
end $$;

-- Supervisor triage list: no description, no institution, no reporter.
create or replace function public.gov_unassigned_referrals()
returns table (referral_id uuid, case_reference text, category text, needs_immediate_help boolean,
               status text, risk_level text, referred_at timestamptz)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare v_uid uuid := private.require_gov(true);
begin
  return query
    select rf.id, c.case_reference, r.category, r.needs_immediate_help, c.workflow_status,
           c.risk_level, rf.created_at
    from private.case_referrals rf join public.cases c on c.id = rf.case_id
    join public.reports r on r.id = c.report_id
    where rf.assigned_officer is null
    order by r.needs_immediate_help desc, rf.created_at, rf.id;
end $$;

create or replace function public.government_assign_officer(p_referral_id uuid, p_officer uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.require_gov(true); v_case uuid;
begin
  select rf.case_id into v_case from private.case_referrals rf where rf.id = p_referral_id for update;
  if not found then
    raise exception 'Referral not found' using errcode = '22023';
  end if;
  if p_officer is null
     or not exists (select 1 from private.government_memberships g where g.user_id = p_officer)
     or not exists (select 1 from private.demo_accounts d where d.user_id = p_officer and d.is_demo)
     or private.officer_conflict(v_case, p_officer) then
    raise exception 'Officer not eligible' using errcode = '22023';
  end if;
  update private.case_referrals set assigned_officer = p_officer, assigned_by = v_uid, assigned_at = now()
  where id = p_referral_id;
  perform private.audit('referral_assigned', 'case', v_case);
end $$;

create or replace function public.gov_update_case(p_referral_id uuid, p_status text,
  p_internal_reason text, p_student_update text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.require_gov(); v_case uuid;
begin
  select rf.case_id into v_case from private.case_referrals rf
  where rf.id = p_referral_id and rf.assigned_officer = v_uid;
  if not found or not private.is_gov_assignee(v_case, v_uid) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if p_status is null or p_status in ('submitted', 'received', 'referred') then
    raise exception 'Invalid status transition' using errcode = '22023';
  end if;
  perform private.transition_case(v_case, p_status, 'government', p_internal_reason, p_student_update);
end $$;

-- Neutral, student-visible request for information; moves to action_required when allowed.
create or replace function public.gov_request_info(p_referral_id uuid, p_message text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.require_gov(); v_case uuid; v_status text;
begin
  select rf.case_id into v_case from private.case_referrals rf
  where rf.id = p_referral_id and rf.assigned_officer = v_uid;
  if not found or not private.is_gov_assignee(v_case, v_uid) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if coalesce(length(trim(p_message)), 0) not between 1 and 500 then
    raise exception 'Invalid student update' using errcode = '22023';
  end if;
  select c.workflow_status into v_status from public.cases c where c.id = v_case;
  if exists (select 1 from private.case_transitions t where t.from_status = v_status and t.to_status = 'action_required') then
    perform private.transition_case(v_case, 'action_required', 'government', 'Permintaan informasi', p_message);
  else
    insert into private.case_student_updates (case_id, status, message) values (v_case, v_status, trim(p_message));
    perform private.audit('info_requested', 'case', v_case);
  end if;
end $$;

-- Aggregates only: small groups (< 5) are returned as NULL; no case ids.
create or replace function public.gov_aggregate_stats()
returns table (dimension text, bucket text, total integer)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare v_uid uuid := private.require_gov();
begin
  return query
    select 'status'::text, c.workflow_status, case when count(*) >= 5 then count(*)::integer end
    from public.cases c where c.case_reference is not null group by c.workflow_status
    union all
    select 'category'::text, r.category, case when count(*) >= 5 then count(*)::integer end
    from public.cases c join public.reports r on r.id = c.report_id
    where c.case_reference is not null group by r.category;
end $$;

-- ---------------------------------------------------------------------------------------------
-- 12. Operator-only assignment (service role / postgres). Never callable by clients.
-- ---------------------------------------------------------------------------------------------
create or replace function private.assign_case(p_case_id uuid, p_officer uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_route text; v_status text; v_inst uuid; v_reporter uuid;
begin
  select c.route, c.workflow_status, c.institution_id, r.reporter_id into v_route, v_status, v_inst, v_reporter
  from public.cases c join public.reports r on r.id = c.report_id
  where c.id = p_case_id and c.case_reference is not null for update of c;
  if not found then
    raise exception 'Case not found' using errcode = '22023';
  end if;
  if v_status = 'submitted' then
    raise exception 'Intake review required' using errcode = '22023';
  end if;
  if p_officer is null or p_officer = v_reporter then
    raise exception 'Officer not eligible' using errcode = '22023';
  end if;
  if v_route = 'school' then
    if v_inst is null or not private.user_has_role(p_officer, 'school')
       or not exists (select 1 from private.institution_affiliations a
                      where a.user_id = p_officer and a.institution_id = v_inst) then
      raise exception 'Officer not eligible' using errcode = '22023';
    end if;
  else
    if not private.user_has_role(p_officer, 'independent') or private.officer_conflict(p_case_id, p_officer) then
      raise exception 'Officer not eligible' using errcode = '22023';
    end if;
    insert into private.independent_clearances (case_id, user_id) values (p_case_id, p_officer)
      on conflict do nothing;
  end if;
  update public.cases set assigned_to = p_officer, updated_at = now() where id = p_case_id;
  perform private.audit('case_assigned', 'case', p_case_id, jsonb_build_object('route', v_route));
end $$;

-- ---------------------------------------------------------------------------------------------
-- 13. Privileges: private functions closed to every client role; public functions authenticated only
--     (each enforces its own role). Legacy same-name functions with other signatures stay revoked.
-- ---------------------------------------------------------------------------------------------
do $do$
declare f record;
begin
  for f in select p.oid, n.nspname, p.proname, pg_get_function_identity_arguments(p.oid) as args
           from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'private' and p.proname in (
             'append_only', 'audit', 'user_has_role', 'require_demo', 'require_role', 'require_gov',
             'officer_conflict', 'is_school_assignee', 'is_independent_assignee', 'is_gov_assignee',
             'case_actor_role', 'transition_case', 'assign_case') loop
    execute format('revoke all on function %I.%I(%s) from public, anon, authenticated',
                   f.nspname, f.proname, f.args);
  end loop;
  for f in select p.oid, n.nspname, p.proname, pg_get_function_identity_arguments(p.oid) as args
           from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           join (values
             ('submit_story', 2), ('resubmit_story', 2), ('my_stories', 0), ('list_published_stories', 0),
             ('add_story_support', 2), ('submit_response', 2), ('list_published_responses', 1),
             ('moderation_queue', 0), ('moderate_story', 3), ('add_story_internal_note', 2),
             ('moderate_response', 2), ('submit_report', 7), ('my_reports', 0), ('my_case_timeline', 1),
             ('intake_queue', 0), ('intake_review', 3), ('set_case_risk', 3), ('add_case_internal_note', 2),
             ('school_cases', 0), ('school_update_case', 4), ('refer_case', 2), ('independent_cases', 0),
             ('independent_update_case', 4), ('gov_referrals', 0), ('gov_unassigned_referrals', 0),
             ('government_assign_officer', 2), ('gov_update_case', 4), ('gov_request_info', 2),
             ('gov_aggregate_stats', 0)) as w(name, nargs) on w.name = p.proname and w.nargs = p.pronargs
           where n.nspname = 'public' loop
    execute format('revoke all on function %I.%I(%s) from public, anon, authenticated',
                   f.nspname, f.proname, f.args);
    execute format('grant execute on function %I.%I(%s) to authenticated',
                   f.nspname, f.proname, f.args);
  end loop;
  -- Operator helper: postgres (owner) and, when present, service_role only.
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant usage on schema private to service_role;
    grant execute on function private.assign_case(uuid, uuid) to service_role;
  end if;
end $do$;
