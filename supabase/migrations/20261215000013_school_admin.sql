-- SAVORA v2: portal admin sekolah. Impor siswa dengan pratinjau, kode individual, kebijakan login,
-- persetujuan, dan pengakhiran keanggotaan. Aditif. Rollback: docs/student-accounts.md.
--
-- Every function checks that the caller has an active school_admin assignment for that exact,
-- verified school. A refusal is audited and returned as {ok:false} (not raised), so the audit row
-- survives. School identity always comes from the assignment, never from client input alone.

create or replace function private.is_school_admin(p_school uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select (select auth.uid()) is not null and exists (
    select 1 from private.staff_assignments s join private.schools sc on sc.id = s.school_id
    where s.user_id = (select auth.uid()) and s.school_id = p_school and s.role = 'school_admin'
      and sc.status = 'verified' and s.starts_on <= current_date and (s.ends_on is null or s.ends_on >= current_date))
$$;

create or replace function private.deny(p_school uuid, p_action text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform private.audit('school_access_denied', 'school', p_school, jsonb_build_object('action', p_action));
  return jsonb_build_object('ok', false, 'reason', 'forbidden');
end $$;

create or replace function private.school_owns_account(p_school uuid, p_account uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.school_students st where st.school_id = p_school and st.account_id = p_account)
$$;

-- Readable, unique, non-identifying usernames such as awan274.
create or replace function private.new_username() returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  words text[] := array['awan','bintang','pelangi','embun','samudra','angin','pohon','bulan','surya','telaga',
                        'merpati','kenari','rimba','padi','mutiara','pelita','tunas','cahaya','ombak','lembah'];
  candidate text;
begin
  for i in 1..50 loop
    candidate := words[1 + floor(random() * array_length(words, 1))::int] || (100 + floor(random() * 900))::int::text;
    if not exists (select 1 from private.accounts a where a.username = candidate) then return candidate; end if;
  end loop;
  raise exception 'Username space exhausted' using errcode = '54000';
end $$;

-- ---------------------------------------------------------------------------------------------
-- Read
-- ---------------------------------------------------------------------------------------------
create or replace function public.admin_my_schools() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', sc.id, 'name', sc.name) order by sc.name), '[]'::jsonb)
  from private.schools sc
  where private.is_school_admin(sc.id)
$$;

create or replace function public.admin_school_overview(p_school uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_school_admin(p_school) then return private.deny(p_school, 'overview'); end if;
  return jsonb_build_object('ok', true,
    'school', (select jsonb_build_object('id', sc.id, 'name', sc.name) from private.schools sc where sc.id = p_school),
    'policies', coalesce((select jsonb_agg(jsonb_build_object('level', lvl, 'policy', (
        select to_jsonb(p) - 'created_by' from private.current_login_policy(p_school, lvl) p where p.id is not null)))
      from unnest(array['smp', 'sma']) lvl), '[]'::jsonb),
    'students', coalesce((select jsonb_agg(jsonb_build_object(
        'account_id', a.id, 'local_code', st.local_code, 'nickname', st.nickname, 'username', a.username,
        'status', a.status, 'school_email', st.school_email,
        'level', m.level, 'class', c.name, 'academic_year', c.academic_year,
        'membership', case when m.id is null then 'none' when m.status = 'active' and (m.ends_on is null or m.ends_on >= current_date) then 'active' else 'ended' end,
        'consent', private.consent_granted(a.id, 'student_data'),
        'methods', coalesce((select jsonb_agg(distinct case when i.method = 'google' then 'google_' || i.google_kind else i.method end)
                    from private.login_identities i where i.account_id = a.id and i.revoked_at is null), '[]'::jsonb),
        'open_codes', coalesce((select jsonb_object_agg(inv.purpose, inv.expires_at) from private.invitations inv
                    where inv.account_id = a.id and inv.school_id = p_school and inv.used_at is null
                      and inv.revoked_at is null and inv.expires_at > now()), '{}'::jsonb))
      order by c.name nulls last, st.local_code)
      from private.school_students st
      join private.accounts a on a.id = st.account_id
      left join lateral (select * from private.student_memberships sm where sm.account_id = a.id and sm.school_id = p_school
                         order by sm.starts_on desc limit 1) m on true
      left join private.school_classes c on c.id = m.class_id
      where st.school_id = p_school), '[]'::jsonb));
end $$;

-- ---------------------------------------------------------------------------------------------
-- Import with preview. Rows: {kode_siswa, nama_panggilan, jenjang, kelas, tahun_ajaran, email_sekolah}.
-- p_commit = false only validates. Commit is refused while any row fails. Re-importing the same file
-- changes nothing; students missing from a file are never removed. Names are never used to merge.
-- ---------------------------------------------------------------------------------------------
create or replace function public.admin_import_students(p_school uuid, p_rows jsonb, p_commit boolean,
  p_consent_done boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_row jsonb;
  v_n integer := 0;
  v_code text; v_name text; v_level text; v_class text; v_year text; v_email text;
  v_errors text[];
  v_existing private.school_students;
  v_member private.student_memberships;
  v_class_id uuid;
  v_account uuid;
  v_seen text[] := '{}';
  v_report jsonb := '[]'::jsonb;
  v_counts jsonb := jsonb_build_object('baru', 0, 'diperbarui', 0, 'tetap', 0, 'gagal', 0);
  v_status text;
begin
  if not private.is_school_admin(p_school) then return private.deny(p_school, 'import'); end if;
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) = 0 then
    return jsonb_build_object('ok', false, 'reason', 'empty');
  end if;
  if jsonb_array_length(p_rows) > 1000 then return jsonb_build_object('ok', false, 'reason', 'too_many'); end if;

  for v_row in select value from jsonb_array_elements(p_rows) loop
    v_n := v_n + 1;
    v_errors := '{}';
    v_existing := null; v_member := null; v_class_id := null; v_account := null;
    v_code := trim(coalesce(v_row ->> 'kode_siswa', ''));
    v_name := trim(coalesce(v_row ->> 'nama_panggilan', ''));
    v_level := lower(trim(coalesce(v_row ->> 'jenjang', '')));
    v_class := upper(trim(coalesce(v_row ->> 'kelas', '')));
    v_year := trim(coalesce(v_row ->> 'tahun_ajaran', ''));
    v_email := nullif(lower(trim(coalesce(v_row ->> 'email_sekolah', ''))), '');

    if v_code !~ '^[A-Za-z0-9-]{1,20}$' then v_errors := array_append(v_errors, 'kode_siswa wajib, maksimal 20 huruf/angka (simpan sebagai teks agar angka 0 di depan tetap ada)'::text); end if;
    if v_code = any (v_seen) then v_errors := array_append(v_errors, 'kode_siswa muncul lebih dari sekali di berkas ini'::text); end if;
    if length(v_name) not between 1 and 40 then v_errors := array_append(v_errors, 'nama_panggilan wajib, maksimal 40 karakter'::text); end if;
    if v_level not in ('sd', 'smp', 'sma') then v_errors := array_append(v_errors, 'jenjang harus SD, SMP, atau SMA'::text); end if;
    if v_class !~ '^[0-9]{1,2}[A-Z0-9 -]{0,8}$' then v_errors := array_append(v_errors, 'kelas seperti 2A, 8B, atau 10 IPA 1'::text); end if;
    if v_class ~ '^[0-9]{1,2}' and v_level in ('sd', 'smp', 'sma') and not (
         (v_level = 'sd' and substring(v_class from '^[0-9]{1,2}')::int between 1 and 6) or
         (v_level = 'smp' and substring(v_class from '^[0-9]{1,2}')::int between 7 and 9) or
         (v_level = 'sma' and substring(v_class from '^[0-9]{1,2}')::int between 10 and 12)) then
      v_errors := array_append(v_errors, 'tingkat kelas tidak sesuai jenjang (SD 1–6, SMP 7–9, SMA 10–12)'::text);
    end if;
    if v_year !~ '^[0-9]{4}/[0-9]{4}$' or split_part(v_year, '/', 2)::int <> split_part(v_year, '/', 1)::int + 1 then
      v_errors := array_append(v_errors, 'tahun_ajaran seperti 2026/2027'::text);
    end if;
    if v_email is not null and v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then v_errors := array_append(v_errors, 'email_sekolah tidak valid (boleh dikosongkan)'::text); end if;
    v_seen := array_append(v_seen, v_code);

    if array_length(v_errors, 1) > 0 then
      v_counts := jsonb_set(v_counts, '{gagal}', to_jsonb((v_counts ->> 'gagal')::int + 1));
      v_report := v_report || jsonb_build_object('baris', v_n + 1, 'kode', v_code, 'status', 'gagal', 'pesan', array_to_string(v_errors, '; '));
      continue;
    end if;

    select * into v_existing from private.school_students st where st.school_id = p_school and st.local_code = v_code;
    if found then
      select sm.* into v_member from private.student_memberships sm
        where sm.account_id = v_existing.account_id and sm.school_id = p_school and sm.status = 'active'
          and (sm.ends_on is null or sm.ends_on >= current_date) order by sm.starts_on desc limit 1;
      select c.id into v_class_id from private.school_classes c where c.id = v_member.class_id
        and c.level = v_level and c.name = v_class and c.academic_year = v_year;
      v_status := case when v_existing.nickname = v_name and v_existing.school_email is not distinct from v_email
                        and v_class_id is not null then 'tetap' else 'diperbarui' end;
    else
      v_status := 'baru';
    end if;

    if p_commit and v_status <> 'tetap' then
      insert into private.school_classes (school_id, level, name, academic_year) values (p_school, v_level, v_class, v_year)
        on conflict (school_id, level, name, academic_year) do nothing;
      select c.id into v_class_id from private.school_classes c
        where c.school_id = p_school and c.level = v_level and c.name = v_class and c.academic_year = v_year;
      if v_status = 'baru' then
        insert into private.accounts (username, display_name) values (private.new_username(), v_name) returning id into v_account;
        insert into private.school_students (school_id, local_code, account_id, nickname, school_email)
          values (p_school, v_code, v_account, v_name, v_email);
        insert into private.student_memberships (account_id, school_id, class_id, level) values (v_account, p_school, v_class_id, v_level);
        insert into private.consents (account_id, scope, version, status)
          values (v_account, 'student_data', 'sekolah-v1', case when p_consent_done then 'granted' else 'pending' end);
      else
        v_account := v_existing.account_id;
        update private.school_students set nickname = v_name, school_email = v_email where id = v_existing.id;
        if v_member.id is null or v_member.class_id <> v_class_id then
          -- Class change: close the old period and open a new one (history is kept).
          if v_member.id is not null then
            if v_member.starts_on < current_date then
              update private.student_memberships set ends_on = current_date - 1 where id = v_member.id;
            else
              update private.student_memberships set status = 'ended' where id = v_member.id;
            end if;
          end if;
          insert into private.student_memberships (account_id, school_id, class_id, level) values (v_account, p_school, v_class_id, v_level);
        end if;
      end if;
    end if;

    v_counts := jsonb_set(v_counts, array[v_status], to_jsonb((v_counts ->> v_status)::int + 1));
    v_report := v_report || jsonb_build_object('baris', v_n + 1, 'kode', v_code, 'status', v_status,
      'pesan', case v_status when 'baru' then 'Siswa baru, akun disiapkan' when 'diperbarui' then 'Nama, email, atau kelas diperbarui' else 'Tidak ada perubahan' end);
  end loop;

  if p_commit and (v_counts ->> 'gagal')::int > 0 then
    raise exception 'Import has failed rows' using errcode = '22023';
  end if;
  if p_commit then
    perform private.audit('students_imported', 'school', p_school, v_counts);
  end if;
  return jsonb_build_object('ok', true, 'committed', p_commit, 'counts', v_counts, 'rows', v_report);
exception when exclusion_violation then
  -- The student is active at another school: hold for review instead of moving them.
  insert into private.identity_conflicts (kind, school_id) values ('membership_overlap', p_school);
  return jsonb_build_object('ok', false, 'reason', 'membership_overlap');
end $$;

-- ---------------------------------------------------------------------------------------------
-- Codes, consent, policy, membership end
-- ---------------------------------------------------------------------------------------------
-- Code generated on the app server and shown once; only its hash is stored. Issuing replaces any
-- open code with the same purpose.
create or replace function public.admin_issue_code(p_school uuid, p_account uuid, p_purpose text,
  p_code_hash text, p_days integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_status text; v_level text; v_expires timestamptz;
begin
  if not private.is_school_admin(p_school) or not private.school_owns_account(p_school, p_account) then
    return private.deny(p_school, 'issue_code');
  end if;
  if p_purpose not in ('activation', 'reset', 'device') or p_code_hash !~ '^[0-9a-f]{64}$' or p_days not between 1 and 30 then
    return jsonb_build_object('ok', false, 'reason', 'invalid');
  end if;
  select a.status into v_status from private.accounts a where a.id = p_account;
  select m.level into v_level from private.active_memberships(p_account) m where m.school_id = p_school;
  if p_purpose = 'activation' and v_status <> 'provisioned' then return jsonb_build_object('ok', false, 'reason', 'already_active'); end if;
  if p_purpose in ('reset', 'device') and v_status <> 'active' then return jsonb_build_object('ok', false, 'reason', 'not_active'); end if;
  if p_purpose = 'device' and v_level is distinct from 'sd' then return jsonb_build_object('ok', false, 'reason', 'sd_only'); end if;
  update private.invitations set revoked_at = now()
    where account_id = p_account and purpose = p_purpose and used_at is null and revoked_at is null;
  v_expires := now() + make_interval(days => p_days);
  insert into private.invitations (account_id, school_id, purpose, code_hash, expires_at, created_by)
    values (p_account, p_school, p_purpose, p_code_hash, v_expires, (select auth.uid()));
  perform private.audit('code_issued', 'account', p_account, jsonb_build_object('purpose', p_purpose));
  return jsonb_build_object('ok', true, 'expires_at', v_expires);
end $$;

create or replace function public.admin_revoke_code(p_school uuid, p_account uuid, p_purpose text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_school_admin(p_school) or not private.school_owns_account(p_school, p_account) then
    return private.deny(p_school, 'revoke_code');
  end if;
  update private.invitations set revoked_at = now()
    where account_id = p_account and school_id = p_school and purpose = p_purpose and used_at is null and revoked_at is null;
  perform private.audit('code_revoked', 'account', p_account, jsonb_build_object('purpose', p_purpose));
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.admin_set_consent(p_school uuid, p_account uuid, p_scope text, p_granted boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_school_admin(p_school) or not private.school_owns_account(p_school, p_account) then
    return private.deny(p_school, 'consent');
  end if;
  if p_scope not in ('student_data', 'personal_google') then return jsonb_build_object('ok', false, 'reason', 'invalid'); end if;
  insert into private.consents (account_id, scope, version, status)
    values (p_account, p_scope, 'sekolah-v1', case when p_granted then 'granted' else 'withdrawn' end);
  perform private.audit('consent_recorded', 'account', p_account, jsonb_build_object('scope', p_scope, 'granted', p_granted));
  return jsonb_build_object('ok', true);
end $$;

-- A new row records each change; existing links are re-checked at the next sign-in.
create or replace function public.admin_set_login_policy(p_school uuid, p_level text, p_personal boolean,
  p_institution boolean, p_domains text[], p_username boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_domains text[];
begin
  if not private.is_school_admin(p_school) then return private.deny(p_school, 'policy'); end if;
  if p_level not in ('smp', 'sma') then return jsonb_build_object('ok', false, 'reason', 'invalid'); end if;
  select coalesce(array_agg(distinct lower(trim(d))), '{}') into v_domains from unnest(coalesce(p_domains, '{}')) d where trim(d) <> '';
  if exists (select 1 from unnest(v_domains) d where d !~ '^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$')
     or array_length(v_domains, 1) > 10 then
    return jsonb_build_object('ok', false, 'reason', 'invalid_domain');
  end if;
  if p_institution and coalesce(array_length(v_domains, 1), 0) = 0 then return jsonb_build_object('ok', false, 'reason', 'domain_required'); end if;
  if not p_username and not p_personal and not p_institution then return jsonb_build_object('ok', false, 'reason', 'no_method'); end if;
  insert into private.login_policies (school_id, level, allow_personal_google, allow_institution_google, institution_domains, allow_username, created_by)
    values (p_school, p_level, p_personal, p_institution, v_domains, p_username, (select auth.uid()));
  perform private.audit('login_policy_changed', 'school', p_school, jsonb_build_object('level', p_level, 'personal', p_personal, 'institution', p_institution, 'username', p_username));
  return jsonb_build_object('ok', true);
end $$;

-- Transfer or graduation: class access ends today, school Google links are released, sessions end.
-- Personal progress stays with the account; reports and counselling notes are never moved.
create or replace function public.admin_end_membership(p_school uuid, p_account uuid, p_reason text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_school_admin(p_school) or not private.school_owns_account(p_school, p_account) then
    return private.deny(p_school, 'end_membership');
  end if;
  if p_reason not in ('pindah', 'lulus', 'keluar') then return jsonb_build_object('ok', false, 'reason', 'invalid'); end if;
  update private.student_memberships set status = 'ended'
    where account_id = p_account and school_id = p_school and status = 'active' and starts_on >= current_date;
  update private.student_memberships set ends_on = current_date - 1
    where account_id = p_account and school_id = p_school and status = 'active' and starts_on < current_date
      and (ends_on is null or ends_on >= current_date);
  update private.login_identities set revoked_at = now()
    where account_id = p_account and method = 'google' and google_kind = 'institution' and revoked_at is null;
  update private.invitations set revoked_at = now()
    where account_id = p_account and school_id = p_school and used_at is null and revoked_at is null;
  delete from auth.sessions where user_id = p_account;
  perform private.audit('membership_ended', 'account', p_account, jsonb_build_object('reason', p_reason));
  return jsonb_build_object('ok', true);
end $$;

revoke all on function private.is_school_admin(uuid), private.deny(uuid, text), private.school_owns_account(uuid, uuid),
  private.new_username() from public, anon, authenticated;
revoke all on function public.admin_my_schools(), public.admin_school_overview(uuid),
  public.admin_import_students(uuid, jsonb, boolean, boolean),
  public.admin_issue_code(uuid, uuid, text, text, integer), public.admin_revoke_code(uuid, uuid, text),
  public.admin_set_consent(uuid, uuid, text, boolean),
  public.admin_set_login_policy(uuid, text, boolean, boolean, text[], boolean),
  public.admin_end_membership(uuid, uuid, text) from public, anon;
grant execute on function public.admin_my_schools(), public.admin_school_overview(uuid),
  public.admin_import_students(uuid, jsonb, boolean, boolean),
  public.admin_issue_code(uuid, uuid, text, text, integer), public.admin_revoke_code(uuid, uuid, text),
  public.admin_set_consent(uuid, uuid, text, boolean),
  public.admin_set_login_policy(uuid, text, boolean, boolean, text[], boolean),
  public.admin_end_membership(uuid, uuid, text) to authenticated;
