-- SAVORA: school and government coordination on one referred case (18 Dec 2026).
--   * case_timeline: the case history, readable by the professionals assigned to that case (the
--     school officer, the government officer it was referred to, or the independent reviewer).
--     Status changes, risk assessments, internal notes, the referral and its assignment, and the
--     message the reporter was shown. Never staff names or ids, never the reporter's identity.
--   * school_case_referrals: for the school officer, whether each of their cases was referred and
--     whether a government officer has picked it up.
-- Read-only, additive, no table changes. Fictional prototype data only.

create or replace function private.case_coordinator_role(p_case_id uuid, p_user uuid) returns text
language sql stable security definer set search_path = '' as $$
  select case
    when private.is_school_assignee(p_case_id, p_user) then 'school'
    when private.is_independent_assignee(p_case_id, p_user) then 'independent'
    when private.is_gov_assignee(p_case_id, p_user) then 'government'
  end
$$;

create or replace function public.case_timeline(p_case_id uuid)
returns table (at timestamptz, kind text, actor text, from_status text, to_status text, body text, student_message text)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare v_uid uuid := private.require_demo();
begin
  if private.case_coordinator_role(p_case_id, v_uid) is null then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  return query
    select h.created_at,
           case when h.previous_status = h.new_status and h.internal_reason like 'Risiko: %' then 'risk' else 'status' end,
           h.actor_role, h.previous_status, h.new_status, h.internal_reason, u.message
    from private.case_status_history h
    left join private.case_student_updates u on u.id = h.student_update_id
    where h.case_id = p_case_id
    union all
    select n.created_at, 'note', n.author_role, null, null, n.note, null
    from private.case_internal_notes n where n.case_id = p_case_id
    union all
    select rf.assigned_at, 'assigned', 'government', null, null, null, null
    from private.case_referrals rf where rf.case_id = p_case_id and rf.assigned_at is not null
    order by 1 desc;
end $$;

create or replace function public.school_case_referrals()
returns table (case_id uuid, referred_at timestamptz, assigned boolean)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare v_uid uuid := private.require_role('school');
begin
  return query
    select rf.case_id, rf.created_at, rf.assigned_officer is not null
    from private.case_referrals rf
    where private.is_school_assignee(rf.case_id, v_uid);
end $$;

revoke all on function private.case_coordinator_role(uuid, uuid) from public, anon, authenticated;
revoke all on function public.case_timeline(uuid), public.school_case_referrals() from public, anon;
grant execute on function public.case_timeline(uuid), public.school_case_referrals() to authenticated;
