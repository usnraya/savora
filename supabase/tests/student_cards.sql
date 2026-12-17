-- Disposable or demo database only. Apply migrations through 20261216000018 first.
-- Fictional fixtures; everything is rolled back.
begin;

insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values
  ('a8000000-0000-0000-0000-0000000000a1', 'uji-kartu-admin@sekolah.example', '{}', '{}'),
  ('a8000000-0000-0000-0000-0000000000b1', 'uji-kartu-wali@sekolah.example', '{}', '{}'),
  ('a8000000-0000-0000-0000-0000000000c1', 'uji-kartu-lain@sekolah.example', '{}', '{}');
insert into private.schools (id, name, status) values
  ('a8100000-0000-0000-0000-000000000001', 'SD Fiktif Uji Kartu', 'verified'),
  ('a8100000-0000-0000-0000-000000000002', 'SD Fiktif Sekolah Lain', 'verified');
insert into private.school_classes (id, school_id, level, name, academic_year) values
  ('a8200000-0000-0000-0000-000000000001', 'a8100000-0000-0000-0000-000000000001', 'sd', '4A', '2026/2027'),
  ('a8200000-0000-0000-0000-000000000002', 'a8100000-0000-0000-0000-000000000001', 'sd', '4B', '2026/2027'),
  ('a8200000-0000-0000-0000-000000000003', 'a8100000-0000-0000-0000-000000000001', 'smp', '7A', '2026/2027');
insert into private.accounts (id, username, status) values
  ('a8300000-0000-0000-0000-00000000000a', 'ujikartua', 'active'),
  ('a8300000-0000-0000-0000-00000000000b', 'ujikartub', 'active'),
  ('a8300000-0000-0000-0000-00000000000c', 'ujikartuc', 'provisioned'),
  ('a8300000-0000-0000-0000-00000000000d', 'ujikartud', 'active');
insert into private.school_students (school_id, local_code, account_id, nickname) values
  ('a8100000-0000-0000-0000-000000000001', 'K0A', 'a8300000-0000-0000-0000-00000000000a', 'Ayu'),
  ('a8100000-0000-0000-0000-000000000001', 'K0B', 'a8300000-0000-0000-0000-00000000000b', 'Beni'),
  ('a8100000-0000-0000-0000-000000000001', 'K0C', 'a8300000-0000-0000-0000-00000000000c', 'Cici'),
  ('a8100000-0000-0000-0000-000000000001', 'K0D', 'a8300000-0000-0000-0000-00000000000d', 'Dodi');
insert into private.student_memberships (account_id, school_id, class_id, level) values
  ('a8300000-0000-0000-0000-00000000000a', 'a8100000-0000-0000-0000-000000000001', 'a8200000-0000-0000-0000-000000000001', 'sd'),
  ('a8300000-0000-0000-0000-00000000000b', 'a8100000-0000-0000-0000-000000000001', 'a8200000-0000-0000-0000-000000000002', 'sd'),
  ('a8300000-0000-0000-0000-00000000000c', 'a8100000-0000-0000-0000-000000000001', 'a8200000-0000-0000-0000-000000000001', 'sd'),
  ('a8300000-0000-0000-0000-00000000000d', 'a8100000-0000-0000-0000-000000000001', 'a8200000-0000-0000-0000-000000000003', 'smp');
insert into private.staff_assignments (user_id, school_id, role, class_id) values
  ('a8000000-0000-0000-0000-0000000000a1', 'a8100000-0000-0000-0000-000000000001', 'school_admin', null),
  ('a8000000-0000-0000-0000-0000000000b1', 'a8100000-0000-0000-0000-000000000001', 'homeroom', 'a8200000-0000-0000-0000-000000000001'),
  ('a8000000-0000-0000-0000-0000000000c1', 'a8100000-0000-0000-0000-000000000002', 'school_admin', null);

set local role authenticated;

-- Admin without MFA is told to verify; nothing is issued.
set local request.jwt.claims = '{"sub":"a8000000-0000-0000-0000-0000000000a1","role":"authenticated","aal":"aal1"}';
do $$ begin
  if public.admin_issue_card('a8100000-0000-0000-0000-000000000001', 'a8300000-0000-0000-0000-00000000000a', repeat('1', 64)) ->> 'reason'
     is distinct from 'mfa_required' then raise exception 'card issued without MFA'; end if;
end $$;

-- Admin with MFA: issues for an active SD student; refuses SMP, not-yet-active, and bad hashes.
set local request.jwt.claims = '{"sub":"a8000000-0000-0000-0000-0000000000a1","role":"authenticated","aal":"aal2"}';
do $$
declare r jsonb; s uuid := 'a8100000-0000-0000-0000-000000000001';
begin
  r := public.admin_issue_card(s, 'a8300000-0000-0000-0000-00000000000a', repeat('1', 64));
  if not coalesce((r ->> 'ok')::boolean, false) or r ->> 'username' is distinct from 'ujikartua' or r ->> 'school' is distinct from 'SD Fiktif Uji Kartu' then
    raise exception 'issue card: %', r;
  end if;
  r := public.admin_issue_card(s, 'a8300000-0000-0000-0000-00000000000a', repeat('2', 64));
  if not coalesce((r ->> 'ok')::boolean, false) then raise exception 'reissue card: %', r; end if;
  if public.admin_issue_card(s, 'a8300000-0000-0000-0000-00000000000d', repeat('3', 64)) ->> 'reason' is distinct from 'sd_only' then
    raise exception 'card for SMP student';
  end if;
  if public.admin_issue_card(s, 'a8300000-0000-0000-0000-00000000000c', repeat('4', 64)) ->> 'reason' is distinct from 'not_active' then
    raise exception 'card for inactive account';
  end if;
  if public.admin_issue_card(s, 'a8300000-0000-0000-0000-00000000000a', 'bukan-hash') ->> 'reason' is distinct from 'invalid' then
    raise exception 'bad hash accepted';
  end if;
  r := public.admin_card_status(s);
  if r -> 'accounts' is distinct from '["a8300000-0000-0000-0000-00000000000a"]'::jsonb then raise exception 'status: %', r; end if;
end $$;

-- Admin of another school cannot touch this school's students.
set local request.jwt.claims = '{"sub":"a8000000-0000-0000-0000-0000000000c1","role":"authenticated","aal":"aal2"}';
do $$ begin
  if public.admin_issue_card('a8100000-0000-0000-0000-000000000001', 'a8300000-0000-0000-0000-00000000000a', repeat('5', 64)) ->> 'reason'
     is distinct from 'forbidden' then raise exception 'cross-school card'; end if;
  if public.admin_issue_card('a8100000-0000-0000-0000-000000000002', 'a8300000-0000-0000-0000-00000000000a', repeat('5', 64)) ->> 'reason'
     is distinct from 'forbidden' then raise exception 'card through own school id'; end if;
  if public.admin_revoke_card('a8100000-0000-0000-0000-000000000001', 'a8300000-0000-0000-0000-00000000000a') ->> 'reason'
     is distinct from 'forbidden' then raise exception 'cross-school revoke'; end if;
end $$;

-- Homeroom teacher of 4A: may issue for 4A, not for 4B; status lists only 4A.
set local request.jwt.claims = '{"sub":"a8000000-0000-0000-0000-0000000000b1","role":"authenticated","aal":"aal2"}';
do $$
declare r jsonb; s uuid := 'a8100000-0000-0000-0000-000000000001';
begin
  if public.admin_issue_card(s, 'a8300000-0000-0000-0000-00000000000b', repeat('6', 64)) ->> 'reason' is distinct from 'forbidden' then
    raise exception 'homeroom issued for another class';
  end if;
  r := public.admin_issue_card(s, 'a8300000-0000-0000-0000-00000000000a', repeat('7', 64));
  if not coalesce((r ->> 'ok')::boolean, false) then raise exception 'homeroom issue: %', r; end if;
  r := public.admin_revoke_card(s, 'a8300000-0000-0000-0000-00000000000a');
  if (r ->> 'revoked')::integer is distinct from 1 then raise exception 'revoke: %', r; end if;
  if public.admin_card_status(s) -> 'accounts' is distinct from '[]'::jsonb then raise exception 'status after revoke'; end if;
end $$;

reset role;

-- Only one active card at a time; old tokens are revoked, and a revoked card no longer resolves.
do $$ begin
  if (select count(*) from private.student_cards where account_id = 'a8300000-0000-0000-0000-00000000000a' and revoked_at is null) <> 0 then
    raise exception 'active cards left after revoke';
  end if;
  if (select count(*) from private.student_cards where account_id = 'a8300000-0000-0000-0000-00000000000a') <> 3 then
    raise exception 'expected three issued cards';
  end if;
  if public.svc_pin_login_target(null, repeat('7', 64), null) ->> 'ok' = 'true' then
    raise exception 'revoked card still resolves';
  end if;
  if not exists (select 1 from private.audit_log where action = 'card_issued') then raise exception 'no audit row'; end if;
end $$;

select 'student_cards: semua pemeriksaan lulus' as hasil;
rollback;
