import 'server-only';

import { cookies } from 'next/headers';
import { authSecret, unseal } from './signed-cookie';

// Signed 15-minute cookie between "enter code" and "create password". Holds only the code hash.
export const usernameCookie = 'savora_aktivasi_un';
export type UsernameStep = { codeHash: string; username: string; level: 'smp' | 'sma' };

export async function readUsernameStep() {
  const secret = authSecret();
  if (!secret) return null;
  return unseal<UsernameStep>((await cookies()).get(usernameCookie)?.value, secret);
}
