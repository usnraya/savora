-- SMP self sign-up with Google (migration 27). Run as postgres after all migrations. Fictional; rolled back.
begin;

create function public.zz_assert(p_ok boolean, p_msg text) returns void language plpgsql as $$
begin
  if p_ok is not true then raise exception 'ASSERT FAILED: %', p_msg; end if;
end $$;
create function public.zz_reg(p_sub text, p_grade integer, p_city text, p_verified boolean default true) returns jsonb
language sql as $$
  select public.svc_self_register_smp('https://accounts.google.com', p_sub, 'personal', p_sub || '@contoh.example',
    p_verified, null, p_grade, p_city)
$$;
create function public.zz_as(p_user uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', p_user::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', p_user, 'role', 'authenticated', 'aal', 'aal1')::text, true);
end $$;
grant execute on function public.zz_assert(boolean, text), public.zz_as(uuid) to authenticated;

-- only the service role may call it
select public.zz_assert(not has_function_privilege('authenticated', 'public.svc_self_register_smp(text,text,text,text,boolean,text,integer,text)', 'execute')
  and not has_function_privilege('anon', 'public.svc_self_register_smp(text,text,text,text,boolean,text,integer,text)', 'execute')
  and has_function_privilege('service_role', 'public.svc_self_register_smp(text,text,text,text,boolean,text,integer,text)', 'execute'), 'service role only');

-- invalid input creates nothing
create temporary table zz_before as select (select count(*) from private.accounts) as accounts, (select count(*) from private.schools) as schools;
select public.zz_assert(public.zz_reg('zz-sub-x', 6, '3273') ->> 'reason' = 'invalid_grade', 'grade 6 refused');
select public.zz_assert(public.zz_reg('zz-sub-x', 10, '3273') ->> 'reason' = 'invalid_grade', 'grade 10 refused');
select public.zz_assert(public.zz_reg('zz-sub-x', 8, '32') ->> 'reason' = 'invalid_city', 'province is not a city');
select public.zz_assert(public.zz_reg('zz-sub-x', 8, '9999') ->> 'reason' = 'invalid_city', 'unknown city');
select public.zz_assert(public.zz_reg('zz-sub-x', 8, '3273', false) ->> 'reason' = 'email_unverified', 'unverified Google email');
select public.zz_assert((select count(*) from private.accounts) = (select accounts from zz_before)
  and (select count(*) from private.schools) = (select schools from zz_before), 'nothing created on refusal');

-- success
create temporary table zz_a as select (public.zz_reg('zz-sub-a', 8, '3273') ->> 'account_id')::uuid as id;
grant select on zz_a to authenticated;
select public.zz_assert((select id from zz_a) is not null, 'account created');
select public.zz_assert(private.account_status((select id from zz_a)) = jsonb_build_object('state', 'active', 'level', 'smp'), 'active SMP status');
select public.zz_assert((select grade = 8 and level = 'smp' and city = '3273' and province = '32'
  from private.league_identity((select id from zz_a))), 'grade and city for rank');
select public.zz_assert((select s.self_signup and s.status = 'verified' and s.institution_id is null
  from private.student_memberships m join private.schools s on s.id = m.school_id where m.account_id = (select id from zz_a)), 'self-signup school, no institution');
select public.zz_assert((select count(*) from private.login_identities i where i.account_id = (select id from zz_a) and i.method = 'google') = 1, 'Google linked');
select public.zz_assert(public.svc_resolve_google_identity('https://accounts.google.com', 'zz-sub-a') ->> 'linked' = 'true', 'next sign-in is linked');

-- the same Google identity cannot register twice
select public.zz_assert(public.zz_reg('zz-sub-a', 9, '3578') ->> 'reason' = 'identity_already_linked', 'no second account');

-- another student in the same city shares the school; another grade gets its own class
create temporary table zz_b as select (public.zz_reg('zz-sub-b', 7, '3273') ->> 'account_id')::uuid as id;
select public.zz_assert((select count(distinct m.school_id) from private.student_memberships m where m.account_id in ((select id from zz_a), (select id from zz_b))) = 1, 'one school per city');
select public.zz_assert((select count(distinct m.class_id) from private.student_memberships m where m.account_id in ((select id from zz_a), (select id from zz_b))) = 2, 'class per grade');

-- after the first sign-in (auth user + bridge), all SMP features open
insert into auth.users (id) select id from zz_a;
select public.svc_prepare_account_login((select id from zz_a));
update private.application_settings set value = 'true' where key = 'demo_mode';
set local role authenticated;
select public.zz_as((select id from zz_a));
select public.zz_assert('student_smp' = any (public.my_experience_roles()), 'student_smp experience');
select public.zz_assert((select total_xp = 0 from public.my_smp_progress()), 'SMP learning opens');
reset role;
select public.zz_assert(private.can_socialize(), 'social features open (same JWT claims)');

rollback;
