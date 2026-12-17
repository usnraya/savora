-- UNVERIFIED. Run only as a privileged user on disposable local Supabase; never production.
-- Apply migrations through 20261214000004 first. Fixtures are rolled back.
begin;

insert into auth.users (id, raw_user_meta_data, raw_app_meta_data) values
  ('61000000-0000-0000-0000-000000000001', '{}', '{}'),
  ('61000000-0000-0000-0000-000000000002', '{}', '{}'),
  ('61000000-0000-0000-0000-000000000003', '{}', '{}'),
  ('61000000-0000-0000-0000-000000000004', '{}', '{}'),
  ('61000000-0000-0000-0000-000000000005', '{}', '{}'),
  ('61000000-0000-0000-0000-000000000006', '{"role":"school","roles":["school","government"]}', '{"role":"government"}'),
  ('61000000-0000-0000-0000-000000000007', '{}', '{}'),
  ('61000000-0000-0000-0000-000000000008', '{}', '{}'),
  ('61000000-0000-0000-0000-000000000009', '{}', '{}'),
  ('61000000-0000-0000-0000-000000000010', '{}', '{}'),
  ('61000000-0000-0000-0000-000000000011', '{}', '{}');

insert into private.memberships (user_id, role) values
  ('61000000-0000-0000-0000-000000000001', 'student'),
  ('61000000-0000-0000-0000-000000000002', 'student'),
  ('61000000-0000-0000-0000-000000000003', 'student'),
  ('61000000-0000-0000-0000-000000000004', 'school'),
  ('61000000-0000-0000-0000-000000000007', 'independent'),
  ('61000000-0000-0000-0000-000000000008', 'student'),
  ('61000000-0000-0000-0000-000000000010', 'student'),
  ('61000000-0000-0000-0000-000000000010', 'school'),
  ('61000000-0000-0000-0000-000000000011', 'student');
insert into private.student_profiles (user_id, birth_date, grade) values
  ('61000000-0000-0000-0000-000000000001', '2015-01-01', 6),
  ('61000000-0000-0000-0000-000000000002', '2012-01-01', 7),
  ('61000000-0000-0000-0000-000000000003', '2009-01-01', 10),
  ('61000000-0000-0000-0000-000000000009', '2012-01-01', 9),
  ('61000000-0000-0000-0000-000000000010', '2012-01-01', 9),
  ('61000000-0000-0000-0000-000000000011', '2009-01-01', 12);
insert into private.government_memberships (user_id) values
  ('61000000-0000-0000-0000-000000000005'),
  ('61000000-0000-0000-0000-000000000010');

set local role anon;
do $$ begin
  begin
    perform public.my_experience_roles();
    raise exception 'Anonymous execution unexpectedly allowed';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

set local role authenticated;
do $$
declare
  fixture record;
  actual text[];
begin
  for fixture in select * from (values
    ('61000000-0000-0000-0000-000000000001', array['student_sd']::text[]),
    ('61000000-0000-0000-0000-000000000002', array['student_smp']::text[]),
    ('61000000-0000-0000-0000-000000000003', array['student_sma']::text[]),
    ('61000000-0000-0000-0000-000000000004', array['school']::text[]),
    ('61000000-0000-0000-0000-000000000005', array['government']::text[]),
    ('61000000-0000-0000-0000-000000000006', array[]::text[]),
    ('61000000-0000-0000-0000-000000000007', array[]::text[]),
    ('61000000-0000-0000-0000-000000000008', array[]::text[]),
    ('61000000-0000-0000-0000-000000000009', array[]::text[]),
    ('61000000-0000-0000-0000-000000000010', array['government', 'school', 'student_smp']::text[]),
    ('61000000-0000-0000-0000-000000000011', array['student_sma']::text[])
  ) as cases(user_id, expected) loop
    perform set_config('request.jwt.claim.sub', fixture.user_id, true);
    perform set_config('request.jwt.claims', json_build_object(
      'sub', fixture.user_id, 'role', 'authenticated',
      'user_metadata', json_build_object('role', 'school', 'roles', array['school', 'government']),
      'app_metadata', json_build_object('role', 'government')
    )::text, true);
    actual := public.my_experience_roles();
    if actual is distinct from fixture.expected then
      raise exception 'Roles for %: expected %, got %', fixture.user_id, fixture.expected, actual;
    end if;
  end loop;

  -- Neither private provisioning table may be written from an authenticated session.
  begin
    insert into private.memberships (user_id, role)
      values ('61000000-0000-0000-0000-000000000006', 'school');
    raise exception 'Client school provisioning unexpectedly allowed';
  exception when insufficient_privilege then null; end;
  begin
    insert into private.government_memberships (user_id)
      values ('61000000-0000-0000-0000-000000000006');
    raise exception 'Client government provisioning unexpectedly allowed';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
rollback;
