import 'server-only';

import { cookies } from 'next/headers';
import { authSecret, cookieBase, seal, unseal } from './signed-cookie';

// Proof that the signed-in student re-entered their password, or signed in again with a Google
// identity of this same account, in the last 5 minutes. Bound to the account id, so it is useless
// after switching accounts. It only unlocks changes to login methods, never student data.
export const reverifyCookie = 'savora_verifikasi';
export const reverifyTtl = 5 * 60;

export async function isReverified(accountId: string): Promise<boolean> {
  const secret = authSecret();
  if (!secret) return false;
  const data = unseal<{ account: string }>((await cookies()).get(reverifyCookie)?.value, secret);
  return data?.account === accountId;
}

export function reverifyValue(accountId: string): string | null {
  const secret = authSecret();
  return secret ? seal({ account: accountId }, reverifyTtl, secret) : null;
}

export async function markReverified(accountId: string) {
  const value = reverifyValue(accountId);
  if (!value) return false;
  (await cookies()).set(reverifyCookie, value, { ...cookieBase, maxAge: reverifyTtl });
  return true;
}

export async function clearReverified() {
  (await cookies()).set(reverifyCookie, '', { ...cookieBase, maxAge: 0 });
}
