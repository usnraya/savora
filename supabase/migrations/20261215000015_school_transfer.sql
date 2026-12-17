-- SAVORA v2, Tahap 7: pindah sekolah atau naik jenjang tanpa akun ganda ("Hubungkan akun lama").
-- Procedure:
--   1. The old school ends the membership (admin_end_membership). Institution Google of the old
--      school, open codes and sessions are revoked there; personal progress stays on the account.
--   2. The new school imports the student as usual. That creates a provisioned placeholder account
--      with an activation code, because the school cannot and should not search other schools.
--   3. The student signs in with their existing account and enters the new code. The server moves
--      the new school's records (local student row, membership, consents) from the placeholder to the
--      existing account in one transaction, consumes the code and closes the placeholder.
-- The account id stays the same. Counselling notes and reports of the old school are never moved:
-- they are not linked to school records in this model. Login methods that the new school's policy
-- does not allow are revoked; if nothing would remain, a password must be set in the same step.

create or replace function private.transfer_plan(p_account uuid, p_code_hash text, p_lock boolean)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_inv private.invitations;
  v_target private.accounts;
  v_member private.student_memberships;
  v_policy private.login_policies;
  v_school private.schools;
  v_username text;
  v_revoke uuid[] := '{}';
  v_keep integer := 0;
  v_count integer;
  v_has_pin boolean;
  v_school_email text;
  i record;
begin
  if p_code_hash is null or p_code_hash !~ '^[0-9a-f]{64}$' then
    return jsonb_build_object('ok', false, 'reason', 'invalid_code');
  end if;
  if p_lock then
    perform 1 from private.accounts a where a.id = p_account for update;
    select * into v_inv from private.invitations x where x.code_hash = p_code_hash for update;
  else
    select * into v_inv from private.invitations x where x.code_hash = p_code_hash;
  end if;
  if not found or v_inv.purpose <> 'activation' or v_inv.used_at is not null or v_inv.revoked_at is not null
     or v_inv.expires_at <= now() or v_inv.account_id = p_account then
    return jsonb_build_object('ok', false, 'reason', 'invalid_code');
  end if;

  -- The code must belong to an untouched placeholder: provisioned, never signed in.
  select * into v_target from private.accounts a where a.id = v_inv.account_id;
  if v_target.status <> 'provisioned'
     or exists (select 1 from private.login_identities l where l.account_id = v_target.id) then
    return jsonb_build_object('ok', false, 'reason', 'invalid_code');
  end if;

  -- The existing account must be active and no longer enrolled anywhere.
  if not exists (select 1 from private.accounts a where a.id = p_account and a.status = 'active') then
    return jsonb_build_object('ok', false, 'reason', 'account_unavailable');
  end if;
  if exists (select 1 from private.active_memberships(p_account))
     or exists (select 1 from private.student_memberships m where m.account_id = p_account and m.status = 'pending') then
    return jsonb_build_object('ok', false, 'reason', 'still_enrolled');
  end if;
  if exists (select 1 from private.school_students st where st.account_id = p_account and st.school_id = v_inv.school_id) then
    -- Returning to a school that already knows this account: needs a person to look at it.
    return jsonb_build_object('ok', false, 'reason', 'needs_review');
  end if;

  select * into v_school from private.schools s where s.id = v_inv.school_id;
  if v_school.status is distinct from 'verified' then
    return jsonb_build_object('ok', false, 'reason', 'school_unavailable');
  end if;
  select count(*) into v_count from private.active_memberships(v_target.id) m where m.school_id = v_inv.school_id;
  if v_count <> 1 then return jsonb_build_object('ok', false, 'reason', 'membership_unavailable'); end if;
  select * into v_member from private.active_memberships(v_target.id) m where m.school_id = v_inv.school_id;
  if not private.consent_granted(v_target.id, 'student_data') then
    return jsonb_build_object('ok', false, 'reason', 'consent_pending');
  end if;

  select a.username into v_username from private.accounts a where a.id = p_account;
  v_has_pin := exists (select 1 from private.login_identities l where l.account_id = p_account
    and l.method = 'sd_pin' and l.revoked_at is null);

  if v_member.level = 'sd' then
    -- SD keeps its PIN; other methods do not apply to SD.
    if not v_has_pin then return jsonb_build_object('ok', false, 'reason', 'needs_review'); end if;
    select coalesce(array_agg(l.id), '{}') into v_revoke from private.login_identities l
      where l.account_id = p_account and l.method <> 'sd_pin' and l.revoked_at is null;
    v_keep := 1;
  else
    v_policy := private.current_login_policy(v_inv.school_id, v_member.level);
    select st.school_email into v_school_email from private.school_students st
      where st.account_id = v_target.id and st.school_id = v_inv.school_id;
    for i in select * from private.login_identities l where l.account_id = p_account and l.revoked_at is null loop
      if i.method = 'username_password' and (v_policy.id is null or v_policy.allow_username) then
        v_keep := v_keep + 1;
      elsif i.method = 'google' and i.google_kind = 'personal' and v_policy.id is not null
            and v_policy.allow_personal_google and private.consent_granted(v_target.id, 'personal_google') then
        v_keep := v_keep + 1;
      elsif i.method = 'google' and i.google_kind = 'institution' and v_policy.id is not null
            and v_policy.allow_institution_google
            and lower(i.hosted_domain) = any (select lower(d) from unnest(v_policy.institution_domains) d)
            and v_school_email is not null and lower(i.email) = lower(v_school_email) then
        v_keep := v_keep + 1;
      else
        v_revoke := array_append(v_revoke, i.id);
      end if;
    end loop;
    if v_keep = 0 and (v_username is null or (v_policy.id is not null and not v_policy.allow_username)) then
      return jsonb_build_object('ok', false, 'reason', 'needs_review');
    end if;
  end if;

  return jsonb_build_object('ok', true, 'invitation_id', v_inv.id, 'placeholder', v_target.id,
    'school', v_school.name, 'level', v_member.level, 'username', v_username,
    'needs_password', v_keep = 0, 'revoke', to_jsonb(v_revoke), 'removed_methods', cardinality(v_revoke));
end $$;

-- Preview for the signed-in student: where the code leads and what changes. Consumes nothing.
create or replace function public.svc_preview_transfer(p_account uuid, p_code_hash text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v jsonb;
begin
  v := private.transfer_plan(p_account, p_code_hash, false);
  return v - 'invitation_id' - 'placeholder' - 'revoke';
end $$;

-- Moves the new school's records onto the existing account. One transaction; concurrent calls
-- serialize on the invitation and account locks, so a code is used at most once.
-- p_password_ready: the server has already stored a new password for this account (only needed when
-- the plan says needs_password).
create or replace function public.svc_transfer_account(p_account uuid, p_code_hash text, p_password_ready boolean)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v jsonb;
  v_placeholder uuid;
  v_school uuid;
begin
  v := private.transfer_plan(p_account, p_code_hash, true);
  if not (v ->> 'ok')::boolean then return v; end if;
  if (v ->> 'needs_password')::boolean and not coalesce(p_password_ready, false) then
    return jsonb_build_object('ok', false, 'reason', 'needs_password');
  end if;
  v_placeholder := (v ->> 'placeholder')::uuid;
  select x.school_id into v_school from private.invitations x where x.id = (v ->> 'invitation_id')::uuid;

  update private.school_students set account_id = p_account where account_id = v_placeholder;
  update private.student_memberships set account_id = p_account where account_id = v_placeholder;
  -- Consents recorded by the new school move with the student; older consents stay as history.
  update private.consents set account_id = p_account where account_id = v_placeholder;
  update private.invitations set used_at = now() where id = (v ->> 'invitation_id')::uuid and used_at is null;
  if not found then raise exception 'Invitation already used' using errcode = '40001'; end if;
  update private.invitations set revoked_at = now()
    where account_id = v_placeholder and used_at is null and revoked_at is null;
  update private.student_cards set revoked_at = now() where account_id = v_placeholder and revoked_at is null;
  update private.accounts set status = 'closed', username = null, updated_at = now() where id = v_placeholder;

  update private.login_identities set revoked_at = now()
    where account_id = p_account and revoked_at is null
      and id = any (select jsonb_array_elements_text(v -> 'revoke')::uuid);
  if (v ->> 'needs_password')::boolean then
    insert into private.login_identities (account_id, method) values (p_account, 'username_password');
  end if;

  perform private.audit_as(p_account, 'account_transferred', 'school', v_school,
    jsonb_build_object('level', v ->> 'level', 'removed_methods', v -> 'removed_methods'));
  return jsonb_build_object('ok', true, 'level', v ->> 'level');
exception when unique_violation or exclusion_violation then
  insert into private.identity_conflicts (kind, account_id, school_id) values ('membership_overlap', p_account, v_school);
  return jsonb_build_object('ok', false, 'reason', 'needs_review');
end $$;

revoke all on function private.transfer_plan(uuid, text, boolean) from public, anon, authenticated;
revoke all on function public.svc_preview_transfer(uuid, text), public.svc_transfer_account(uuid, text, boolean)
  from public, anon, authenticated;
grant execute on function public.svc_preview_transfer(uuid, text), public.svc_transfer_account(uuid, text, boolean)
  to service_role;
