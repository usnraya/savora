-- Sosialisasi tepat sasaran: for each level (SD, SMP, SMA), schools ranked by the number of reports
-- their students sent, so the protection service knows where prevention outreach is needed first.
-- Aggregate counts per school only: no report text, no reporter, no case reference leaves the database.

-- The school a case belongs to: the reporter's school membership at the time of the report
-- (latest one if none was active then), else the school linked to the case's institution.
create or replace function private.case_school(p_case uuid)
returns table (school_id uuid, level text)
language sql stable security definer set search_path = '' as $$
  select x.school_id, x.level from (
    select m.school_id, m.level, 0 as pick, m.starts_on
    from public.cases c join public.reports r on r.id = c.report_id
    join private.student_memberships m on m.account_id = r.reporter_id
    where c.id = p_case
    union all
    select s.id, (select min(k.level) from private.school_classes k where k.school_id = s.id), 1, null
    from public.cases c join private.schools s on s.institution_id = c.institution_id
    where c.id = p_case
  ) x
  join public.cases c on c.id = p_case join public.reports r on r.id = c.report_id
  order by x.pick,
    -- Prefer the membership that covered the report date, then the most recent one.
    (x.starts_on is not null and x.starts_on <= r.created_at::date) desc, x.starts_on desc nulls last
  limit 1
$$;

-- Ranked list for one level, optionally within one city (region code). Officers and supervisors only.
create or replace function public.gov_school_case_ranking(p_level text, p_region text default null)
returns table (school_id uuid, school_name text, region_name text, total integer, last_30_days integer,
               open_cases integer, urgent_open integer, top_category text)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare v_uid uuid := private.require_gov();
begin
  if p_level is null or p_level not in ('sd', 'smp', 'sma') then
    raise exception 'Invalid level' using errcode = '22023';
  end if;
  if p_region is not null and p_region !~ '^[0-9]{4}$' then
    raise exception 'Invalid region' using errcode = '22023';
  end if;
  return query
  with sc as (
    -- Verified, real schools teaching this level. The per-city self sign-up holders are not schools.
    select s.id, s.name, reg.name as region
    from private.schools s left join private.regions reg on reg.code = s.region_code
    where s.status = 'verified' and not s.self_signup
      and (p_region is null or s.region_code = p_region)
      and exists (select 1 from private.school_classes k where k.school_id = s.id and k.level = p_level)
  ), cs as (
    select cx.school_id, c.workflow_status, r.category, r.needs_immediate_help, r.created_at
    from public.cases c join public.reports r on r.id = c.report_id
    cross join lateral private.case_school(c.id) cx
    where c.case_reference is not null and cx.level = p_level
  )
  select sc.id, sc.name, sc.region,
    count(cs.school_id)::integer,
    (count(cs.school_id) filter (where cs.created_at >= now() - interval '30 days'))::integer,
    (count(cs.school_id) filter (where cs.workflow_status <> 'closed'))::integer,
    (count(cs.school_id) filter (where cs.workflow_status <> 'closed' and cs.needs_immediate_help))::integer,
    mode() within group (order by cs.category)
  from sc left join cs on cs.school_id = sc.id
  group by sc.id, sc.name, sc.region
  order by 4 desc, 5 desc, sc.name;
end $$;

revoke all on function private.case_school(uuid) from public, anon, authenticated;
revoke all on function public.gov_school_case_ranking(text, text) from public, anon;
grant execute on function public.gov_school_case_ranking(text, text) to authenticated;
