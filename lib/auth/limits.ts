import 'server-only';

import { headers } from 'next/headers';
import { createAdminClient } from '../supabase/admin';
import { attemptKey } from './secrets';

type Kind = 'activation_code' | 'login' | 'recovery' | 'device';

// Counts one attempt per subject and per source address. Fails closed if the check cannot run.
export async function withinLimit(kind: Kind, subject: string, perSubject = 5, perSource = 30, windowSeconds = 900) {
  const admin = createAdminClient();
  if (!admin) return false;
  const source = (await headers()).get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  const checks = await Promise.all([
    admin.rpc('svc_note_attempt', { p_key_hash: attemptKey(`${kind}-sub`, subject), p_kind: kind, p_window_seconds: windowSeconds, p_max: perSubject }),
    admin.rpc('svc_note_attempt', { p_key_hash: attemptKey(`${kind}-ip`, source), p_kind: kind, p_window_seconds: windowSeconds, p_max: perSource }),
  ]);
  return checks.every((check) => !check.error && check.data === true);
}
