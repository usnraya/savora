'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { withinLimit } from '@/lib/auth/limits';
import { passwordProblem } from '@/lib/auth/pin';
import { normalizeCode, sha256Hex } from '@/lib/auth/secrets';
import { authSecret, cookieBase, seal } from '@/lib/auth/signed-cookie';
import { ensureAuthUser } from '@/lib/auth/student-session';
import { readTransferStep, transferCookie, type TransferPreview } from '@/lib/auth/transfer-step';
import { createAdminClient } from '@/lib/supabase/admin';
import { createSupabaseClient } from '@/lib/supabase/server';

// Shared by "Pindah sekolah" and "Hubungkan sekolah" (same verified path, different screens).
const pages = new Set(['/pindah', '/hubungkan-sekolah']);
const pageOf = (form: FormData) => {
  const value = form.get('halaman');
  return typeof value === 'string' && pages.has(value) ? value : '/pindah';
};
const reasons = new Set(['invalid_code', 'still_enrolled', 'account_unavailable', 'school_unavailable',
  'membership_unavailable', 'consent_pending', 'needs_review', 'needs_password']);
function back(page: string, reason: string): never {
  redirect(`${page}?galat=${reasons.has(reason) || reason.startsWith('sandi-') || reason === 'terlalu-sering' ? reason : 'gagal'}`);
}

async function currentAccount() {
  const client = await createSupabaseClient(false);
  const user = client ? (await client.auth.getUser()).data.user : null;
  if (!user) redirect('/app');
  return user.id;
}

export async function previewTransfer(form: FormData) {
  const page = pageOf(form);
  const account = await currentAccount();
  const raw = form.get('kode');
  const code = typeof raw === 'string' ? normalizeCode(raw) : '';
  if (!/^[A-Z0-9]{8,16}$/.test(code)) back(page, 'invalid_code');
  const secret = authSecret();
  const admin = createAdminClient();
  if (!secret || !admin) back(page, 'gagal');
  if (!(await withinLimit('activation_code', `pindah:${account}`))) back(page, 'terlalu-sering');
  const codeHash = sha256Hex(code);
  const { data, error } = await admin.rpc('svc_preview_transfer', { p_account: account, p_code_hash: codeHash });
  const result = (data ?? {}) as TransferPreview & { ok?: boolean; reason?: string };
  if (error) back(page, 'gagal');
  if (!result.ok) back(page, result.reason ?? 'invalid_code');
  (await cookies()).set(transferCookie, seal({ account, codeHash }, 900, secret), { ...cookieBase, maxAge: 900 });
  redirect(page);
}

export async function confirmTransfer(form: FormData) {
  const page = pageOf(form);
  const account = await currentAccount();
  const step = await readTransferStep(account);
  const admin = createAdminClient();
  if (!step || !admin) redirect(page);
  // Re-check right before the move; the database repeats every check under lock.
  const preview = await admin.rpc('svc_preview_transfer', { p_account: account, p_code_hash: step.codeHash });
  const plan = (preview.data ?? {}) as TransferPreview & { ok?: boolean; reason?: string };
  if (preview.error) back(page, 'gagal');
  if (!plan.ok) back(page, plan.reason ?? 'invalid_code');

  if (plan.needs_password) {
    const password = form.get('sandi');
    const again = form.get('sandi2');
    if (typeof password !== 'string' || typeof again !== 'string' || !plan.username) back(page, 'needs_password');
    if (password !== again) back(page, 'sandi-beda');
    if (passwordProblem(password, plan.username)) back(page, 'sandi-lemah');
    // Store the password first: it only becomes a login method inside the transfer transaction.
    if (!(await ensureAuthUser(account, password))) back(page, 'gagal');
  }
  const { data, error } = await admin.rpc('svc_transfer_account', {
    p_account: account, p_code_hash: step.codeHash, p_password_ready: plan.needs_password === true,
  });
  const result = (data ?? {}) as { ok?: boolean; reason?: string };
  if (error) back(page, 'gagal');
  if (!result.ok) back(page, result.reason ?? 'gagal');
  (await cookies()).set(transferCookie, '', { ...cookieBase, maxAge: 0 });
  redirect(page === '/hubungkan-sekolah' ? '/hubungkan-sekolah?berhasil=1' : '/app');
}

export async function cancelTransfer(form: FormData) {
  (await cookies()).set(transferCookie, '', { ...cookieBase, maxAge: 0 });
  redirect(pageOf(form));
}
