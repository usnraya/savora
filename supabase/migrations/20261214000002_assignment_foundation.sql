-- Unverified foundation only. Trusted operators must provision complete, accurate data.
-- Existing assignments are not validated or backfilled by this migration.
create table private.institutions (
  id uuid primary key default gen_random_uuid()
);

-- All known affiliations, not just the user's current operational role.
create table private.institution_affiliations (
  user_id uuid not null references auth.users(id),
  institution_id uuid not null references private.institutions(id),
  primary key (user_id, institution_id)
);

alter table public.cases
  add column institution_id uuid references private.institutions(id),
  add column school_assignee uuid generated always as
    (case when route = 'school' then assigned_to else null end) stored,
  add constraint assigned_case_has_institution check
    (assigned_to is null or institution_id is not null) not valid,
  add constraint school_assignee_affiliated foreign key (school_assignee, institution_id)
    references private.institution_affiliations(user_id, institution_id) not valid;

-- A per-case clearance is a trusted, revocable assertion, not proof of independence.
create table private.independent_clearances (
  case_id uuid not null references public.cases(id),
  user_id uuid not null references auth.users(id),
  primary key (case_id, user_id)
);

alter table private.institutions enable row level security;
alter table private.institution_affiliations enable row level security;
alter table private.independent_clearances enable row level security;
revoke all on private.institutions, private.institution_affiliations,
  private.independent_clearances from public, anon, authenticated;

-- Re-evaluate roles, affiliations and clearance on every access. Missing institution
-- or clearance fails closed, including for assignments predating this migration.
create or replace function private.assigned(p_case_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.cases c
    join public.reports r on r.id = c.report_id
    where c.id = p_case_id and c.assigned_to = (select auth.uid())
      and c.institution_id is not null and private.has_role(c.route)
      and (
        (c.route = 'school' and exists (
          select 1 from private.institution_affiliations a
          where a.user_id = c.assigned_to and a.institution_id = c.institution_id
        ))
        or
        (c.route = 'independent' and c.assigned_to <> r.reporter_id
          and not private.has_role('school')
          and exists (select 1 from private.independent_clearances cl
                      where cl.case_id = c.id and cl.user_id = c.assigned_to)
          and not exists (
            select 1 from private.institution_affiliations a
            where a.user_id = c.assigned_to and (
              a.institution_id = c.institution_id or exists (
                select 1 from private.institution_affiliations reporter
                where reporter.user_id = r.reporter_id
                  and reporter.institution_id = a.institution_id
              )
            )
          ))
      )
  )
$$;
-- Preserve the existing lockdown, regardless of prior grants.
revoke execute on function public.submit_report(text, text), public.my_assigned_cases(),
  public.my_report_updates(), public.update_case(uuid, text, text),
  public.moderate_story(uuid, text) from public, anon, authenticated;
