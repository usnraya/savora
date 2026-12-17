-- Fictional prototype only. Trusted provisioning is performed outside client sessions.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create table private.memberships (
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('student', 'moderator', 'school', 'independent')),
  primary key (user_id, role)
);
create table private.student_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  birth_date date not null check (birth_date <= current_date),
  grade integer not null check (grade between 1 and 12)
);

-- A trusted operator provisions roles and profiles; neither JWT metadata nor client input grants roles.
create function private.has_role(p_role text) returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from private.memberships where user_id = (select auth.uid()) and role = p_role) $$;
create function private.can_socialize() returns boolean
language sql stable security definer set search_path = ''
as $$ select private.has_role('student') and exists (
  select 1 from private.student_profiles
  where user_id = (select auth.uid()) and birth_date <= current_date - interval '13 years' and grade between 7 and 12
) $$;
revoke all on function private.has_role(text), private.can_socialize() from public;
grant execute on function private.has_role(text), private.can_socialize() to authenticated;

create table public.stories (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null default auth.uid() references auth.users(id),
  body text not null check (length(trim(body)) between 1 and 3000),
  state text not null default 'pending' check (state in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null default auth.uid() references auth.users(id),
  route text not null check (route in ('school', 'independent')),
  body text not null check (length(trim(body)) between 1 and 3000),
  created_at timestamptz not null default now(),
  unique (id, route)
);
create table public.cases (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null unique,
  route text not null check (route in ('school', 'independent')),
  foreign key (report_id, route) references public.reports(id, route),
  assigned_to uuid references auth.users(id),
  status text not null default 'new' check (status in ('new', 'in_progress', 'closed')),
  created_at timestamptz not null default now()
);
create table public.case_history (
  id bigint generated always as identity primary key,
  case_id uuid not null references public.cases(id),
  actor_id uuid references auth.users(id),
  status text not null check (status in ('new', 'in_progress', 'closed')),
  student_update text check (student_update is null or length(trim(student_update)) between 1 and 1000),
  created_at timestamptz not null default now()
);

alter table private.memberships enable row level security;
alter table private.student_profiles enable row level security;
alter table public.stories enable row level security;
alter table public.reports enable row level security;
alter table public.cases enable row level security;
alter table public.case_history enable row level security;
revoke all on all tables in schema private from public, anon, authenticated;
revoke all on public.stories, public.reports, public.cases, public.case_history from public, anon, authenticated;

-- Column grants prevent an approved story from exposing its author's identity.
-- Access to sensitive content remains disabled in this unverified prototype.
-- Submission disabled until safeguarding and isolation have been verified.
-- No authenticated INSERT grant.
create policy story_read on public.stories for select to authenticated using (
  (private.can_socialize() and (state = 'approved' or author_id = (select auth.uid())))
  or private.has_role('moderator')
);
create policy story_submit on public.stories for insert to authenticated with check (
  author_id = (select auth.uid()) and state = 'pending' and private.can_socialize()
);

-- Reports, assignments and history are accessed through narrowly scoped functions only.
create function public.submit_report(p_route text, p_body text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare report_id uuid; case_id uuid;
begin
  if not private.has_role('student') then raise exception 'Not authorized' using errcode = '42501'; end if;
  insert into public.reports (reporter_id, route, body) values (auth.uid(), p_route, p_body) returning id into report_id;
  insert into public.cases (report_id, route) values (report_id, p_route) returning id into case_id;
  insert into public.case_history (case_id, status, student_update) values (case_id, 'new', 'Laporan diterima.');
  return report_id;
end $$;

-- Trusted service assigns cases directly. Assignment must match the case route and active role.
create function private.assigned(p_case_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.cases c where c.id = p_case_id
    and c.assigned_to = (select auth.uid()) and private.has_role(c.route))
$$;
revoke all on function private.assigned(uuid) from public;
grant execute on function private.assigned(uuid) to authenticated;

create function public.my_assigned_cases()
returns table (case_id uuid, report_id uuid, route text, report_body text, status text, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select c.id, r.id, c.route, r.body, c.status, c.created_at
  from public.cases c join public.reports r on r.id = c.report_id
  where private.assigned(c.id)
$$;
create function public.my_report_updates()
returns table (report_id uuid, status text, student_update text, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select r.id, h.status, h.student_update, h.created_at
  from public.reports r join public.cases c on c.report_id = r.id
  join public.case_history h on h.case_id = c.id
  where r.reporter_id = (select auth.uid()) and h.student_update is not null
$$;
create function public.update_case(p_case_id uuid, p_status text, p_student_update text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare old_status text;
begin
  select status into old_status from public.cases where id = p_case_id for update;
  if not found or not private.assigned(p_case_id) then raise exception 'Not authorized' using errcode = '42501'; end if;
  if not ((old_status = 'new' and p_status = 'in_progress') or
          (old_status = 'in_progress' and p_status = 'closed')) then
    raise exception 'Invalid status transition' using errcode = '22023';
  end if;
  update public.cases set status = p_status where id = p_case_id;
  insert into public.case_history (case_id, actor_id, status, student_update)
    values (p_case_id, auth.uid(), p_status, p_student_update);
end $$;
create function public.moderate_story(p_story_id uuid, p_state text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.has_role('moderator') then raise exception 'Not authorized' using errcode = '42501'; end if;
  if p_state is null or p_state not in ('approved', 'rejected') then raise exception 'Invalid state' using errcode = '22023'; end if;
  update public.stories set state = p_state where id = p_story_id and state = 'pending';
  if not found then raise exception 'Story not pending' using errcode = '22023'; end if;
end $$;
revoke all on function public.submit_report(text, text), public.my_assigned_cases(), public.my_report_updates(), public.update_case(uuid, text, text), public.moderate_story(uuid, text) from public, anon;
-- No authenticated EXECUTE grants: safeguards and isolation are not yet verified.
