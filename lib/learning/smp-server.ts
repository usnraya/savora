import 'server-only';

import type { SupabaseClient } from '@supabase/supabase-js';
import { call } from '@/lib/protection/rpc';
import type { Progress } from './content';

export async function loadSmpProgress(supabase: SupabaseClient): Promise<Progress | null> {
  const result = await call<Progress[]>(supabase, 'my_smp_progress');
  return result.ok && Array.isArray(result.data) && result.data[0] ? result.data[0] : null;
}
