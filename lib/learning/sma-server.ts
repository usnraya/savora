import 'server-only';

import type { SupabaseClient } from '@supabase/supabase-js';
import { call } from '@/lib/protection/rpc';

// Lesson ids this SMA student has finished. An empty set when the data cannot be loaded,
// so the pages still work (everything simply shows as not done yet).
export async function loadSmaDone(supabase: SupabaseClient): Promise<Set<string>> {
  const result = await call<{ quiz_id: string }[]>(supabase, 'my_sma_learning');
  return new Set(result.ok && Array.isArray(result.data) ? result.data.map((row) => row.quiz_id) : []);
}

export type SmaProgress = { total_xp: number; level: number; level_min_xp: number; next_level_xp: number | null; completed_quizzes: string[] };

// XP and level from my_sma_progress; null when it cannot be loaded.
export async function loadSmaProgress(supabase: SupabaseClient): Promise<SmaProgress | null> {
  const result = await call<SmaProgress[]>(supabase, 'my_sma_progress');
  return result.ok && Array.isArray(result.data) && result.data[0] ? result.data[0] : null;
}
