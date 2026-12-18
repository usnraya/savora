'use server';

import { z } from 'zod';
import { requireRole } from '@/lib/auth/authorize';
import { smaQuizIds, smaXpPerLesson, type SmaQuizId } from '@/lib/learning/sma-content';
import { createSupabaseClient } from '@/lib/supabase/server';
import type { QuizResult } from '@/components/student-app/lesson-quiz';

const quizId = z.enum(smaQuizIds as [SmaQuizId, ...SmaQuizId[]]);
const answers = z.array(z.number().int().min(0).max(3)).length(4);

// Only the lesson id and answer indexes cross the boundary; the server decides identity, score and XP.
export async function submitSmaQuiz(id: string, picked: number[]): Promise<QuizResult> {
  const parsed = z.object({ id: quizId, picked: answers }).safeParse({ id, picked });
  if (!parsed.success) return { ok: false, message: 'Jawaban belum sesuai. Periksa kembali.' };
  try {
    await requireRole('student_sma');
    const client = await createSupabaseClient();
    if (!client) return { ok: false, message: 'Belum bisa menyimpan sekarang. Coba lagi sebentar, ya.' };
    const { data, error } = await client.rpc('submit_sma_quiz', { p_quiz_id: parsed.data.id, p_answers: parsed.data.picked });
    const row = Array.isArray(data) ? data[0] : null;
    if (error || !row || typeof row.score !== 'number' || typeof row.completed !== 'boolean' || typeof row.first_time !== 'boolean') {
      return { ok: false, message: 'Hasilmu belum tersimpan. Coba lagi sebentar, ya.' };
    }
    // XP comes from the completions table (migration 38), so the shown total is read back, never computed here.
    const xp = row.completed && row.first_time ? smaXpPerLesson : 0;
    const progress = await client.rpc('my_sma_progress');
    const now = Array.isArray(progress.data) ? progress.data[0] : null;
    const totalXp = typeof now?.total_xp === 'number' ? now.total_xp : null;
    return { ok: true, score: row.score, completed: row.completed, firstTime: row.first_time, xp, bonus: [], totalXp };
  } catch {
    return { ok: false, message: 'Hasil belum tersimpan. Masuk dengan akun SMA dan coba lagi.' };
  }
}
