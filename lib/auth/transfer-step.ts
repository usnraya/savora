import 'server-only';

import { cookies } from 'next/headers';
import { authSecret, unseal } from './signed-cookie';

// Signed 15-minute cookie between "enter the new school's code" and "confirm". Holds only the code
// hash and the account it was checked for, so it is useless after switching accounts.
export const transferCookie = 'savora_pindah';

export type TransferPreview = {
  school?: string;
  level?: 'sd' | 'smp' | 'sma';
  username?: string | null;
  needs_password?: boolean;
  removed_methods?: number;
};

export async function readTransferStep(account: string) {
  const secret = authSecret();
  if (!secret) return null;
  const data = unseal<{ account: string; codeHash: string }>((await cookies()).get(transferCookie)?.value, secret);
  return data && data.account === account && /^[0-9a-f]{64}$/.test(data.codeHash) ? data : null;
}
