'use server';

import { createClient } from '@supabase/supabase-js';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { withinLimit } from '@/lib/auth/limits';
import { passwordProblem } from '@/lib/auth/pin';
import { clearReverified, isReverified, markReverified } from '@/lib/auth/reverify';
import { ensureAuthUser } from '@/lib/auth/student-session';
import { createAdminClient } from '@/lib/supabase/admin';
import { supabaseConfig } from '@/lib/supabase/config';
import { createSupabaseClient } from '@/lib/supabase/server';

const page = '/profil/masuk';

async function currentAccount(): Promise<string | null> {
  const client = await createSupabaseClient(false);
  const user = client ? (await client.auth.getUser()).data.user : null;
  return user?.id ?? null;
}

// Re-verification by password. Checked with a throwaway client so this browser's session is not
// replaced; the extra session it creates is signed out straight away.
export async function verifyPassword(form: FormData) {
  const account = await currentAccount();
  if (!account) redirect('/app');
  const password = form.get('sandi');
  const admin = createAdminClient();
  const config = supabaseConfig();
  if (typeof password !== 'string' || !password || password.length > 1024 || !admin || !config) redirect(`${page}?galat=verifikasi`);
  if (!(await withinLimit('login', `verifikasi:${account}`, 5, 30))) redirect(`${page}?galat=terlalu-sering`);

  const has = await admin.rpc('svc_has_password_login', { p_account: account });
  const user = has.data === true ? (await admin.auth.admin.getUserById(account)).data.user : null;
  let ok = false;
  if (user?.email) {
    const probe = createClient(config.url, config.key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
    const signed = await probe.auth.signInWithPassword({ email: user.email, password });
    ok = !signed.error && signed.data.user?.id === account;
    if (signed.data.session) await probe.auth.signOut({ scope: 'local' }).catch(() => undefined);
  }
  if (!ok || !(await markReverified(account))) redirect(`${page}?galat=verifikasi`);
  redirect(`${page}?info=terverifikasi`);
}

export async function unlinkGoogle(form: FormData) {
  const account = await currentAccount();
  if (!account) redirect('/app');
  const id = form.get('id');
  const admin = createAdminClient();
  if (!admin || typeof id !== 'string' || !/^[0-9a-f-]{36}$/.test(id)) redirect(`${page}?galat=gagal`);
  if (!(await isReverified(account))) redirect(`${page}?galat=verifikasi`);
  const { data, error } = await admin.rpc('svc_unlink_google', { p_account: account, p_identity: id });
  const result = (data ?? {}) as { ok?: boolean; reason?: string };
  revalidatePath(page);
  if (error || !result.ok) redirect(`${page}?galat=${result.reason === 'last_method' ? 'cara-terakhir' : 'gagal'}`);
  redirect(`${page}?info=dilepas`);
}

export async function addPassword(form: FormData) {
  const account = await currentAccount();
  if (!account) redirect('/app');
  const admin = createAdminClient();
  if (!admin) redirect(`${page}?galat=gagal`);
  if (!(await isReverified(account))) redirect(`${page}?galat=verifikasi`);
  const password = form.get('sandi');
  const again = form.get('sandi2');
  if (typeof password !== 'string' || typeof again !== 'string') redirect(`${page}?galat=gagal`);
  if (password !== again) redirect(`${page}?galat=sandi-beda`);

  const claim = await admin.rpc('svc_add_password_login', { p_account: account });
  const result = (claim.data ?? {}) as { ok?: boolean; reason?: string; username?: string };
  if (claim.error || !result.ok || !result.username) redirect(`${page}?galat=${result.reason === 'method_not_allowed' ? 'method_not_allowed' : 'gagal'}`);
  if (passwordProblem(password, result.username)) {
    await admin.rpc('svc_release_password_login', { p_account: account });
    redirect(`${page}?galat=sandi-lemah`);
  }
  // The login method only counts once the password is really stored.
  if (!(await ensureAuthUser(account, password))) {
    await admin.rpc('svc_release_password_login', { p_account: account });
    redirect(`${page}?galat=gagal`);
  }
  revalidatePath(page);
  redirect(`${page}?info=sandi`);
}

export async function endVerification() {
  await clearReverified();
  redirect(page);
}
