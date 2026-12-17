-- SAVORA v2 tahap 10: sekolah menerbitkan dan mencabut kartu QR siswa SD. Aditif.
-- The card holds only a random token; the database keeps its SHA-256 hash. A card replaces typing
-- the username and never opens a session alone: PIN and a registered device are still required.
-- Who may issue: the same staff who may issue SD device codes (admin, recovery officer, homeroom
-- teacher of the student's class), with MFA. Issuing a new card revokes the student's old cards.

create or replace function public.admin_issue_card(p_school uuid, p_account uuid, p_token_hash text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_status text; v_level text; v_username text; v_school text;
begin
  if not private.staff_may(p_school, p_account, 'device') then
    return private.deny(p_school, 'issue_card');
  end if;
  if p_token_hash !~ '^[0-9a-f]{64}$' then return jsonb_build_object('ok', false, 'reason', 'invalid'); end if;
  select a.status, a.username into v_status, v_username from private.accounts a where a.id = p_account;
  select m.level into v_level from private.active_memberships(p_account) m where m.school_id = p_school;
  if v_status is distinct from 'active' then return jsonb_build_object('ok', false, 'reason', 'not_active'); end if;
  if v_level is distinct from 'sd' then return jsonb_build_object('ok', false, 'reason', 'sd_only'); end if;
  update private.student_cards set revoked_at = now() where account_id = p_account and revoked_at is null;
  insert into private.student_cards (account_id, token_hash) values (p_account, p_token_hash);
  select s.name into v_school from private.schools s where s.id = p_school;
  perform private.audit('card_issued', 'account', p_account, jsonb_build_object('role', private.staff_role(p_school)));
  return jsonb_build_object('ok', true, 'username', v_username, 'school', v_school);
end $$;

create or replace function public.admin_revoke_card(p_school uuid, p_account uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_count integer;
begin
  if not private.staff_may(p_school, p_account, 'device') then
    return private.deny(p_school, 'revoke_card');
  end if;
  update private.student_cards set revoked_at = now() where account_id = p_account and revoked_at is null;
  get diagnostics v_count = row_count;
  perform private.audit('card_revoked', 'account', p_account, jsonb_build_object('count', v_count));
  return jsonb_build_object('ok', true, 'revoked', v_count);
end $$;

-- Whether each student of the school currently has an active card (no token, no hash).
create or replace function public.admin_card_status(p_school uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not (private.mfa_ok() and private.staff_role(p_school) is not null) then
    return private.deny(p_school, 'card_status');
  end if;
  return jsonb_build_object('ok', true, 'accounts', coalesce((
    select jsonb_agg(distinct c.account_id)
    from private.student_cards c
    join private.active_memberships(c.account_id) m on m.school_id = p_school
    where c.revoked_at is null
      and (private.staff_role(p_school) in ('school_admin', 'recovery_officer')
           or m.class_id = any (private.homeroom_classes(p_school)))), '[]'::jsonb));
end $$;

revoke all on function public.admin_issue_card(uuid, uuid, text), public.admin_revoke_card(uuid, uuid),
  public.admin_card_status(uuid) from public, anon;
grant execute on function public.admin_issue_card(uuid, uuid, text), public.admin_revoke_card(uuid, uuid),
  public.admin_card_status(uuid) to authenticated;
