'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { deviceLabel, ensureDeviceHash } from '@/lib/auth/device';
import { withinLimit } from '@/lib/auth/limits';
import { hashPin, passwordProblem, pinProblem } from '@/lib/auth/pin';
import { normalizeCode, sha256Hex } from '@/lib/auth/secrets';
import { ensureAuthUser } from '@/lib/auth/student-session';
import { createAdminClient } from '@/lib/supabase/admin';

const usernamePattern = /^[a-z][a-z0-9]{3,19}$/;
const text = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === 'string' ? value : '';
};

function back(kind: 'pin' | 'sandi', reason: string): never {
  redirect(`/pulihkan/kode?jenis=${kind}&galat=${encodeURIComponent(reason)}`);
}

function readInput(form: FormData, kind: 'pin' | 'sandi') {
  const username = text(form, 'nama').trim().toLowerCase();
  const code = normalizeCode(text(form, 'kode'));
  if (!usernamePattern.test(username) || !/^[A-Z0-9]{8,16}$/.test(code)) back(kind, 'invalid_code');
  return { username, codeHash: sha256Hex(code) };
}

// SD: one-time reset code + companion → new PIN on this device; other devices and sessions end.
export async function resetPin(form: FormData) {
  const { username, codeHash } = readInput(form, 'pin');
  if (form.get('pendamping') !== 'ya') back('pin', 'pendamping');
  const pin = text(form, 'pin');
  if (pinProblem(pin)) back('pin', 'pin-lemah');
  if (pin !== text(form, 'pin2')) back('pin', 'pin-beda');
  const admin = createAdminClient();
  if (!admin) back('pin', 'gagal');
  if (!(await withinLimit('recovery', username))) back('pin', 'terlalu-sering');
  const { data, error } = await admin.rpc('svc_reset_pin', {
    p_code_hash: codeHash, p_username: username, p_pin_hash: await hashPin(pin),
    p_device_hash: await ensureDeviceHash(), p_label: deviceLabel((await headers()).get('user-agent')),
  });
  const result = (data ?? {}) as { ok?: boolean; account_id?: string };
  if (error || !result.ok || !result.account_id) back('pin', error ? 'gagal' : 'invalid_code');
  await admin.rpc('svc_revoke_sessions', { p_account: result.account_id });
  redirect('/masuk?jenjang=sd&info=pulih');
}

// SMP/SMA: one-time reset code → new password; all existing sessions end.
export async function resetPassword(form: FormData) {
  const { username, codeHash } = readInput(form, 'sandi');
  const password = text(form, 'sandi');
  if (passwordProblem(password, username)) back('sandi', 'sandi-lemah');
  if (password !== text(form, 'sandi2')) back('sandi', 'sandi-beda');
  const admin = createAdminClient();
  if (!admin) back('sandi', 'gagal');
  if (!(await withinLimit('recovery', username))) back('sandi', 'terlalu-sering');
  const { data, error } = await admin.rpc('svc_claim_password_reset', { p_code_hash: codeHash, p_username: username });
  const claim = (data ?? {}) as { ok?: boolean; account_id?: string; invitation_id?: string };
  if (error || !claim.ok || !claim.account_id) back('sandi', error ? 'gagal' : 'invalid_code');
  if (!(await ensureAuthUser(claim.account_id, password))) {
    await admin.rpc('svc_release_password_reset', { p_account: claim.account_id, p_invitation: claim.invitation_id });
    back('sandi', 'gagal');
  }
  await admin.rpc('svc_revoke_sessions', { p_account: claim.account_id });
  redirect('/masuk?info=pulih');
}
