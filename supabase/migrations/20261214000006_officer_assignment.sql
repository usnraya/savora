-- UNVERIFIED, fictional demo prototype. Additive: nothing dropped, no row deleted.
-- In-app officer assignment for the intake team. Authorization stays in the database:
-- every function re-checks demo mode, trusted role and conflict of interest, and the
-- eligibility rules are the same ones private.assign_case enforces.

alter table private.demo_accounts add column if not exists label text;
alter table private.demo_accounts drop constraint if exists demo_accounts_label_check;
alter table private.demo_accounts add constraint demo_accounts_label_check
  check (label is null or length(trim(label)) between 1 and 60);

-- Officers who may be assigned to a case. Only an opaque id and a fictional label are returned.
create or replace function public.intake_eligible_officers(p_case_id uuid)
returns table (officer_id uuid, label text, is_current boolean)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_uid uuid := private.require_role('intake');
  v_route text; v_inst uuid; v_reporter uuid; v_assigned uuid;
begin
  if private.officer_conflict(p_case_id, v_uid) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  select c.route, c.institution_id, r.reporter_id, c.assigned_to
    into v_route, v_inst, v_reporter, v_assigned
  from public.cases c join public.reports r on r.id = c.report_id
  where c.id = p_case_id and c.case_reference is not null;
  if not found then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  return query
  select d.user_id, coalesce(d.label, 'Petugas demo'), coalesce(d.user_id = v_assigned, false)
  from private.demo_accounts d
  where d.is_demo and d.user_id <> v_reporter and (
    (v_route = 'school' and v_inst is not null
       and private.user_has_role(d.user_id, 'school')
       and exists (select 1 from private.institution_affiliations a
                   where a.user_id = d.user_id and a.institution_id = v_inst))
    or
    (v_route = 'independent' and private.user_has_role(d.user_id, 'independent')
       and not private.officer_conflict(p_case_id, d.user_id)))
  order by 2, 1;
end $$;

create or replace function public.intake_assign_case(p_case_id uuid, p_officer uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := private.require_role('intake'); v_status text;
begin
  if p_officer is null then
    raise exception 'Officer not eligible' using errcode = '22023';
  end if;
  if private.officer_conflict(p_case_id, v_uid) then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  select c.workflow_status into v_status from public.cases c
  where c.id = p_case_id and c.case_reference is not null;
  if not found then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if v_status = 'closed' then
    raise exception 'Invalid status transition' using errcode = '22023';
  end if;
  if not exists (select 1 from private.demo_accounts d where d.user_id = p_officer and d.is_demo) then
    raise exception 'Officer not eligible' using errcode = '22023';
  end if;
  -- Raises 'Intake review required' before the route is set; checks affiliation, role and conflict.
  perform private.assign_case(p_case_id, p_officer);
end $$;

-- Government supervisor: officers eligible for a referral (no reporter or institution data).
create or replace function public.gov_eligible_officers(p_referral_id uuid)
returns table (officer_id uuid, label text, is_current boolean)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare v_uid uuid := private.require_gov(true); v_case uuid; v_assigned uuid;
begin
  select rf.case_id, rf.assigned_officer into v_case, v_assigned
  from private.case_referrals rf where rf.id = p_referral_id;
  if not found then
    raise exception 'Referral not found' using errcode = '22023';
  end if;
  return query
  select d.user_id, coalesce(d.label, 'Petugas demo'), coalesce(d.user_id = v_assigned, false)
  from private.demo_accounts d
  where d.is_demo
    and exists (select 1 from private.government_memberships g where g.user_id = d.user_id)
    and not private.officer_conflict(v_case, d.user_id)
  order by 2, 1;
end $$;

revoke all on function public.intake_eligible_officers(uuid), public.intake_assign_case(uuid, uuid),
  public.gov_eligible_officers(uuid) from public, anon, authenticated;
grant execute on function public.intake_eligible_officers(uuid), public.intake_assign_case(uuid, uuid),
  public.gov_eligible_officers(uuid) to authenticated;
