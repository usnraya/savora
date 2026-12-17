-- UNVERIFIED. Run only as a privileged user on disposable local Supabase; never production.
begin;
insert into auth.users (id) values
 ('10000000-0000-0000-0000-000000000001'),
 ('10000000-0000-0000-0000-000000000002'),
 ('10000000-0000-0000-0000-000000000003'),
 ('10000000-0000-0000-0000-000000000004');
insert into private.institutions (id) values
 ('20000000-0000-0000-0000-000000000001'),
 ('20000000-0000-0000-0000-000000000002');
insert into private.memberships (user_id, role) values
 ('10000000-0000-0000-0000-000000000002', 'school'),
 ('10000000-0000-0000-0000-000000000003', 'independent'),
 ('10000000-0000-0000-0000-000000000004', 'school');
insert into private.institution_affiliations values
 ('10000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001'),
 ('10000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000001'),
 ('10000000-0000-0000-0000-000000000004', '20000000-0000-0000-0000-000000000002');
insert into public.reports (id, reporter_id, route, body) values
 ('30000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'school', 'Fictional'),
 ('30000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', 'independent', 'Fictional');
insert into public.cases (id, report_id, route, institution_id) values
 ('40000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000001', 'school', '20000000-0000-0000-0000-000000000001'),
 ('40000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000000002', 'independent', '20000000-0000-0000-0000-000000000001');
do $$ begin
  begin
    update public.cases set assigned_to = '10000000-0000-0000-0000-000000000004'
      where id = '40000000-0000-0000-0000-000000000001';
    raise exception 'Cross-institution assignment accepted';
  exception when foreign_key_violation then null; end;
  begin
    update public.cases set institution_id = null, assigned_to = '10000000-0000-0000-0000-000000000002'
      where id = '40000000-0000-0000-0000-000000000001';
    raise exception 'Assignment without institution accepted';
  exception when check_violation then null; end;
end $$;
update public.cases set assigned_to = '10000000-0000-0000-0000-000000000002'
  where id = '40000000-0000-0000-0000-000000000001';
update public.cases set assigned_to = '10000000-0000-0000-0000-000000000003'
  where id = '40000000-0000-0000-0000-000000000002';
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000002', true);
do $$ begin
  if not private.assigned('40000000-0000-0000-0000-000000000001') then raise exception 'Valid school assignment denied'; end if;
  if private.assigned('40000000-0000-0000-0000-000000000002') then raise exception 'Wrong assignee accepted'; end if;
end $$;
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000003', true);
do $$ begin
  if private.assigned('40000000-0000-0000-0000-000000000002') then raise exception 'Missing clearance accepted'; end if;
end $$;
insert into private.independent_clearances values
 ('40000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000003');
do $$ begin
  if not private.assigned('40000000-0000-0000-0000-000000000002') then raise exception 'Cleared independent denied'; end if;
end $$;
insert into private.institution_affiliations values
 ('10000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000001');
do $$ begin
  if private.assigned('40000000-0000-0000-0000-000000000002') then raise exception 'Conflicted independent accepted'; end if;
end $$;
delete from private.institution_affiliations where user_id = '10000000-0000-0000-0000-000000000003';
insert into private.memberships values ('10000000-0000-0000-0000-000000000003', 'school');
do $$ begin
  if private.assigned('40000000-0000-0000-0000-000000000002') then raise exception 'Dual-role independent accepted'; end if;
end $$;
rollback;
