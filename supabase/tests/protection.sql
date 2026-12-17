-- Run only against a disposable, migrated local Supabase database as a privileged SQL user.
-- HISTORICAL ONLY: these tests assume sensitive grants that are now disabled.
-- Use lockdown.sql for current access restrictions; redesign this suite before enabling features.
begin;
insert into auth.users (id) values
 ('10000000-0000-0000-0000-000000000001'),
 ('10000000-0000-0000-0000-000000000002'),
 ('10000000-0000-0000-0000-000000000003');
insert into private.memberships values
 ('10000000-0000-0000-0000-000000000001', 'student'),
 ('10000000-0000-0000-0000-000000000002', 'student'),
 ('10000000-0000-0000-0000-000000000003', 'school');
insert into private.student_profiles values
 ('10000000-0000-0000-0000-000000000001', current_date - interval '15 years', 9),
 ('10000000-0000-0000-0000-000000000002', current_date - interval '12 years', 9);
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000001', true);
insert into public.stories (body) values ('Fictional story');
do $$ begin
  if (select count(*) from public.stories) <> 1 then raise exception 'Author cannot read pending story'; end if;
  begin
    perform author_id from public.stories;
    raise exception 'Identity exposed';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.stories (body, state) values ('Bypass', 'approved');
    raise exception 'Moderation bypass';
  exception when insufficient_privilege then null; end;
  begin
    perform public.moderate_story(gen_random_uuid(), 'approved');
    raise exception 'Student can moderate';
  exception when insufficient_privilege then null; end;
end $$;
select public.submit_report('independent', 'Fictional report');
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000002', true);
do $$ begin
  if (select count(*) from public.stories) <> 0 then raise exception 'Underage access'; end if;
  if (select count(*) from public.my_report_updates()) <> 0 then raise exception 'Other student updates exposed'; end if;
  begin
    insert into public.stories (body) values ('Underage');
    raise exception 'Underage submission';
  exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000003', true);
do $$ begin
  if (select count(*) from public.my_assigned_cases()) <> 0 then raise exception 'Unassigned case exposed'; end if;
  begin
    perform public.update_case(gen_random_uuid(), 'closed', null);
    raise exception 'Unassigned update allowed';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
-- A school assignment to an independent case must not grant access.
update public.cases set assigned_to = '10000000-0000-0000-0000-000000000003';
set local role authenticated;
do $$ begin
  if (select count(*) from public.my_assigned_cases()) <> 0 then raise exception 'Independent route exposed to school'; end if;
end $$;
reset role;
insert into private.memberships values ('10000000-0000-0000-0000-000000000003', 'independent');
set local role authenticated;
do $$
declare cid uuid;
begin
  select case_id into strict cid from public.my_assigned_cases();
  begin
    perform public.update_case(cid, 'closed', null);
    raise exception 'Skipped status allowed';
  exception when invalid_parameter_value then null; end;
  perform public.update_case(cid, 'in_progress', 'Fictional update');
end $$;
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000001', true);
do $$ begin
  if (select count(*) from public.my_report_updates() where student_update = 'Fictional update') <> 1 then
    raise exception 'Student update missing';
  end if;
end $$;
rollback;
