import 'server-only';

import type { SupabaseClient } from '@supabase/supabase-js';
import { call } from '@/lib/protection/rpc';

// Lesson ids this SMA student has finished. An empty set when the data cannot be loaded,
// so the pages still work (everything simply shows as not done yet).
export async function loadSmaDone(supabase: SupabaseClient): Promise<Set<string>> {
  const result = await call<{ quiz_id: string }[]>(supabase, 'my_sma_learning');
  return new Set(result.ok && Array.isArray(result.data) ? result.data.map((row) => row.quiz_id) : []);
}
