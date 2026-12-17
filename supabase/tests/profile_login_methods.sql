-- Disposable or demo database only. Apply migrations through 20261215000014 first.
-- Fictional fixtures; everything is rolled back.
begin;

insert into private.schools (id, name, status) values
  ('a4000000-0000-0000-0000-000000000001', 'SMP Fiktif Uji Profil', 'verified'),
  ('a4000000-0000-0000-0000-000000000002', 'SMA Fiktif Uji Profil', 'verified');
insert into private.school_classes (id, school_id, level, name, academic_year) values
  ('a4100000-0000-0000-0000-000000000001', 'a4000000-0000-0000-0000-000000000001', 'smp', '8B', '2026/2027'),
  ('a4100000-0000-0000-0000-000000000002', 'a4000000-0000-0000-0000-000000000002', 'sma', '10A', '2026/2027');
-- 1: SMP, password only. 2: SMA, Google sekolah only. 3: SMP, password, another student.
insert into private.accounts (id, username, display_name, status) values
  ('a4200000-0000-0000-0000-000000000001', 'ujiprofila', 'Ana', 'active'),
  ('a4200000-0000-0000-0000-000000000002', 'ujiprofilb', 'Banu', 'active'),
  ('a4200000-0000-0000-0000-000000000003', 'ujiprofilc', 'Caca', 'active');
insert into private.school_students (school_id, local_code, account_id, nickname, school_email) values
  ('a4000000-0000-0000-0000-000000000001', 'P01', 'a4200000-0000-0000-0000-000000000001', 'Ana', null),
  ('a4000000-0000-0000-0000-000000000002', 'P02', 'a4200000-0000-0000-0000-000000000002', 'Banu', 'banu@sekolah.example'),
  ('a4000000-0000-0000-0000-000000000001', 'P03', 'a4200000-0000-0000-0000-000000000003', 'Caca', null);
insert into private.student_memberships (account_id, school_id, class_id, level) values
  ('a4200000-0000-0000-0000-000000000001', 'a4000000-0000-0000-0000-000000000001', 'a4100000-0000-0000-0000-000000000001', 'smp'),
  ('a4200000-0000-0000-0000-000000000002', 'a4000000-0000-0000-0000-000000000002', 'a4100000-0000-0000-0000-000000000002', 'sma'),
  ('a4200000-0000-0000-0000-000000000003', 'a4000000-0000-0000-0000-000000000001', 'a4100000-0000-0000-0000-000000000001', 'smp');
insert into private.consents (account_id, scope, version, status) values
  ('a4200000-0000-0000-0000-000000000001', 'student_data', 'v1', 'granted'),
  ('a4200000-0000-0000-0000-000000000002', 'student_data', 'v1', 'granted'),
  ('a4200000-0000-0000-0000-000000000003', 'student_data', 'v1', 'granted');
insert into private.login_policies (school_id, level, allow_personal_google, allow_institution_google, institution_domains) values
  ('a4000000-0000-0000-0000-000000000001', 'smp', true, false, '{}'),
  ('a4000000-0000-0000-0000-000000000002', 'sma', false, true, '{sekolah.example}');
insert into private.login_identities (account_id, method, issuer, subject, google_kind, email, hosted_domain) values
  ('a4200000-0000-0000-0000-000000000001', 'username_password', null, null, null, null, null),
  ('a4200000-0000-0000-0000-000000000003', 'username_password', null, null, null, null, null),
  ('a4200000-0000-0000-0000-000000000002', 'google', 'https://accounts.google.com', 'uji-sub-banu', 'institution', 'banu@sekolah.example', 'sekolah.example');

-- Students cannot call the server-only functions.
set local role authenticated;
set local request.jwt.claims = '{"sub":"a4200000-0000-0000-0000-000000000001","role":"authenticated"}';
do $$ begin
  begin
    perform public.svc_link_google('a4200000-0000-0000-0000-000000000001', 'https://accounts.google.com', 'x', 'personal', 'x@gmail.com', true, null);
    raise exception 'student called svc_link_google';
  exception when insufficient_privilege then null; end;
  if (public.my_login_options() ->> 'google')::boolean is not true then raise exception 'options should offer Google'; end if;
  if (select count(*) from public.my_login_methods()) <> 1 then raise exception 'methods should list one entry'; end if;
end $$;
reset role;

do $$
declare
  r jsonb;
  ana uuid := 'a4200000-0000-0000-0000-000000000001';
  banu uuid := 'a4200000-0000-0000-0000-000000000002';
  caca uuid := 'a4200000-0000-0000-0000-000000000003';
  g text := 'https://accounts.google.com';
  v_id uuid;
begin
  -- Personal Google without consent: refused, nothing linked.
  r := public.svc_link_google(ana, g, 'uji-sub-ana', 'personal', 'ana@gmail.com', true, null);
  if r ->> 'reason' is distinct from 'consent_pending' then raise exception 'consent not checked: %', r; end if;
  insert into private.consents (account_id, scope, version, status) values (ana, 'personal_google', 'v1', 'granted');

  -- Linked with consent; linking again is idempotent.
  r := public.svc_link_google(ana, g, 'uji-sub-ana', 'personal', 'ana@gmail.com', true, null);
  if not (r ->> 'ok')::boolean then raise exception 'link failed: %', r; end if;
  r := public.svc_link_google(ana, g, 'uji-sub-ana', 'personal', 'ana@gmail.com', true, null);
  if not coalesce((r ->> 'already')::boolean, false) then raise exception 'relink not idempotent: %', r; end if;
  if (select count(*) from private.login_identities where subject = 'uji-sub-ana') <> 1 then raise exception 'duplicate link'; end if;

  -- Google owned by another student: never moved, conflict recorded.
  r := public.svc_link_google(caca, g, 'uji-sub-ana', 'personal', 'ana@gmail.com', true, null);
  if r ->> 'reason' is distinct from 'identity_already_linked' then raise exception 'foreign identity accepted: %', r; end if;
  if (select account_id from private.login_identities where subject = 'uji-sub-ana') <> ana then raise exception 'identity moved'; end if;
  if not exists (select 1 from private.identity_conflicts where account_id = caca and kind = 'google_already_linked') then
    raise exception 'conflict not recorded';
  end if;

  -- SMA: personal Google refused, wrong domain refused, unverified/mismatched email refused.
  r := public.svc_link_google(banu, g, 'uji-sub-banu2', 'personal', 'banu@gmail.com', true, null);
  if r ->> 'reason' is distinct from 'personal_google_not_allowed' then raise exception 'personal Google allowed for SMA: %', r; end if;
  r := public.svc_link_google(banu, g, 'uji-sub-banu2', 'institution', 'banu@lain.example', true, 'lain.example');
  if r ->> 'reason' is distinct from 'domain_not_allowed' then raise exception 'wrong domain accepted: %', r; end if;
  r := public.svc_link_google(banu, g, 'uji-sub-banu2', 'institution', 'banu@sekolah.example', false, 'sekolah.example');
  if r ->> 'reason' is distinct from 'email_mismatch' then raise exception 'unverified email accepted: %', r; end if;

  -- Fresh Google sign-in counts as re-verification only for the account's own identity.
  if not public.svc_google_belongs_to(banu, g, 'uji-sub-banu') then raise exception 'own identity not recognised'; end if;
  if public.svc_google_belongs_to(caca, g, 'uji-sub-banu') then raise exception 'foreign identity recognised'; end if;

  -- Cannot remove the last login method.
  select id into v_id from private.login_identities where subject = 'uji-sub-banu';
  r := public.svc_unlink_google(banu, v_id);
  if r ->> 'reason' is distinct from 'last_method' then raise exception 'last method removed: %', r; end if;
  -- Another account cannot remove it either.
  r := public.svc_unlink_google(caca, v_id);
  if r ->> 'reason' is distinct from 'not_found' then raise exception 'foreign unlink allowed: %', r; end if;

  -- Add password first, then Google can go.
  if public.svc_has_password_login(banu) then raise exception 'banu should not have a password yet'; end if;
  r := public.svc_add_password_login(banu);
  if not (r ->> 'ok')::boolean or r ->> 'username' <> 'ujiprofilb' then raise exception 'add password failed: %', r; end if;
  r := public.svc_add_password_login(banu);
  if r ->> 'reason' is distinct from 'already' then raise exception 'password added twice: %', r; end if;
  r := public.svc_unlink_google(banu, v_id);
  if not (r ->> 'ok')::boolean then raise exception 'unlink failed: %', r; end if;
  if public.svc_google_belongs_to(banu, g, 'uji-sub-banu') then raise exception 'revoked identity still accepted'; end if;

  -- Removed identity cannot be claimed by someone else, but the same account may re-link it.
  r := public.svc_link_google(caca, g, 'uji-sub-banu', 'personal', 'banu@gmail.com', true, null);
  if r ->> 'reason' is distinct from 'identity_already_linked' then raise exception 'revoked identity reused by other: %', r; end if;
  r := public.svc_link_google(banu, g, 'uji-sub-banu', 'institution', 'banu@sekolah.example', true, 'sekolah.example');
  if not (r ->> 'ok')::boolean then raise exception 're-link by owner failed: %', r; end if;

  -- Ended membership: no new methods.
  update private.student_memberships set status = 'ended', ends_on = current_date where account_id = caca;
  r := public.svc_add_password_login(caca);
  if r ->> 'reason' is distinct from 'membership_unavailable' then raise exception 'ended member changed login: %', r; end if;

  if (select count(*) from private.audit_log where actor_id in (ana, banu)
      and action in ('google_linked_from_profile', 'google_unlinked', 'password_added_from_profile')
      and occurred_at > now() - interval '1 minute') < 4 then
    raise exception 'changes not audited';
  end if;
end $$;

select 'profile_login_methods: semua pemeriksaan lulus' as result;
rollback;
