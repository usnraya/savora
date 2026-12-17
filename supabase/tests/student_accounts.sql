-- UNVERIFIED. Run only as a privileged user on disposable local Supabase; never production.
-- Apply migrations through 20261215000011 first. Fixtures are fictional and rolled back.
-- Concurrency ("two Google accounts, one code") also needs two parallel sessions; see
-- docs/student-accounts.md. This file checks the sequential guarantees.
begin;

insert into private.schools (id, name, status) values
  ('71000000-0000-0000-0000-000000000001', 'SMP Fiktif Mentari', 'verified'),
  ('71000000-0000-0000-0000-000000000002', 'SMA Fiktif Samudra', 'verified'),
  ('71000000-0000-0000-0000-000000000003', 'SMP Fiktif Belum Verifikasi', 'pending');
insert into private.school_classes (id, school_id, level, name, academic_year) values
  ('72000000-0000-0000-0000-000000000001', '71000000-0000-0000-0000-000000000001', 'smp', '8B', '2026/2027'),
  ('72000000-0000-0000-0000-000000000002', '71000000-0000-0000-0000-000000000002', 'sma', '10A', '2026/2027'),
  ('72000000-0000-0000-0000-000000000003', '71000000-0000-0000-0000-000000000003', 'smp', '7A', '2026/2027');
insert into private.accounts (id, username, display_name) values
  ('73000000-0000-0000-0000-000000000001', 'ujibima', 'Bima'),
  ('73000000-0000-0000-0000-000000000002', 'ujicitra', 'Citra'),
  ('73000000-0000-0000-0000-000000000003', 'ujidewi', 'Dewi'),
  ('73000000-0000-0000-0000-000000000004', 'ujieka', 'Eka');
insert into private.school_students (school_id, local_code, account_id, nickname, school_email) values
  ('71000000-0000-0000-0000-000000000001', '0031', '73000000-0000-0000-0000-000000000001', 'Bima', null),
  ('71000000-0000-0000-0000-000000000002', '0042', '73000000-0000-0000-0000-000000000002', 'Citra', 'citra@sekolah.example'),
  ('71000000-0000-0000-0000-000000000001', '0050', '73000000-0000-0000-0000-000000000003', 'Dewi', null),
  ('71000000-0000-0000-0000-000000000003', '0051', '73000000-0000-0000-0000-000000000004', 'Eka', null);
insert into private.student_memberships (account_id, school_id, class_id, level) values
  ('73000000-0000-0000-0000-000000000001', '71000000-0000-0000-0000-000000000001', '72000000-0000-0000-0000-000000000001', 'smp'),
  ('73000000-0000-0000-0000-000000000002', '71000000-0000-0000-0000-000000000002', '72000000-0000-0000-0000-000000000002', 'sma'),
  ('73000000-0000-0000-0000-000000000003', '71000000-0000-0000-0000-000000000001', '72000000-0000-0000-0000-000000000001', 'smp'),
  ('73000000-0000-0000-0000-000000000004', '71000000-0000-0000-0000-000000000003', '72000000-0000-0000-0000-000000000003', 'smp');
insert into private.consents (account_id, scope, version, status) values
  ('73000000-0000-0000-0000-000000000001', 'student_data', 'v1', 'granted'),
  ('73000000-0000-0000-0000-000000000001', 'personal_google', 'v1', 'granted'),
  ('73000000-0000-0000-0000-000000000002', 'student_data', 'v1', 'granted'),
  ('73000000-0000-0000-0000-000000000003', 'student_data', 'v1', 'pending'),
  ('73000000-0000-0000-0000-000000000004', 'student_data', 'v1', 'granted');
insert into private.login_policies (school_id, level, allow_personal_google, allow_institution_google, institution_domains) values
  ('71000000-0000-0000-0000-000000000001', 'smp', true, false, '{}'),
  ('71000000-0000-0000-0000-000000000002', 'sma', false, true, '{sekolah.example}');
insert into private.invitations (account_id, school_id, purpose, code_hash, expires_at) values
  ('73000000-0000-0000-0000-000000000001', '71000000-0000-0000-0000-000000000001', 'activation', encode(extensions.digest('KODE-BIMA', 'sha256'), 'hex'), now() + interval '7 days'),
  ('73000000-0000-0000-0000-000000000002', '71000000-0000-0000-0000-000000000002', 'activation', encode(extensions.digest('KODE-CITRA', 'sha256'), 'hex'), now() + interval '7 days'),
  ('73000000-0000-0000-0000-000000000003', '71000000-0000-0000-0000-000000000001', 'activation', encode(extensions.digest('KODE-DEWI', 'sha256'), 'hex'), now() + interval '7 days'),
  ('73000000-0000-0000-0000-000000000004', '71000000-0000-0000-0000-000000000003', 'activation', encode(extensions.digest('KODE-EKA', 'sha256'), 'hex'), now() + interval '7 days');

-- Anonymous and authenticated sessions cannot call server-only functions.
set local role authenticated;
do $$ begin
  begin
    perform public.svc_resolve_google_identity('https://accounts.google.com', 'x');
    raise exception 'authenticated unexpectedly allowed';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

-- Test-only read access so assertions can inspect rows; rolled back with everything else.
grant select on private.invitations, private.login_identities to service_role;
set local role service_role;
do $$
declare
  r jsonb;
  bima text := encode(extensions.digest('KODE-BIMA', 'sha256'), 'hex');
  citra text := encode(extensions.digest('KODE-CITRA', 'sha256'), 'hex');
  google text := 'https://accounts.google.com';
begin
  -- Unknown identity is never created.
  r := public.svc_resolve_google_identity(google, 'sub-bima');
  if (r ->> 'linked')::boolean then raise exception 'unlinked identity reported linked'; end if;

  -- Wrong code: no access, no link.
  r := public.svc_claim_google_activation(encode(extensions.digest('SALAH', 'sha256'), 'hex'),
    google, 'sub-bima', 'personal', 'bima@gmail.example', true, null);
  if (r ->> 'ok')::boolean or r ->> 'reason' is distinct from 'invalid_code' then raise exception 'wrong code accepted: %', r; end if;

  -- SMA forbids personal Google: rejected, code stays usable.
  r := public.svc_claim_google_activation(citra, google, 'sub-citra-pribadi', 'personal', 'citra@gmail.example', true, null);
  if r ->> 'reason' is distinct from 'personal_google_not_allowed' then raise exception 'personal google not rejected: %', r; end if;
  -- Wrong institution domain: rejected.
  r := public.svc_claim_google_activation(citra, google, 'sub-citra-lain', 'institution', 'citra@lain.example', true, 'lain.example');
  if r ->> 'reason' is distinct from 'domain_not_allowed' then raise exception 'wrong domain not rejected: %', r; end if;
  -- Right domain, but not the email set by the school: rejected.
  r := public.svc_claim_google_activation(citra, google, 'sub-citra-x', 'institution', 'orang@sekolah.example', true, 'sekolah.example');
  if r ->> 'reason' is distinct from 'email_mismatch' then raise exception 'email mismatch not rejected: %', r; end if;
  if exists (select 1 from private.invitations where code_hash = citra and used_at is not null) then
    raise exception 'rejected attempt consumed the code';
  end if;

  -- SMP personal Google with valid code: one link, Connect.
  r := public.svc_claim_google_activation(bima, google, 'sub-bima', 'personal', 'Bima@gmail.example', true, null);
  if not (r ->> 'ok')::boolean or r ->> 'level' <> 'smp' then raise exception 'valid SMP claim failed: %', r; end if;
  if (select count(*) from private.login_identities where account_id = '73000000-0000-0000-0000-000000000001') <> 1 then
    raise exception 'expected exactly one identity';
  end if;
  -- Reuse of the same code fails, even by another Google account.
  r := public.svc_claim_google_activation(bima, google, 'sub-lain', 'personal', 'lain@gmail.example', true, null);
  if (r ->> 'ok')::boolean then raise exception 'code reused'; end if;
  -- Next login resolves without code.
  r := public.svc_resolve_google_identity(google, 'sub-bima');
  if r -> 'status' ->> 'state' is distinct from 'active' or r -> 'status' ->> 'level' <> 'smp' then
    raise exception 'linked login did not resolve to SMP: %', r;
  end if;

  -- SMA institution Google matching the invitation: Rise.
  r := public.svc_claim_google_activation(citra, google, 'sub-citra', 'institution', 'citra@sekolah.example', true, 'sekolah.example');
  if not (r ->> 'ok')::boolean or r ->> 'level' <> 'sma' then raise exception 'valid SMA claim failed: %', r; end if;

  -- A Google identity already owned by another student cannot be moved by a new code.
  r := public.svc_claim_google_activation(encode(extensions.digest('KODE-DEWI', 'sha256'), 'hex'),
    google, 'sub-bima', 'personal', 'bima@gmail.example', true, null);
  if r ->> 'reason' is distinct from 'identity_already_linked' then raise exception 'identity moved: %', r; end if;
  if (select account_id from private.login_identities where subject = 'sub-bima') <> '73000000-0000-0000-0000-000000000001' then
    raise exception 'identity owner changed';
  end if;

  -- Pending consent: not claimed, code not consumed.
  r := public.svc_claim_username_activation(encode(extensions.digest('KODE-DEWI', 'sha256'), 'hex'));
  if r ->> 'reason' is distinct from 'consent_pending' then raise exception 'consent pending not enforced: %', r; end if;
  -- Unverified school: refused.
  r := public.svc_claim_username_activation(encode(extensions.digest('KODE-EKA', 'sha256'), 'hex'));
  if r ->> 'reason' is distinct from 'school_unavailable' then raise exception 'unverified school not refused: %', r; end if;
end $$;

-- Username activation and release.
reset role;
update private.consents set status = 'granted' where account_id = '73000000-0000-0000-0000-000000000003';
set local role service_role;
do $$
declare r jsonb; dewi text := encode(extensions.digest('KODE-DEWI', 'sha256'), 'hex');
begin
  r := public.svc_claim_username_activation(dewi);
  if not (r ->> 'ok')::boolean or r ->> 'username' <> 'ujidewi' then raise exception 'username claim failed: %', r; end if;
  perform public.svc_release_username_claim((r ->> 'account_id')::uuid, (r ->> 'invitation_id')::uuid);
  r := public.svc_claim_username_activation(dewi);
  if not (r ->> 'ok')::boolean then raise exception 'released code not reusable: %', r; end if;
  r := public.svc_claim_username_activation(dewi);
  if (r ->> 'ok')::boolean then raise exception 'username code reused'; end if;
end $$;

-- Rate limit.
do $$
declare k text := repeat('a', 64); i integer; allowed boolean;
begin
  for i in 1..5 loop allowed := public.svc_note_attempt(k, 'activation_code', 600, 5); end loop;
  if not allowed then raise exception 'limit hit too early'; end if;
  if public.svc_note_attempt(k, 'activation_code', 600, 5) then raise exception 'limit not enforced'; end if;
end $$;
reset role;

-- Overlapping active memberships are refused by the database.
do $$ begin
  begin
    insert into private.student_memberships (account_id, school_id, class_id, level) values
      ('73000000-0000-0000-0000-000000000001', '71000000-0000-0000-0000-000000000002', '72000000-0000-0000-0000-000000000002', 'sma');
    raise exception 'overlapping membership accepted';
  exception when exclusion_violation then null; end;
end $$;

-- Class must belong to the membership's school.
do $$ begin
  begin
    insert into private.student_memberships (account_id, school_id, class_id, level, status) values
      ('73000000-0000-0000-0000-000000000002', '71000000-0000-0000-0000-000000000001', '72000000-0000-0000-0000-000000000002', 'sma', 'pending');
    raise exception 'cross-school class accepted';
  exception when foreign_key_violation then null; end;
end $$;

select 'student_accounts: semua pemeriksaan lulus' as result;
rollback;
