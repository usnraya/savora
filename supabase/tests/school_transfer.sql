-- Disposable or demo database only. Apply migrations through 20261215000015 first.
-- Fictional fixtures; everything is rolled back.
begin;

insert into private.schools (id, name, status) values
  ('a5000000-0000-0000-0000-000000000001', 'SMP Fiktif Uji Lama', 'verified'),
  ('a5000000-0000-0000-0000-000000000002', 'SMA Fiktif Uji Baru', 'verified');
insert into private.school_classes (id, school_id, level, name, academic_year) values
  ('a5100000-0000-0000-0000-000000000001', 'a5000000-0000-0000-0000-000000000001', 'smp', '9A', '2026/2027'),
  ('a5100000-0000-0000-0000-000000000002', 'a5000000-0000-0000-0000-000000000002', 'sma', '10A', '2026/2027');
-- E: existing SMP student with personal Google only. F: existing student with password.
-- P, P2: placeholders created by the new school's import.
insert into private.accounts (id, username, display_name, status) values
  ('a5200000-0000-0000-0000-00000000000e', 'ujipindahe', 'Eli', 'active'),
  ('a5200000-0000-0000-0000-00000000000f', 'ujipindahf', 'Fajar', 'active'),
  ('a5200000-0000-0000-0000-000000000001', 'ujipindahp', 'Eli', 'provisioned'),
  ('a5200000-0000-0000-0000-000000000002', 'ujipindahq', 'Fajar', 'provisioned');
insert into private.school_students (school_id, local_code, account_id, nickname) values
  ('a5000000-0000-0000-0000-000000000001', 'L01', 'a5200000-0000-0000-0000-00000000000e', 'Eli'),
  ('a5000000-0000-0000-0000-000000000002', 'B01', 'a5200000-0000-0000-0000-000000000001', 'Eli'),
  ('a5000000-0000-0000-0000-000000000002', 'B02', 'a5200000-0000-0000-0000-000000000002', 'Fajar');
insert into private.student_memberships (account_id, school_id, class_id, level, starts_on) values
  ('a5200000-0000-0000-0000-00000000000e', 'a5000000-0000-0000-0000-000000000001', 'a5100000-0000-0000-0000-000000000001', 'smp', current_date - 300),
  ('a5200000-0000-0000-0000-000000000001', 'a5000000-0000-0000-0000-000000000002', 'a5100000-0000-0000-0000-000000000002', 'sma', current_date),
  ('a5200000-0000-0000-0000-000000000002', 'a5000000-0000-0000-0000-000000000002', 'a5100000-0000-0000-0000-000000000002', 'sma', current_date);
insert into private.consents (account_id, scope, version, status) values
  ('a5200000-0000-0000-0000-00000000000e', 'student_data', 'v1', 'granted'),
  ('a5200000-0000-0000-0000-00000000000e', 'personal_google', 'v1', 'granted'),
  ('a5200000-0000-0000-0000-000000000001', 'student_data', 'v1', 'granted'),
  ('a5200000-0000-0000-0000-000000000002', 'student_data', 'v1', 'pending');
insert into private.login_policies (school_id, level, allow_personal_google, allow_institution_google, institution_domains, allow_username) values
  ('a5000000-0000-0000-0000-000000000001', 'smp', true, false, '{}', true),
  ('a5000000-0000-0000-0000-000000000002', 'sma', false, true, '{sekolah.example}', true);
insert into private.login_identities (account_id, method, issuer, subject, google_kind, email) values
  ('a5200000-0000-0000-0000-00000000000e', 'google', 'https://accounts.google.com', 'uji-sub-eli', 'personal', 'eli@gmail.example'),
  ('a5200000-0000-0000-0000-00000000000f', 'username_password', null, null, null, null);
insert into private.invitations (account_id, school_id, purpose, code_hash, expires_at) values
  ('a5200000-0000-0000-0000-000000000001', 'a5000000-0000-0000-0000-000000000002', 'activation', encode(extensions.digest('PINDAH-ELI', 'sha256'), 'hex'), now() + interval '7 days'),
  ('a5200000-0000-0000-0000-000000000002', 'a5000000-0000-0000-0000-000000000002', 'activation', encode(extensions.digest('PINDAH-FAJAR', 'sha256'), 'hex'), now() + interval '7 days');

-- Students cannot call the server-only functions.
set local role authenticated;
set local request.jwt.claims = '{"sub":"a5200000-0000-0000-0000-00000000000e","role":"authenticated"}';
do $$ begin
  begin
    perform public.svc_transfer_account('a5200000-0000-0000-0000-00000000000e', encode(extensions.digest('PINDAH-ELI', 'sha256'), 'hex'), true);
    raise exception 'student called svc_transfer_account';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

do $$
declare
  r jsonb;
  e uuid := 'a5200000-0000-0000-0000-00000000000e';
  f uuid := 'a5200000-0000-0000-0000-00000000000f';
  p uuid := 'a5200000-0000-0000-0000-000000000001';
  baru uuid := 'a5000000-0000-0000-0000-000000000002';
  code text := encode(extensions.digest('PINDAH-ELI', 'sha256'), 'hex');
begin
  -- Still enrolled at the old school: refused.
  r := public.svc_preview_transfer(e, code);
  if r ->> 'reason' is distinct from 'still_enrolled' then raise exception 'still enrolled accepted: %', r; end if;
  update private.student_memberships set ends_on = current_date - 1 where account_id = e;

  r := public.svc_preview_transfer(e, encode(extensions.digest('SALAH', 'sha256'), 'hex'));
  if r ->> 'reason' is distinct from 'invalid_code' then raise exception 'wrong code accepted: %', r; end if;

  -- Preview: SMA does not allow personal Google, so a password is needed. Nothing consumed.
  r := public.svc_preview_transfer(e, code);
  if not (r ->> 'ok')::boolean or not (r ->> 'needs_password')::boolean or (r ->> 'removed_methods')::int <> 1
     or r ->> 'school' <> 'SMA Fiktif Uji Baru' or r ? 'placeholder' then
    raise exception 'preview wrong: %', r;
  end if;

  r := public.svc_transfer_account(e, code, false);
  if r ->> 'reason' is distinct from 'needs_password' then raise exception 'transfer without password: %', r; end if;
  if exists (select 1 from private.school_students where account_id = e and school_id = baru) then raise exception 'moved without password'; end if;

  r := public.svc_transfer_account(e, code, true);
  if not (r ->> 'ok')::boolean then raise exception 'transfer failed: %', r; end if;
  if not exists (select 1 from private.school_students where account_id = e and school_id = baru and local_code = 'B01') then raise exception 'student row not moved'; end if;
  if (private.account_status(e) ->> 'state') <> 'active' or (private.account_status(e) ->> 'level') <> 'sma' then
    raise exception 'status after transfer: %', private.account_status(e);
  end if;
  if (select status from private.accounts where id = p) <> 'closed' or (select username from private.accounts where id = p) is not null then
    raise exception 'placeholder not closed';
  end if;
  if (select username from private.accounts where id = e) <> 'ujipindahe' then raise exception 'existing username changed'; end if;
  if exists (select 1 from private.login_identities where account_id = e and method = 'google' and revoked_at is null) then
    raise exception 'disallowed Google kept';
  end if;
  if not exists (select 1 from private.login_identities where account_id = e and method = 'username_password' and revoked_at is null) then
    raise exception 'password method missing';
  end if;
  if (select count(*) from private.accounts a join private.school_students st on st.account_id = a.id
      where st.school_id = baru and st.local_code = 'B01') <> 1 then raise exception 'duplicate account'; end if;

  -- Code is used up.
  r := public.svc_transfer_account(e, code, true);
  if r ->> 'reason' is distinct from 'invalid_code' then raise exception 'code reused: %', r; end if;

  -- Activated account cannot be used as a placeholder; consent still pending blocks the move.
  r := public.svc_preview_transfer(f, encode(extensions.digest('PINDAH-FAJAR', 'sha256'), 'hex'));
  if r ->> 'reason' is distinct from 'consent_pending' then raise exception 'pending consent accepted: %', r; end if;

  if not exists (select 1 from private.audit_log where actor_id = e and action = 'account_transferred'
                 and occurred_at > now() - interval '1 minute') then
    raise exception 'transfer not audited';
  end if;
end $$;

select 'school_transfer: semua pemeriksaan lulus' as result;
rollback;
