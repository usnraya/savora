import 'server-only';

import { headers } from 'next/headers';
import { attemptKey } from './secrets';
import { createAdminClient } from '../supabase/admin';

// Network-wide brake on new accounts: 10 sign-ups per hour per source address.
export async function underSignupLimit() {
  const admin = createAdminClient();
  if (!admin) return false;
  const source = (await headers()).get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  const limit = await admin.rpc('svc_note_attempt', { p_key_hash: attemptKey('signup-ip', source), p_kind: 'activation_code', p_window_seconds: 3600, p_max: 10 });
  return !limit.error && limit.data === true;
}
