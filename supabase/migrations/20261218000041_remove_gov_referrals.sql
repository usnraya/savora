-- The government no longer receives reports or referrals: it only reads aggregate counts per school
-- (gov_school_case_ranking, migration 40) to plan prevention outreach. Schools no longer refer cases.
-- Removes the referral and government case-handling functions. Tables and their history are kept;
-- no rows are deleted. Cases still marked as referred go back to the school's own follow-up.

drop function if exists public.refer_case(uuid, text);
drop function if exists public.school_case_referrals();
drop function if exists public.gov_referrals();
drop function if exists public.gov_unassigned_referrals();
drop function if exists public.gov_eligible_officers(uuid);
drop function if exists public.government_assign_officer(uuid, uuid);
drop function if exists public.gov_update_case(uuid, text, text, text);
drop function if exists public.gov_request_info(uuid, text);
drop function if exists public.gov_aggregate_stats();

-- Demo cases left in 'referred' continue as in progress, handled by the school they belong to.
update public.cases set workflow_status = 'in_progress', status = 'in_progress', updated_at = now()
where workflow_status = 'referred';
