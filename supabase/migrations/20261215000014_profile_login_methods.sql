-- SAVORA v2, Tahap 6: cara masuk dikelola dari Profil.
-- An already-active account can add Google, remove Google, or add a username + password, but only
-- after re-verification on the server (password re-entry or a fresh Google sign-in of a Google
-- identity that already belongs to this account). The server calls these svc_* functions with the
-- account id taken from the signed-in Supabase session, never from client input.
-- Rules:
--   * Linking Google follows the same school policy as first activation (level, personal Google
--     permission + consent, institution domain + verified school email). No code is needed because
--     the account is already proven.
--   * A Google identity owned by another account is never moved or merged; a conflict is recorded.
--   * Google can only be removed while another working login method stays active.
--   * Removed links keep their row (revoked) so the identity is not silently reused elsewhere; the
--     same account may re-link it later.

-- Login methods of the signed-in account, without secrets. Email is shown masked.
create or replace function public.my_login_methods()
returns table (id uuid, method text, google_kind text, email_hint text, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select i.id, i.method, i.google_kind,
    case when i.email is null then null
      else left(split_part(i.email, '@', 1), 2) || '•••@' || split_part(i.email, '@', 2) end,
    i.created_at
  from private.login_identities i
  where i.account_id = (select auth.uid()) and i.revoked_at is null
  order by i.created_at
$$;

-- What the Profil page may offer. Read-only; decisions are repeated in the svc_* functions.
create or replace function public.my_login_options() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_member private.student_memberships;
  v_policy private.login_policies;
  v_username text;
begin
  if v_uid is null then return jsonb_build_object('state', 'no_account'); end if;
  if (private.account_status(v_uid) ->> 'state') <> 'active' then
    return jsonb_build_object('state', private.account_status(v_uid) ->> 'state');
  end if;
  select * into v_member from private.active_memberships(v_uid) limit 1;
  select a.username into v_username from private.accounts a where a.id = v_uid;
  if v_member.level = 'sd' then
    return jsonb_build_object('state', 'active', 'level', 'sd', 'google', false, 'username', false);
  end if;
  v_policy := private.current_login_policy(v_member.school_id, v_member.level);
  return jsonb_build_object('state', 'active', 'level', v_member.level,
    'username_name', v_username,
    'google', coalesce(v_policy.allow_personal_google or v_policy.allow_institution_google, false),
    'username', v_username is not null and (v_policy.id is null or v_policy.allow_username));
end $$;

-- Which Google identity of this account was used, if any. Used to accept a fresh Google sign-in as
-- re-verification. Returns false for unknown, revoked or foreign identities.
create or replace function public.svc_google_belongs_to(p_account uuid, p_issuer text, p_subject text)
returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.login_identities i
    where i.account_id = p_account and i.issuer = p_issuer and i.subject = p_subject and i.revoked_at is null)
$$;

create or replace function public.svc_has_password_login(p_account uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.login_identities i
    where i.account_id = p_account and i.method = 'username_password' and i.revoked_at is null)
    and exists (select 1 from private.accounts a where a.id = p_account and a.status = 'active')
$$;

-- Links a verified Google identity to an already-active account after re-verification.
create or replace function public.svc_link_google(p_account uuid, p_issuer text, p_subject text,
  p_google_kind text, p_email text, p_email_verified boolean, p_hosted_domain text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_member private.student_memberships;
  v_policy private.login_policies;
  v_existing private.login_identities;
  v_school_email text;
  v_count integer;
  v_had boolean;
begin
  if p_issuer is null or p_subject is null or length(p_subject) > 255
     or p_google_kind not in ('personal', 'institution') then
    return jsonb_build_object('ok', false, 'reason', 'invalid_identity');
  end if;
  -- Serialize per account so two link attempts cannot race each other.
  perform 1 from private.accounts a where a.id = p_account for update;
  if (private.account_status(p_account) ->> 'state') is distinct from 'active' then
    return jsonb_build_object('ok', false, 'reason', 'membership_unavailable');
  end if;
  select count(*) into v_count from private.active_memberships(p_account);
  if v_count <> 1 then return jsonb_build_object('ok', false, 'reason', 'membership_unavailable'); end if;
  select * into v_member from private.active_memberships(p_account);
  if v_member.level = 'sd' then return jsonb_build_object('ok', false, 'reason', 'method_not_allowed'); end if;

  select * into v_existing from private.login_identities i
    where i.issuer = p_issuer and i.subject = p_subject for update;
  v_had := found;
  if v_had and v_existing.account_id <> p_account then
    insert into private.identity_conflicts (kind, account_id, school_id)
      values ('google_already_linked', p_account, v_member.school_id);
    perform private.audit_as(p_account, 'google_link_conflict', 'account', p_account);
    return jsonb_build_object('ok', false, 'reason', 'identity_already_linked');
  end if;
  if v_had and v_existing.revoked_at is null then
    return jsonb_build_object('ok', true, 'already', true);
  end if;

  v_policy := private.current_login_policy(v_member.school_id, v_member.level);
  if v_policy.id is null then return jsonb_build_object('ok', false, 'reason', 'method_not_allowed'); end if;
  if p_google_kind = 'personal' then
    if not v_policy.allow_personal_google then
      return jsonb_build_object('ok', false, 'reason', 'personal_google_not_allowed');
    end if;
    if not private.consent_granted(p_account, 'personal_google') then
      return jsonb_build_object('ok', false, 'reason', 'consent_pending');
    end if;
  else
    if not v_policy.allow_institution_google or p_hosted_domain is null
       or not (lower(p_hosted_domain) = any (select lower(d) from unnest(v_policy.institution_domains) d)) then
      return jsonb_build_object('ok', false, 'reason', 'domain_not_allowed');
    end if;
    select st.school_email into v_school_email from private.school_students st
      where st.school_id = v_member.school_id and st.account_id = p_account;
    if not coalesce(p_email_verified, false) or v_school_email is null or p_email is null
       or lower(v_school_email) <> lower(p_email) then
      return jsonb_build_object('ok', false, 'reason', 'email_mismatch');
    end if;
  end if;

  if v_had then
    -- Same account re-links a Google identity it removed earlier.
    update private.login_identities set revoked_at = null, google_kind = p_google_kind,
      email = lower(p_email), hosted_domain = lower(p_hosted_domain)
      where id = v_existing.id;
  else
    insert into private.login_identities (account_id, method, issuer, subject, google_kind, email, hosted_domain)
      values (p_account, 'google', p_issuer, p_subject, p_google_kind, lower(p_email), lower(p_hosted_domain));
  end if;
  perform private.audit_as(p_account, 'google_linked_from_profile', 'account', p_account,
    jsonb_build_object('kind', p_google_kind));
  return jsonb_build_object('ok', true);
exception when unique_violation then
  return jsonb_build_object('ok', false, 'reason', 'identity_already_linked');
end $$;

-- Removes one Google link of this account. Refused unless another active login method remains.
create or replace function public.svc_unlink_google(p_account uuid, p_identity uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from private.accounts a where a.id = p_account for update;
  if not exists (select 1 from private.login_identities i where i.id = p_identity
                 and i.account_id = p_account and i.method = 'google' and i.revoked_at is null) then
    return jsonb_build_object('ok', false, 'reason', 'not_found');
  end if;
  if not exists (select 1 from private.login_identities i where i.account_id = p_account
                 and i.id <> p_identity and i.revoked_at is null) then
    return jsonb_build_object('ok', false, 'reason', 'last_method');
  end if;
  update private.login_identities set revoked_at = now() where id = p_identity;
  perform private.audit_as(p_account, 'google_unlinked', 'account', p_account);
  return jsonb_build_object('ok', true);
end $$;

-- Adds username + password to an active account that does not have it yet. The server sets the
-- password in Supabase Auth afterwards and calls svc_release_password_login if that fails.
create or replace function public.svc_add_password_login(p_account uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_member private.student_memberships;
  v_policy private.login_policies;
  v_username text;
  v_count integer;
begin
  perform 1 from private.accounts a where a.id = p_account for update;
  if (private.account_status(p_account) ->> 'state') is distinct from 'active' then
    return jsonb_build_object('ok', false, 'reason', 'membership_unavailable');
  end if;
  select count(*) into v_count from private.active_memberships(p_account);
  if v_count <> 1 then return jsonb_build_object('ok', false, 'reason', 'membership_unavailable'); end if;
  select * into v_member from private.active_memberships(p_account);
  if v_member.level = 'sd' then return jsonb_build_object('ok', false, 'reason', 'method_not_allowed'); end if;
  v_policy := private.current_login_policy(v_member.school_id, v_member.level);
  if v_policy.id is not null and not v_policy.allow_username then
    return jsonb_build_object('ok', false, 'reason', 'method_not_allowed');
  end if;
  select a.username into v_username from private.accounts a where a.id = p_account;
  if v_username is null then return jsonb_build_object('ok', false, 'reason', 'membership_unavailable'); end if;
  if exists (select 1 from private.login_identities i where i.account_id = p_account
             and i.method = 'username_password' and i.revoked_at is null) then
    return jsonb_build_object('ok', false, 'reason', 'already');
  end if;
  insert into private.login_identities (account_id, method) values (p_account, 'username_password');
  perform private.audit_as(p_account, 'password_added_from_profile', 'account', p_account);
  return jsonb_build_object('ok', true, 'username', v_username);
end $$;

create or replace function public.svc_release_password_login(p_account uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from private.login_identities
    where account_id = p_account and method = 'username_password' and revoked_at is null
      and created_at > now() - interval '5 minutes';
  perform private.audit_as(p_account, 'password_add_released', 'account', p_account);
end $$;

-- ---------------------------------------------------------------------------------------------
-- Privileges
-- ---------------------------------------------------------------------------------------------
revoke all on function public.my_login_methods(), public.my_login_options() from public, anon, authenticated;
grant execute on function public.my_login_methods(), public.my_login_options() to authenticated;

revoke all on function public.svc_google_belongs_to(uuid, text, text), public.svc_has_password_login(uuid),
  public.svc_link_google(uuid, text, text, text, text, boolean, text), public.svc_unlink_google(uuid, uuid),
  public.svc_add_password_login(uuid), public.svc_release_password_login(uuid)
  from public, anon, authenticated;
grant execute on function public.svc_google_belongs_to(uuid, text, text), public.svc_has_password_login(uuid),
  public.svc_link_google(uuid, text, text, text, text, boolean, text), public.svc_unlink_google(uuid, uuid),
  public.svc_add_password_login(uuid), public.svc_release_password_login(uuid)
  to service_role;
