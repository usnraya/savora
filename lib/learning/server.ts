import 'server-only';

import { cache } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { authedClient, call } from '@/lib/protection/rpc';
import { bandOf, type Band } from './band';
import { challenges, quizzes, type ChallengeId, type Progress, type QuizId } from './content';

// Own progress, computed by the database. null = unavailable (demo off, not an SD account, error).
export async function loadProgress(supabase: SupabaseClient): Promise<Progress | null> {
  const result = await call<Progress[]>(supabase, 'my_learning_progress');
  return result.ok && Array.isArray(result.data) && result.data[0] ? result.data[0] : null;
}

export type Plan = { grade: number | null; band: Band; quizzes: QuizId[]; challenges: ChallengeId[] };

// The student's trusted grade and the quizzes and challenges of that grade, decided by the database.
// Unknown ids are dropped; an error gives an empty plan (nothing to submit), never a wider one.
export function toPlan(data: unknown): Plan {
  const raw = (data && typeof data === 'object' ? data : {}) as { grade?: unknown; quizzes?: unknown; challenges?: unknown };
  const grade = typeof raw.grade === 'number' && Number.isInteger(raw.grade) && raw.grade >= 1 && raw.grade <= 6 ? raw.grade : null;
  const list = (value: unknown) => (Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : []);
  return {
    grade,
    band: bandOf(grade),
    quizzes: list(raw.quizzes).filter((id): id is QuizId => Object.hasOwn(quizzes, id)),
    challenges: list(raw.challenges).filter((id): id is ChallengeId => Object.hasOwn(challenges, id)),
  };
}

export const loadPlan = cache(async (): Promise<Plan> => {
  const result = await call<unknown>(await authedClient(false), 'my_learning_plan');
  return toPlan(result.ok ? result.data : null);
});
