'use server';

import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { deviceLabel, ensureDeviceHash } from '@/lib/auth/device';
import { withinLimit } from '@/lib/auth/limits';
import { hashPin, passwordProblem, pinProblem } from '@/lib/auth/pin';
import { normalizeCode, sha256Hex } from '@/lib/auth/secrets';
import { authSecret, cookieBase, seal } from '@/lib/auth/signed-cookie';
import { readUsernameStep, usernameCookie } from '@/lib/auth/username-step';
import { ensureAuthUser, startStudentSession } from '@/lib/auth/student-session';
import { createAdminClient } from '@/lib/supabase/admin';
import { createSupabaseClient } from '@/lib/supabase/server';

const usernamePattern = /^[a-z][a-z0-9]{3,19}$/;
const text = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === 'string' ? value : '';
};
const codeHashOf = (raw: string) => {
  const code = normalizeCode(raw);
  return /^[A-Z0-9]{8,16}$/.test(code) ? sha256Hex(code) : null;
};
function back(page: string, reason: string): never {
  redirect(`${page}?galat=${encodeURIComponent(reason)}`);
}

// ---------------------------------------------------------------------------------------------
// SMP/SMA without Google: code → see your username → create a password
// ---------------------------------------------------------------------------------------------
const usernamePage = '/aktivasi/nama-pengguna';

export async function previewUsernameCode(form: FormData) {
  const codeHash = codeHashOf(text(form, 'kode'));
  if (!codeHash) back(usernamePage, 'invalid_code');
  const secret = authSecret();
  const admin = createAdminClient();
  if (!secret || !admin) back(usernamePage, 'gagal');
  if (!(await withinLimit('activation_code', `un:${codeHash}`))) back(usernamePage, 'terlalu-sering');
  const { data, error } = await admin.rpc('svc_preview_username_activation', { p_code_hash: codeHash });
  const result = (data ?? {}) as { ok?: boolean; reason?: string; username?: string; level?: string };
  if (error) back(usernamePage, 'gagal');
  if (!result.ok || !result.username || (result.level !== 'smp' && result.level !== 'sma')) back(usernamePage, result.reason ?? 'invalid_code');
  (await cookies()).set(usernameCookie, seal({ codeHash, username: result.username, level: result.level }, 900, secret), { ...cookieBase, maxAge: 900 });
  redirect(usernamePage);
}

export async function completeUsernameActivation(form: FormData) {
  const step = await readUsernameStep();
  if (!step) redirect(usernamePage);
  const password = text(form, 'sandi');
  const problem = passwordProblem(password, step.username) ?? (password === text(form, 'sandi2') ? null : 'beda');
  if (problem) back(usernamePage, problem === 'beda' ? 'sandi-beda' : 'sandi-lemah');
  const admin = createAdminClient();
  const client = await createSupabaseClient();
  if (!admin || !client) back(usernamePage, 'gagal');
  const { data, error } = await admin.rpc('svc_claim_username_activation', { p_code_hash: step.codeHash });
  const claim = (data ?? {}) as { ok?: boolean; reason?: string; account_id?: string; invitation_id?: string; level?: string };
  if (error || !claim.ok || !claim.account_id) back(usernamePage, error ? 'gagal' : claim.reason ?? 'invalid_code');
  // The code is claimed; if the password cannot be set, release it so it is not burnt.
  const email = await ensureAuthUser(claim.account_id, password);
  if (!email) {
    await admin.rpc('svc_release_username_claim', { p_account: claim.account_id, p_invitation: claim.invitation_id });
    back(usernamePage, 'gagal');
  }
  (await cookies()).set(usernameCookie, '', { ...cookieBase, maxAge: 0 });
  const signedIn = await client.auth.signInWithPassword({ email, password });
  redirect(signedIn.error ? `/masuk?jenjang=${claim.level === 'sma' ? 'sma' : 'smp'}&info=aktif` : claim.level === 'sma' ? '/rise' : '/connect');
}

export async function resetUsernameStep() {
  (await cookies()).set(usernameCookie, '', { ...cookieBase, maxAge: 0 });
  redirect(usernamePage);
}

// ---------------------------------------------------------------------------------------------
// SD: companion-assisted activation registers this device and a private 6-digit PIN
// ---------------------------------------------------------------------------------------------
const sdPage = '/aktivasi/sd';

function checkPins(form: FormData, page: string) {
  const pin = text(form, 'pin');
  if (pinProblem(pin)) back(page, 'pin-lemah');
  if (pin !== text(form, 'pin2')) back(page, 'pin-beda');
  return pin;
}

export async function activateSd(form: FormData) {
  const username = text(form, 'nama').trim().toLowerCase();
  const codeHash = codeHashOf(text(form, 'kode'));
  if (!usernamePattern.test(username) || !codeHash) back(sdPage, 'invalid_code');
  if (form.get('pendamping') !== 'ya') back(sdPage, 'pendamping');
  const pin = checkPins(form, sdPage);
  const admin = createAdminClient();
  if (!admin) back(sdPage, 'gagal');
  if (!(await withinLimit('activation_code', `sd:${username}`))) back(sdPage, 'terlalu-sering');
  const deviceHash = await ensureDeviceHash();
  const { data, error } = await admin.rpc('svc_claim_sd_activation', {
    p_code_hash: codeHash, p_username: username, p_device_hash: deviceHash,
    p_pin_hash: await hashPin(pin), p_label: deviceLabel((await headers()).get('user-agent')),
  });
  const result = (data ?? {}) as { ok?: boolean; reason?: string; account_id?: string };
  if (error || !result.ok || !result.account_id) back(sdPage, error ? 'gagal' : result.reason ?? 'invalid_code');
  redirect((await startStudentSession(result.account_id)) ? '/play' : '/masuk?jenjang=sd&info=aktif');
}

// New device for an active SD account, with a device code the school gives the companion.
const devicePage = '/aktivasi/perangkat';
export async function registerDevice(form: FormData) {
  const username = text(form, 'nama').trim().toLowerCase();
  const codeHash = codeHashOf(text(form, 'kode'));
  if (!usernamePattern.test(username) || !codeHash) back(devicePage, 'invalid_code');
  if (form.get('pendamping') !== 'ya') back(devicePage, 'pendamping');
  const admin = createAdminClient();
  if (!admin) back(devicePage, 'gagal');
  if (!(await withinLimit('device', username))) back(devicePage, 'terlalu-sering');
  const { data, error } = await admin.rpc('svc_register_device', {
    p_code_hash: codeHash, p_username: username, p_device_hash: await ensureDeviceHash(),
    p_label: deviceLabel((await headers()).get('user-agent')),
  });
  const result = (data ?? {}) as { ok?: boolean; reason?: string };
  if (error || !result.ok) back(devicePage, error ? 'gagal' : result.reason ?? 'invalid_code');
  redirect('/masuk?jenjang=sd&info=perangkat');
}
