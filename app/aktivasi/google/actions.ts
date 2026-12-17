'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { attemptKey, normalizeCode, sha256Hex } from '@/lib/auth/secrets';
import { clearActivation, readActivation, startStudentSession, writeActivation, type ActivationSession } from '@/lib/auth/student-session';
import { createAdminClient } from '@/lib/supabase/admin';

const page = '/aktivasi/google';
const reasons = new Set(['invalid_code', 'personal_google_not_allowed', 'domain_not_allowed', 'email_mismatch',
  'method_not_allowed', 'consent_pending', 'school_unavailable', 'membership_unavailable', 'identity_already_linked']);

function fail(reason: string): never {
  redirect(`${page}?galat=${reasons.has(reason) ? reason : 'gagal'}`);
}

// Keeps only the verified Google identity, dropping any checked code.
function identityOf(a: ActivationSession): ActivationSession {
  return { id: a.id, issuer: a.issuer, subject: a.subject, email: a.email, emailVerified: a.emailVerified, hostedDomain: a.hostedDomain, kind: a.kind };
}

function remaining(exp: number) {
  return Math.max(1, exp - Math.floor(Date.now() / 1000));
}

async function underLimit(subject: string) {
  const admin = createAdminClient();
  if (!admin) return false;
  const source = (await headers()).get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  const checks = await Promise.all([
    admin.rpc('svc_note_attempt', { p_key_hash: attemptKey('act-sub', subject), p_kind: 'activation_code', p_window_seconds: 900, p_max: 5 }),
    admin.rpc('svc_note_attempt', { p_key_hash: attemptKey('act-ip', source), p_kind: 'activation_code', p_window_seconds: 900, p_max: 30 }),
  ]);
  return checks.every((check) => !check.error && check.data === true);
}

// Step 1: check the code without consuming it. The code itself never leaves the server.
export async function submitCode(formData: FormData) {
  const activation = await readActivation();
  if (!activation) redirect(page);
  const raw = formData.get('kode');
  const code = typeof raw === 'string' ? normalizeCode(raw) : '';
  if (!/^[A-Z0-9]{8,16}$/.test(code)) fail('invalid_code');
  if (!(await underLimit(activation.subject))) redirect(`${page}?galat=terlalu-sering`);
  const admin = createAdminClient();
  if (!admin) fail('gagal');
  const codeHash = sha256Hex(code);
  const { data, error } = await admin.rpc('svc_check_activation', {
    p_code_hash: codeHash, p_method: 'google', p_google_kind: activation.kind, p_email: activation.email,
    p_email_verified: activation.emailVerified, p_hosted_domain: activation.hostedDomain,
  });
  if (error || !data) fail('gagal');
  const result = data as { ok?: boolean; reason?: string; level?: string };
  if (!result.ok) fail(result.reason ?? 'invalid_code');
  if (result.level !== 'smp' && result.level !== 'sma') fail('method_not_allowed');
  await writeActivation({ ...identityOf(activation), codeHash, level: result.level }, remaining(activation.exp));
  redirect(page);
}

// Step 2: link and consume the code in one database transaction, then open the student session.
export async function confirmLink() {
  const activation = await readActivation();
  if (!activation?.codeHash) redirect(page);
  const admin = createAdminClient();
  if (!admin) fail('gagal');
  const { data, error } = await admin.rpc('svc_claim_google_activation', {
    p_code_hash: activation.codeHash, p_issuer: activation.issuer, p_subject: activation.subject,
    p_google_kind: activation.kind, p_email: activation.email, p_email_verified: activation.emailVerified,
    p_hosted_domain: activation.hostedDomain,
  });
  const result = (data ?? {}) as { ok?: boolean; reason?: string; account_id?: string; level?: string };
  if (error || !result.ok || !result.account_id) {
    await writeActivation(identityOf(activation), remaining(activation.exp));
    fail(error ? 'gagal' : result.reason ?? 'invalid_code');
  }
  await clearActivation();
  // The link is committed. If the session cannot start, signing in with Google again works.
  if (!(await startStudentSession(result.account_id))) redirect(`/masuk?jenjang=${result.level === 'sma' ? 'sma' : 'smp'}&galat=masuk-ulang`);
  redirect(result.level === 'sma' ? '/rise' : '/connect');
}

export async function changeCode() {
  const activation = await readActivation();
  if (activation) await writeActivation(identityOf(activation), remaining(activation.exp));
  redirect(page);
}

export async function cancelActivation() {
  await clearActivation();
  redirect('/app');
}
