-- SAVORA: school features for students linked to a school (product rule, 17 Dec 2026).
--   * Program sekolah: the school admin publishes short programs or announcements, optionally per level.
--   * Tugas guru: the school admin or a homeroom teacher gives a class a task with a due date. Students
--     tick it off; staff only see how many are done, never per-student marks.
--   * Layanan BK: a new staff role "counselor" (Guru BK). A student asks for a meeting by choosing a
--     topic and a time window from fixed lists. The counselor answers with a status, a time and a
--     place from a fixed list. There is no free text in either direction, so this is not a chat and
--     never replaces Lapor (reports) or emergency help. Only counselors see requests.
-- Students without a linked school see none of this; reporting and protection do not depend on it.
-- Every staff function needs an MFA session, as in migration 16. Additive. Fictional prototype only.

-- ---------------------------------------------------------------------------------------------
-- 1. Guru BK role
-- ---------------------------------------------------------------------------------------------
alter table private.staff_assignments drop constraint staff_assignments_role_check;
alter table private.staff_assignments add constraint staff_assignments_role_check
  check (role in ('school_admin', 'homeroom', 'recovery_officer', 'counselor'));
alter table private.staff_invitations drop constraint staff_invitations_role_check;
alter table private.staff_invitations add constraint staff_invitations_role_check
  check (role in ('homeroom', 'recovery_officer', 'counselor'));

-- Has the caller this role at this school today (a person may hold several roles)?
create or replace function private.has_staff_role(p_school uuid, p_role text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(private.mfa_ok() and exists (
    select 1 from private.staff_assignments s join private.schools sc on sc.id = s.school_id and sc.status = 'verified'
    where s.user_id = (select auth.uid()) and s.school_id = p_school and s.role = p_role
      and s.starts_on <= current_date and (s.ends_on is null or s.ends_on >= current_date)), false)
$$;

create or replace function public.admin_invite_staff(p_school uuid, p_role text, p_class uuid, p_code_hash text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_expires timestamptz := now() + interval '7 days';
begin
  if not private.is_school_admin(p_school) then return private.deny(p_school, 'invite_staff'); end if;
  if p_role not in ('homeroom', 'recovery_officer', 'counselor') or p_code_hash !~ '^[0-9a-f]{64}$'
     or (p_role = 'homeroom') <> (p_class is not null)
     or (p_class is not null and not exists (select 1 from private.school_classes c where c.id = p_class and c.school_id = p_school)) then
    return jsonb_build_object('ok', false, 'reason', 'invalid');
  end if;
  insert into private.staff_invitations (school_id, role, class_id, code_hash, expires_at, created_by)
    values (p_school, p_role, p_class, p_code_hash, v_expires, (select auth.uid()));
  perform private.audit('staff_invited', 'school', p_school, jsonb_build_object('role', p_role));
  return jsonb_build_object('ok', true, 'expires_at', v_expires);
end $$;

-- ---------------------------------------------------------------------------------------------
-- 2. Tables
-- ---------------------------------------------------------------------------------------------
create table private.school_programs (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references private.schools(id),
  title text not null check (length(title) between 3 and 80),
  body text not null default '' check (length(body) <= 600),
  level text check (level is null or level in ('sd', 'smp', 'sma')),
  starts_on date not null,
  ends_on date check (ends_on is null or ends_on >= starts_on),
  created_by uuid,
  created_at timestamptz not null default now(),
  archived_at timestamptz
);
create index school_programs_school on private.school_programs (school_id) where archived_at is null;

create table private.class_tasks (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references private.schools(id),
  class_id uuid not null,
  title text not null check (length(title) between 3 and 80),
  body text not null default '' check (length(body) <= 600),
  due_on date not null,
  created_by uuid,
  created_at timestamptz not null default now(),
  archived_at timestamptz,
  foreign key (class_id, school_id) references private.school_classes(id, school_id)
);
create index class_tasks_class on private.class_tasks (class_id) where archived_at is null;

create table private.task_completions (
  task_id uuid not null references private.class_tasks(id) on delete cascade,
  account_id uuid not null references private.accounts(id),
  done_at timestamptz not null default now(),
  primary key (task_id, account_id)
);

create table private.bk_requests (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references private.schools(id),
  account_id uuid not null references private.accounts(id),
  topic text not null check (topic in ('belajar', 'teman', 'keluarga', 'perasaan', 'masa_depan', 'lainnya')),
  preferred text not null check (preferred in ('secepatnya', 'minggu_ini', 'minggu_depan')),
  status text not null default 'menunggu' check (status in ('menunggu', 'dijadwalkan', 'selesai', 'dibatalkan')),
  scheduled_at timestamptz,
  place text check (place is null or place in ('ruang_bk', 'ruang_kelas', 'daring_sekolah')),
  handled_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (status <> 'dijadwalkan' or (scheduled_at is not null and place is not null))
);
-- One open request per student.
create unique index bk_requests_one_open on private.bk_requests (account_id) where status in ('menunggu', 'dijadwalkan');

do $$
declare t text;
begin
  foreach t in array array['school_programs', 'class_tasks', 'task_completions', 'bk_requests'] loop
    execute format('alter table private.%I enable row level security', t);
    execute format('revoke all on private.%I from public, anon, authenticated', t);
  end loop;
end $$;

-- The student's real school membership today (not the self sign-up school), or nothing.
create or replace function private.student_school(p_account uuid, out school_id uuid, out class_id uuid, out level text)
language sql stable security definer set search_path = '' as $$
  select m.school_id, m.class_id, m.level from private.active_memberships(p_account) m
    join private.schools s on s.id = m.school_id
    where not s.self_signup and s.status = 'verified' limit 1
$$;

create or replace function private.school_has_counselor(p_school uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.staff_assignments s where s.school_id = p_school and s.role = 'counselor'
    and s.starts_on <= current_date and (s.ends_on is null or s.ends_on >= current_date))
$$;

-- ---------------------------------------------------------------------------------------------
-- 3. Student side
-- ---------------------------------------------------------------------------------------------
create or replace function public.my_school_hub() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_role('student');
  v record;
begin
  select * into v from private.student_school(v_uid);
  if v.school_id is null then
    return jsonb_build_object('linked', false);
  end if;
  return jsonb_build_object(
    'linked', true,
    'school', (select s.name from private.schools s where s.id = v.school_id),
    'class', (select c.name from private.school_classes c where c.id = v.class_id),
    'programs', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'title', p.title, 'body', p.body,
        'starts_on', p.starts_on, 'ends_on', p.ends_on) order by p.starts_on, p.created_at)
      from (select * from private.school_programs p
            where p.school_id = v.school_id and p.archived_at is null and (p.level is null or p.level = v.level)
              and (p.ends_on is null or p.ends_on >= current_date) and p.starts_on <= current_date + 60
            order by p.starts_on limit 20) p), '[]'::jsonb),
    'tasks', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'title', t.title, 'body', t.body, 'due_on', t.due_on,
        'done', exists (select 1 from private.task_completions d where d.task_id = t.id and d.account_id = v_uid))
        order by t.due_on, t.created_at)
      from (select * from private.class_tasks t
            where t.class_id = v.class_id and t.archived_at is null and t.due_on >= current_date - 7
            order by t.due_on limit 30) t), '[]'::jsonb),
    'bk', jsonb_build_object(
      'available', private.school_has_counselor(v.school_id),
      'requests', coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'topic', r.topic, 'preferred', r.preferred,
          'status', r.status, 'scheduled_at', r.scheduled_at, 'place', r.place, 'created_at', r.created_at)
          order by r.created_at desc)
        from (select * from private.bk_requests r where r.account_id = v_uid and r.school_id = v.school_id
              order by r.created_at desc limit 10) r), '[]'::jsonb)));
end $$;

create or replace function public.set_task_done(p_task uuid, p_done boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_role('student');
  v record;
begin
  select * into v from private.student_school(v_uid);
  if v.school_id is null or not exists (select 1 from private.class_tasks t
       where t.id = p_task and t.class_id = v.class_id and t.archived_at is null) then
    return jsonb_build_object('ok', false, 'reason', 'not_found');
  end if;
  if coalesce(p_done, false) then
    insert into private.task_completions (task_id, account_id) values (p_task, v_uid) on conflict do nothing;
  else
    delete from private.task_completions where task_id = p_task and account_id = v_uid;
  end if;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.request_bk(p_topic text, p_preferred text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := private.require_role('student');
  v record;
  v_id uuid;
begin
  select * into v from private.student_school(v_uid);
  if v.school_id is null then return jsonb_build_object('ok', false, 'reason', 'not_linked'); end if;
  if not private.school_has_counselor(v.school_id) then return jsonb_build_object('ok', false, 'reason', 'no_counselor'); end if;
  if p_topic not in ('belajar', 'teman', 'keluarga', 'perasaan', 'masa_depan', 'lainnya')
     or p_preferred not in ('secepatnya', 'minggu_ini', 'minggu_depan') then
    return jsonb_build_object('ok', false, 'reason', 'invalid');
  end if;
  if exists (select 1 from private.bk_requests r where r.account_id = v_uid and r.status in ('menunggu', 'dijadwalkan')) then
    return jsonb_build_object('ok', false, 'reason', 'already_open');
  end if;
  insert into private.bk_requests (school_id, account_id, topic, preferred)
    values (v.school_id, v_uid, p_topic, p_preferred) returning id into v_id;
  return jsonb_build_object('ok', true, 'id', v_id);
exception when unique_violation then
  return jsonb_build_object('ok', false, 'reason', 'already_open');
end $$;

create or replace function public.cancel_bk(p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.require_role('student');
begin
  update private.bk_requests set status = 'dibatalkan', updated_at = now()
    where id = p_id and account_id = v_uid and status in ('menunggu', 'dijadwalkan');
  return jsonb_build_object('ok', found);
end $$;

-- ---------------------------------------------------------------------------------------------
-- 4. Staff side (MFA). Programs: admin writes, all staff read. Tasks: admin (any class) or the
--    class's homeroom teacher. BK: counselors only.
-- ---------------------------------------------------------------------------------------------
create or replace function private.task_classes(p_school uuid) returns uuid[]
language sql stable security definer set search_path = '' as $$
  select case when private.is_school_admin(p_school)
    then coalesce((select array_agg(c.id) from private.school_classes c where c.school_id = p_school), '{}')
    else (case when private.mfa_ok() then private.homeroom_classes(p_school) else '{}'::uuid[] end) end
$$;

create or replace function public.staff_school_features(p_school uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_admin boolean := private.is_school_admin(p_school);
  v_classes uuid[] := private.task_classes(p_school);
  v_counselor boolean := private.has_staff_role(p_school, 'counselor');
begin
  if not private.mfa_ok() or private.staff_role(p_school) is null then
    return private.deny(p_school, 'school_features');
  end if;
  return jsonb_build_object('ok', true,
    'can', jsonb_build_object('programs', v_admin, 'tasks', cardinality(v_classes) > 0, 'bk', v_counselor),
    'programs', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'title', p.title, 'body', p.body, 'level', p.level,
        'starts_on', p.starts_on, 'ends_on', p.ends_on) order by p.starts_on desc)
      from private.school_programs p where p.school_id = p_school and p.archived_at is null), '[]'::jsonb),
    'classes', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'level', c.level, 'academic_year', c.academic_year)
        order by c.level, c.name)
      from private.school_classes c where c.id = any (v_classes)), '[]'::jsonb),
    'tasks', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'title', t.title, 'body', t.body, 'due_on', t.due_on,
        'class', c.name,
        'done', (select count(*) from private.task_completions d where d.task_id = t.id),
        'total', (select count(*) from private.active_memberships_in_class(t.class_id))) order by t.due_on desc)
      from private.class_tasks t join private.school_classes c on c.id = t.class_id
      where t.school_id = p_school and t.archived_at is null and t.class_id = any (v_classes)), '[]'::jsonb),
    'bk', case when v_counselor then coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'topic', r.topic,
        'preferred', r.preferred, 'status', r.status, 'scheduled_at', r.scheduled_at, 'place', r.place, 'created_at', r.created_at,
        'student', st.nickname, 'local_code', st.local_code,
        'class', (select c.name from private.active_memberships(r.account_id) m join private.school_classes c on c.id = m.class_id
                  where m.school_id = p_school limit 1))
        order by case r.status when 'menunggu' then 0 when 'dijadwalkan' then 1 else 2 end, r.created_at desc)
      from private.bk_requests r
      join private.school_students st on st.account_id = r.account_id and st.school_id = r.school_id
      where r.school_id = p_school and (r.status in ('menunggu', 'dijadwalkan') or r.updated_at > now() - interval '30 days')),
      '[]'::jsonb) else '[]'::jsonb end);
end $$;

-- Students with an active membership in a class (for "done / total" counts only).
create or replace function private.active_memberships_in_class(p_class uuid) returns setof uuid
language sql stable security definer set search_path = '' as $$
  select m.account_id from private.student_memberships m
  where m.class_id = p_class and m.status = 'active'
    and m.starts_on <= current_date and (m.ends_on is null or m.ends_on >= current_date)
$$;

create or replace function public.staff_save_program(p_school uuid, p_title text, p_body text, p_level text,
  p_starts date, p_ends date) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if not private.is_school_admin(p_school) then return private.deny(p_school, 'save_program'); end if;
  if length(trim(coalesce(p_title, ''))) not between 3 and 80 or length(coalesce(p_body, '')) > 600
     or (p_level is not null and p_level not in ('sd', 'smp', 'sma')) or p_starts is null
     or (p_ends is not null and p_ends < p_starts) then
    return jsonb_build_object('ok', false, 'reason', 'invalid');
  end if;
  insert into private.school_programs (school_id, title, body, level, starts_on, ends_on, created_by)
    values (p_school, trim(p_title), trim(coalesce(p_body, '')), p_level, p_starts, p_ends, (select auth.uid()))
    returning id into v_id;
  perform private.audit('program_published', 'school', p_school, jsonb_build_object('program', v_id));
  return jsonb_build_object('ok', true, 'id', v_id);
end $$;

create or replace function public.staff_archive_program(p_school uuid, p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_school_admin(p_school) then return private.deny(p_school, 'archive_program'); end if;
  update private.school_programs set archived_at = now() where id = p_id and school_id = p_school and archived_at is null;
  return jsonb_build_object('ok', found);
end $$;

create or replace function public.staff_save_task(p_school uuid, p_class uuid, p_title text, p_body text, p_due date) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if p_class is null or not (p_class = any (private.task_classes(p_school))) then return private.deny(p_school, 'save_task'); end if;
  if length(trim(coalesce(p_title, ''))) not between 3 and 80 or length(coalesce(p_body, '')) > 600
     or p_due is null or p_due < current_date or p_due > current_date + 180 then
    return jsonb_build_object('ok', false, 'reason', 'invalid');
  end if;
  insert into private.class_tasks (school_id, class_id, title, body, due_on, created_by)
    values (p_school, p_class, trim(p_title), trim(coalesce(p_body, '')), p_due, (select auth.uid()))
    returning id into v_id;
  perform private.audit('task_given', 'school', p_school, jsonb_build_object('task', v_id));
  return jsonb_build_object('ok', true, 'id', v_id);
end $$;

create or replace function public.staff_archive_task(p_school uuid, p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from private.class_tasks t where t.id = p_id and t.school_id = p_school
                 and t.class_id = any (private.task_classes(p_school))) then
    return private.deny(p_school, 'archive_task');
  end if;
  update private.class_tasks set archived_at = now() where id = p_id and archived_at is null;
  return jsonb_build_object('ok', found);
end $$;

create or replace function public.staff_update_bk(p_school uuid, p_id uuid, p_status text, p_scheduled_at timestamptz, p_place text)
returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not private.has_staff_role(p_school, 'counselor') then return private.deny(p_school, 'update_bk'); end if;
  if p_status not in ('dijadwalkan', 'selesai', 'dibatalkan')
     or (p_status = 'dijadwalkan' and (p_scheduled_at is null or p_scheduled_at < now() - interval '1 hour'
         or p_scheduled_at > now() + interval '60 days' or p_place not in ('ruang_bk', 'ruang_kelas', 'daring_sekolah'))) then
    return jsonb_build_object('ok', false, 'reason', 'invalid');
  end if;
  update private.bk_requests set status = p_status,
      scheduled_at = case when p_status = 'dijadwalkan' then p_scheduled_at else scheduled_at end,
      place = case when p_status = 'dijadwalkan' then p_place else place end,
      handled_by = (select auth.uid()), updated_at = now()
    where id = p_id and school_id = p_school and status in ('menunggu', 'dijadwalkan');
  if not found then return jsonb_build_object('ok', false, 'reason', 'not_found'); end if;
  -- The student hears about it on their device if they turned notifications on (content not shown).
  perform private.queue_push((select r.account_id from private.bk_requests r where r.id = p_id));
  perform private.audit('bk_updated', 'school', p_school, jsonb_build_object('status', p_status));
  return jsonb_build_object('ok', true);
end $$;

-- ---------------------------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------------------------
revoke all on function private.has_staff_role(uuid, text), private.student_school(uuid), private.school_has_counselor(uuid),
  private.task_classes(uuid), private.active_memberships_in_class(uuid) from public, anon, authenticated;
revoke all on function public.my_school_hub(), public.set_task_done(uuid, boolean), public.request_bk(text, text),
  public.cancel_bk(uuid), public.staff_school_features(uuid),
  public.staff_save_program(uuid, text, text, text, date, date), public.staff_archive_program(uuid, uuid),
  public.staff_save_task(uuid, uuid, text, text, date), public.staff_archive_task(uuid, uuid),
  public.staff_update_bk(uuid, uuid, text, timestamptz, text) from public, anon;
grant execute on function public.my_school_hub(), public.set_task_done(uuid, boolean), public.request_bk(text, text),
  public.cancel_bk(uuid), public.staff_school_features(uuid),
  public.staff_save_program(uuid, text, text, text, date, date), public.staff_archive_program(uuid, uuid),
  public.staff_save_task(uuid, uuid, text, text, date), public.staff_archive_task(uuid, uuid),
  public.staff_update_bk(uuid, uuid, text, timestamptz, text) to authenticated;
