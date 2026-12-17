-- Disposable or demo database only. Apply migrations through 20261215000017 first.
-- Fictional fixtures; everything is rolled back.
begin;

insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values
  ('a7000000-0000-0000-0000-0000000000a1', 'uji-wali-1a@sekolah.example', '{}', '{}'),
  ('a7000000-0000-0000-0000-0000000000a2', 'uji-wali-1b@sekolah.example', '{}', '{}');
insert into private.schools (id, name, status) values ('a7100000-0000-0000-0000-000000000001', 'SD Fiktif Uji Kelas', 'verified');
insert into private.school_classes (id, school_id, level, name, academic_year) values
  ('a7200000-0000-0000-0000-000000000001', 'a7100000-0000-0000-0000-000000000001', 'sd', '1A', '2026/2027'),
  ('a7200000-0000-0000-0000-000000000002', 'a7100000-0000-0000-0000-000000000001', 'sd', '1B', '2026/2027');
insert into private.accounts (id, username, status) values ('a7300000-0000-0000-0000-000000000001', 'ujikelasa', 'active');
insert into private.school_students (school_id, local_code, account_id, nickname) values
  ('a7100000-0000-0000-0000-000000000001', 'K01', 'a7300000-0000-0000-0000-000000000001', 'Kia');
insert into private.student_memberships (account_id, school_id, class_id, level) values
  ('a7300000-0000-0000-0000-000000000001', 'a7100000-0000-0000-0000-000000000001', 'a7200000-0000-0000-0000-000000000001', 'sd');
insert into private.consents (account_id, scope, version, status) values ('a7300000-0000-0000-0000-000000000001', 'student_data', 'v1', 'granted');
insert into private.staff_assignments (user_id, school_id, role, class_id) values
  ('a7000000-0000-0000-0000-0000000000a1', 'a7100000-0000-0000-0000-000000000001', 'homeroom', 'a7200000-0000-0000-0000-000000000001'),
  ('a7000000-0000-0000-0000-0000000000a2', 'a7100000-0000-0000-0000-000000000001', 'homeroom', 'a7200000-0000-0000-0000-000000000002');

create temporary table uji_req (id uuid, pairing text) on commit drop;
grant all on uji_req to authenticated;
do $$
declare r jsonb;
begin
  r := public.svc_request_classroom_session('a7300000-0000-0000-0000-000000000001', repeat('d', 64), 'Komputer lab 1');
  if not (r ->> 'ok')::boolean or (r ->> 'pairing') !~ '^[0-9]{4}$' then raise exception 'request: %', r; end if;
  insert into uji_req values ((r ->> 'id')::uuid, r ->> 'pairing');
  if public.svc_claim_classroom_session((r ->> 'id')::uuid, repeat('d', 64)) ->> 'reason' is distinct from 'not_approved' then
    raise exception 'claimed before approval';
  end if;
  if public.svc_classroom_status((r ->> 'id')::uuid, repeat('e', 64)) ->> 'status' is distinct from 'unknown' then
    raise exception 'status visible with wrong secret';
  end if;
end $$;

set local role authenticated;
-- Teacher of another class cannot see or approve it.
set local request.jwt.claims = '{"sub":"a7000000-0000-0000-0000-0000000000a2","role":"authenticated","aal":"aal2"}';
do $$ begin
  if jsonb_array_length(public.staff_classroom_requests('a7100000-0000-0000-0000-000000000001') -> 'requests') <> 0 then raise exception 'other class sees request'; end if;
  if public.staff_decide_classroom('a7100000-0000-0000-0000-000000000001', (select id from uji_req), true, 60) ->> 'reason' is distinct from 'forbidden' then
    raise exception 'other class approved';
  end if;
end $$;
-- Own homeroom teacher without MFA: refused. With MFA: sees pairing and approves.
set local request.jwt.claims = '{"sub":"a7000000-0000-0000-0000-0000000000a1","role":"authenticated","aal":"aal1"}';
do $$ begin
  if public.staff_decide_classroom('a7100000-0000-0000-0000-000000000001', (select id from uji_req), true, 60) ->> 'reason' is distinct from 'mfa_required' then
    raise exception 'approved without MFA';
  end if;
end $$;
set local request.jwt.claims = '{"sub":"a7000000-0000-0000-0000-0000000000a1","role":"authenticated","aal":"aal2"}';
do $$
declare r jsonb;
begin
  r := public.staff_classroom_requests('a7100000-0000-0000-0000-000000000001');
  if r -> 'requests' -> 0 ->> 'pairing' is distinct from (select pairing from uji_req) then raise exception 'pairing not shown: %', r; end if;
  if public.staff_decide_classroom('a7100000-0000-0000-0000-000000000001', (select id from uji_req), true, 10) ->> 'reason' is distinct from 'invalid' then
    raise exception 'too short duration accepted';
  end if;
  if not (public.staff_decide_classroom('a7100000-0000-0000-0000-000000000001', (select id from uji_req), true, 60) ->> 'ok')::boolean then
    raise exception 'approve failed';
  end if;
end $$;
reset role;

do $$
declare r jsonb;
begin
  r := public.svc_claim_classroom_session((select id from uji_req), repeat('d', 64));
  if not (r ->> 'ok')::boolean then raise exception 'claim failed: %', r; end if;
  if public.svc_claim_classroom_session((select id from uji_req), repeat('d', 64)) ->> 'reason' is distinct from 'not_approved' then
    raise exception 'claimed twice';
  end if;
  if not public.svc_bind_classroom_session((select id from uji_req), repeat('d', 64), 'a7400000-0000-0000-0000-000000000001') then
    raise exception 'bind failed';
  end if;
end $$;

-- The classroom session has roles while valid and none once it is over.
set local role authenticated;
set local request.jwt.claims = '{"sub":"a7300000-0000-0000-0000-000000000001","role":"authenticated","session_id":"a7400000-0000-0000-0000-000000000001"}';
do $$ begin
  if not ('student_sd' = any (public.my_experience_roles())) then raise exception 'valid classroom session has no role'; end if;
end $$;
reset role;
update private.classroom_requests set expires_at = now() - interval '1 second' where id = (select id from uji_req);
set local role authenticated;
do $$ begin
  if cardinality(public.my_experience_roles()) <> 0 then raise exception 'expired classroom session still has roles'; end if;
  if public.my_student_status() ->> 'state' is distinct from 'session_expired' then raise exception 'status not expired'; end if;
end $$;
-- A normal session of the same student (other session id) is unaffected.
set local request.jwt.claims = '{"sub":"a7300000-0000-0000-0000-000000000001","role":"authenticated","session_id":"a7400000-0000-0000-0000-000000000009"}';
do $$ begin
  if not ('student_sd' = any (public.my_experience_roles())) then raise exception 'other session affected'; end if;
end $$;
reset role;

-- SMP students are not part of this flow.
do $$ begin
  update private.student_memberships set level = 'smp' where account_id = 'a7300000-0000-0000-0000-000000000001';
  if public.svc_request_classroom_session('a7300000-0000-0000-0000-000000000001', repeat('f', 64), null) ->> 'reason' is distinct from 'sd_only' then
    raise exception 'smp request accepted';
  end if;
end $$;

select 'classroom_sessions: semua pemeriksaan lulus' as result;
rollback;
