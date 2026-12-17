import 'server-only';

import { cookies } from 'next/headers';
import { createAdminClient, internalEmail } from '../supabase/admin';
import { createSupabaseClient } from '../supabase/server';
import { authSecret, cookieBase, seal, unseal } from './signed-cookie';
import type { GoogleIdentity } from './google';

// Makes sure the auth user for a provisioned account exists (id = account id, internal address
// that never receives mail). With a password, sets it. Returns the sign-in email or null.
export async function ensureAuthUser(accountId: string, password?: string): Promise<string | null> {
  const admin = createAdminClient();
  if (!admin || !/^[0-9a-f-]{36}$/.test(accountId)) return null;
  const existing = await admin.auth.admin.getUserById(accountId);
  let email = existing.data.user?.email ?? null;
  if (!existing.data.user) {
    email = internalEmail(accountId);
    const created = await admin.auth.admin.createUser({ id: accountId, email, email_confirm: true, ...(password ? { password } : {}) });
    if (created.error) return null;
  } else if (password) {
    const updated = await admin.auth.admin.updateUserById(accountId, { password });
    if (updated.error) return null;
  }
  // Bridges the account to existing features; demo flag only when the project is in demo mode.
  const prepared = await admin.rpc('svc_prepare_account_login', { p_account: accountId });
  return prepared.error ? null : email;
}

// Opens a normal Supabase session for an account that the database has already approved.
export async function startStudentSession(accountId: string): Promise<boolean> {
  const admin = createAdminClient();
  const client = await createSupabaseClient();
  if (!admin || !client) return false;
  const email = await ensureAuthUser(accountId);
  if (!email) return false;
  // One-time token generated and redeemed on the server; it is never sent anywhere.
  const link = await admin.auth.admin.generateLink({ type: 'magiclink', email });
  const tokenHash = link.data?.properties?.hashed_token;
  if (link.error || !tokenHash) return false;
  // Replace whatever session this browser had before, including a classroom expiry marker.
  await client.auth.signOut({ scope: 'local' }).catch(() => undefined);
  (await cookies()).set('savora_kelas_habis', '', { ...cookieBase, maxAge: 0 });
  const verified = await client.auth.verifyOtp({ type: 'email', token_hash: tokenHash });
  return !verified.error && verified.data.session?.user.id === accountId;
}

// Activation session: proves a verified, not-yet-linked Google identity for 15 minutes.
// It is a signed cookie, not a Supabase session, so no student API accepts it.
export const activationCookie = 'savora_aktivasi';
export const activationTtl = 15 * 60;

export type ActivationSession = GoogleIdentity & {
  id: string;
  codeHash?: string;
  level?: 'smp' | 'sma';
};

export async function readActivation(): Promise<(ActivationSession & { exp: number }) | null> {
  const secret = authSecret();
  if (!secret) return null;
  const data = unseal<ActivationSession>((await cookies()).get(activationCookie)?.value, secret);
  return data && typeof data.subject === 'string' && typeof data.id === 'string' ? data : null;
}

export async function writeActivation(session: ActivationSession, ttl = activationTtl) {
  const secret = authSecret();
  if (!secret) return false;
  (await cookies()).set(activationCookie, seal(session, ttl, secret), { ...cookieBase, maxAge: ttl });
  return true;
}

export async function clearActivation() {
  (await cookies()).set(activationCookie, '', { ...cookieBase, maxAge: 0 });
}
