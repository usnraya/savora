import 'server-only';

import { createClient } from '@supabase/supabase-js';
import { supabaseConfig } from './config';

// Service-role client for the few server-only steps (username lookup, activation claims).
// Never import this from a client component. Returns null when the key is not configured.
export function createAdminClient() {
  const config = supabaseConfig();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!config || !key) return null;
  return createClient(config.url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

// Accounts created by SAVORA sign in with an internal address that never receives mail.
export function internalEmail(accountId: string) {
  return `${accountId}@akun.savora.invalid`;
}
