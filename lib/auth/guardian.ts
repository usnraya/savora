import 'server-only';

import { cookies } from 'next/headers';
import { authSecret, cookieBase, seal, unseal } from './signed-cookie';
import type { GoogleIdentity } from './google';

// Guardian session: proves a parent's or guardian's verified Google identity for 15 minutes.
// A signed cookie only. It is never a student session and no student API accepts it; the server
// passes issuer and subject to service functions that check which children this guardian set up.
export const guardianCookie = 'savora_wali';
const ttl = 15 * 60;

export type GuardianSession = Pick<GoogleIdentity, 'issuer' | 'subject' | 'email' | 'emailVerified'>;

export async function readGuardian(): Promise<(GuardianSession & { exp: number }) | null> {
  const secret = authSecret();
  if (!secret) return null;
  const data = unseal<GuardianSession>((await cookies()).get(guardianCookie)?.value, secret);
  return data && typeof data.issuer === 'string' && typeof data.subject === 'string' ? data : null;
}

export async function writeGuardian(identity: GoogleIdentity) {
  const secret = authSecret();
  if (!secret) return false;
  const session: GuardianSession = { issuer: identity.issuer, subject: identity.subject, email: identity.email, emailVerified: identity.emailVerified };
  (await cookies()).set(guardianCookie, seal(session, ttl, secret), { ...cookieBase, maxAge: ttl });
  return true;
}

export async function clearGuardian() {
  (await cookies()).set(guardianCookie, '', { ...cookieBase, maxAge: 0 });
}

// The generated SD username, shown once after sign-up so the parent can write it down.
export const newUsernameCookie = 'savora_nama_baru';
