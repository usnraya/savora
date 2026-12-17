-- UNVERIFIED until run. Disposable or demo database only. Apply migrations through
-- 20261215000016 first (admin functions need an aal2 session since migration 16). Fictional fixtures; everything is rolled back.
begin;

insert into auth.users (id, raw_user_meta_data, raw_app_meta_data) values
  ('91000000-0000-0000-0000-000000000001', '{}', '{}'),
  ('91000000-0000-0000-0000-000000000002', '{"role":"school_admin"}', '{}');
insert into private.schools (id, name, status) values
  ('92000000-0000-0000-0000-000000000001', 'SMP Fiktif Uji A', 'verified'),
  ('92000000-0000-0000-0000-000000000002', 'SMP Fiktif Uji B', 'verified');
insert into private.staff_assignments (user_id, school_id, role) values
  ('91000000-0000-0000-0000-000000000001', '92000000-0000-0000-0000-000000000001', 'school_admin');
-- User 2 only has client metadata claiming admin: must get nothing.

-- Test-only read access for assertions; rolled back with everything else.
grant select on private.school_students, private.accounts, private.student_memberships, private.invitations to authenticated;
grant execute on function private.consent_granted(uuid, text), private.active_memberships(uuid) to authenticated;
create policy uji_baca on private.school_students for select to authenticated using (true);
create policy uji_baca on private.accounts for select to authenticated using (true);
create policy uji_baca on private.student_memberships for select to authenticated using (true);
create policy uji_baca on private.invitations for select to authenticated using (true);

set local role authenticated;
-- Without a multi-factor session the admin is told to complete MFA and sees nothing.
set local request.jwt.claims = '{"sub":"91000000-0000-0000-0000-000000000001","role":"authenticated","aal":"aal1"}';
do $$ begin
  if public.admin_school_overview('92000000-0000-0000-0000-000000000001') ->> 'reason' is distinct from 'mfa_required' then raise exception 'admin without MFA allowed'; end if;
  if (public.admin_my_schools() -> 0 ->> 'mfa')::boolean then raise exception 'mfa flag wrong'; end if;
end $$;
set local request.jwt.claims = '{"sub":"91000000-0000-0000-0000-000000000001","role":"authenticated","aal":"aal2"}';
do $$
declare
  r jsonb;
  a uuid := '92000000-0000-0000-0000-000000000001';
  b uuid := '92000000-0000-0000-0000-000000000002';
  rows jsonb := '[
    {"kode_siswa":"0017","nama_panggilan":"Alya","jenjang":"SMP","kelas":"7A","tahun_ajaran":"2026/2027","email_sekolah":""},
    {"kode_siswa":"0031","nama_panggilan":"Bima","jenjang":"smp","kelas":"8b","tahun_ajaran":"2026/2027","email_sekolah":"bima@sekolah.example"}
  ]';
  bad jsonb := '[
    {"kode_siswa":"0017","nama_panggilan":"Alya","jenjang":"SMP","kelas":"7A","tahun_ajaran":"2026/2027"},
    {"kode_siswa":"0017","nama_panggilan":"Alya kembar","jenjang":"SMP","kelas":"7A","tahun_ajaran":"2026/2027"},
    {"kode_siswa":"0099","nama_panggilan":"","jenjang":"TK","kelas":"2A","tahun_ajaran":"2026/2028","email_sekolah":"bukan-email"},
    {"kode_siswa":"0100","nama_panggilan":"Dina","jenjang":"SMP","kelas":"2A","tahun_ajaran":"2026/2027"}
  ]';
  v_count integer;
  v_account uuid;
begin
  if jsonb_array_length(public.admin_my_schools()) <> 1 then raise exception 'admin should see exactly one school'; end if;

  -- Cross-school: refused.
  r := public.admin_school_overview(b);
  if r ->> 'reason' is distinct from 'forbidden' then raise exception 'cross-school overview allowed: %', r; end if;
  r := public.admin_import_students(b, rows, true);
  if r ->> 'reason' is distinct from 'forbidden' then raise exception 'cross-school import allowed: %', r; end if;

  -- Validation with per-row errors, nothing saved by preview.
  r := public.admin_import_students(a, bad, false);
  if (r -> 'counts' ->> 'gagal')::int <> 3 or (r -> 'counts' ->> 'baru')::int <> 1 then raise exception 'validation counts wrong: %', r; end if;
  if (select count(*) from private.school_students where school_id = a) <> 0 then raise exception 'preview saved data'; end if;

  -- Commit with failures is refused as a whole.
  begin
    perform public.admin_import_students(a, bad, true);
    raise exception 'commit with failed rows accepted';
  exception when invalid_parameter_value then null; end;

  -- Commit valid file; leading zeros kept; accounts provisioned with generated usernames.
  r := public.admin_import_students(a, rows, true, false);
  if (r -> 'counts' ->> 'baru')::int <> 2 then raise exception 'commit counts wrong: %', r; end if;
  if not exists (select 1 from private.school_students where school_id = a and local_code = '0017') then raise exception 'leading zero lost'; end if;
  select count(*) into v_count from private.accounts a2 join private.school_students st on st.account_id = a2.id
    where st.school_id = a and a2.status = 'provisioned' and a2.username ~ '^[a-z]+[0-9]{3}$';
  if v_count <> 2 then raise exception 'accounts not provisioned with usernames'; end if;
  if private.consent_granted((select account_id from private.school_students where school_id = a and local_code = '0017'), 'student_data') then
    raise exception 'consent granted without confirmation';
  end if;

  -- Re-import the same file: no duplicates.
  r := public.admin_import_students(a, rows, true);
  if (r -> 'counts' ->> 'tetap')::int <> 2 then raise exception 're-import not idempotent: %', r; end if;
  if (select count(*) from private.school_students where school_id = a) <> 2 then raise exception 'duplicate students'; end if;

  -- Promotion: class change ends old period and opens a new one.
  r := public.admin_import_students(a, '[{"kode_siswa":"0017","nama_panggilan":"Alya","jenjang":"SMP","kelas":"8A","tahun_ajaran":"2027/2028"}]', true);
  if (r -> 'counts' ->> 'diperbarui')::int <> 1 then raise exception 'promotion not detected: %', r; end if;
  select account_id into v_account from private.school_students where school_id = a and local_code = '0017';
  if (select count(*) from private.student_memberships where account_id = v_account) <> 2
     or (select count(*) from private.active_memberships(v_account)) <> 1 then
    raise exception 'membership history wrong';
  end if;

  -- Codes: own student ok, invalid purpose refused.
  r := public.admin_issue_code(a, v_account, 'activation', repeat('a', 64), 14);
  if not (r ->> 'ok')::boolean then raise exception 'issue failed: %', r; end if;
  r := public.admin_issue_code(a, v_account, 'activation', repeat('b', 64), 14);
  if (select count(*) from private.invitations where account_id = v_account and revoked_at is null and used_at is null) <> 1 then
    raise exception 'reissue did not revoke old code';
  end if;
  r := public.admin_issue_code(a, v_account, 'device', repeat('c', 64), 3);
  if r ->> 'reason' is distinct from 'not_active' then raise exception 'device code for inactive account: %', r; end if;

  -- Policy validation.
  r := public.admin_set_login_policy(a, 'smp', false, true, '{}', true);
  if r ->> 'reason' is distinct from 'domain_required' then raise exception 'institution without domain: %', r; end if;
  r := public.admin_set_login_policy(a, 'smp', true, true, array['Sekolah.Example'], true);
  if not (r ->> 'ok')::boolean then raise exception 'policy failed: %', r; end if;

  -- Ending membership removes class access.
  r := public.admin_set_consent(a, v_account, 'student_data', true);
  r := public.admin_end_membership(a, v_account, 'pindah');
  if not (r ->> 'ok')::boolean then raise exception 'end failed: %', r; end if;
  if (select count(*) from private.active_memberships(v_account)) <> 0 then raise exception 'membership still active'; end if;
  if exists (select 1 from private.invitations where account_id = v_account and used_at is null and revoked_at is null) then
    raise exception 'open codes not revoked';
  end if;
end $$;

-- User with only client metadata gets no school.
set local request.jwt.claims = '{"sub":"91000000-0000-0000-0000-000000000002","role":"authenticated","aal":"aal2"}';
do $$ begin
  if jsonb_array_length(public.admin_my_schools()) <> 0 then raise exception 'metadata granted admin'; end if;
  if public.admin_school_overview('92000000-0000-0000-0000-000000000001') ->> 'reason' is distinct from 'forbidden' then raise exception 'non-admin allowed'; end if;
end $$;
reset role;

do $$ begin
  if (select count(*) from private.audit_log where action = 'school_access_denied'
      and entity_id in ('92000000-0000-0000-0000-000000000001', '92000000-0000-0000-0000-000000000002')
      and occurred_at > now() - interval '1 minute') < 3 then
    raise exception 'denials not audited';
  end if;
end $$;

select 'school_admin: semua pemeriksaan lulus' as result;
rollback;
