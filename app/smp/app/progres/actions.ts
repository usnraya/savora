'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { requireRole } from '@/lib/auth/authorize';
import { smpChallenges, smpQuizIds, type SmpChallengeId, type SmpQuizId } from '@/lib/learning/smp-content';
import { createSupabaseClient } from '@/lib/supabase/server';
import type { QuizResult } from '@/components/student-app/lesson-quiz';

const quizId = z.enum(smpQuizIds as [SmpQuizId, ...SmpQuizId[]]);
const challengeId = z.enum(Object.keys(smpChallenges) as [SmpChallengeId]);
const answers = z.array(z.number().int().min(0).max(3)).length(4);

export type SmpQuizResult = QuizResult;

// Only the lesson id and answer indexes cross the boundary; the server decides identity, score and XP.
export async function submitSmpQuiz(id: string, picked: number[]): Promise<SmpQuizResult> {
  const parsed = z.object({ id: quizId, picked: answers }).safeParse({ id, picked });
  if (!parsed.success) return { ok: false, message: 'Jawaban belum sesuai. Periksa kembali.' };
  try {
    await requireRole('student_smp');
    const client = await createSupabaseClient();
    if (!client) return { ok: false, message: 'Belum bisa menyimpan sekarang. Coba lagi sebentar, ya.' };
    const { data, error } = await client.rpc('submit_smp_quiz', { p_quiz_id: parsed.data.id, p_answers: parsed.data.picked });
    const row = Array.isArray(data) ? data[0] : null;
    if (error || !row || typeof row.score !== 'number' || typeof row.completed !== 'boolean' || typeof row.xp_awarded !== 'number') {
      return { ok: false, message: 'Hasilmu belum tersimpan. Coba lagi sebentar, ya.' };
    }
    // Challenges this result completes are claimed right away, so the student never has to collect them.
    const bonus: { title: string; xp: number }[] = [];
    let totalXp: number | null = null;
    const progress = await client.rpc('my_smp_progress');
    const now = Array.isArray(progress.data) ? progress.data[0] : null;
    const claimable: unknown[] = Array.isArray(now?.claimable_challenges) ? now.claimable_challenges : [];
    for (const raw of claimable) {
      const id = challengeId.safeParse(raw);
      if (!id.success) continue;
      const claimed = await client.rpc('claim_smp_challenge', { p_challenge_id: id.data });
      if (!claimed.error) bonus.push({ title: smpChallenges[id.data].title, xp: typeof claimed.data === 'number' ? claimed.data : smpChallenges[id.data].xp });
    }
    if (typeof now?.total_xp === 'number') totalXp = now.total_xp + bonus.reduce((sum, b) => sum + b.xp, 0);
    return { ok: true, score: row.score, completed: row.completed, firstTime: row.xp_awarded > 0, xp: row.xp_awarded, bonus, totalXp };
  } catch {
    return { ok: false, message: 'Hasil belum tersimpan. Masuk dengan akun demo SMP dan coba lagi.' };
  }
}

export async function claimSmpChallenge(formData: FormData) {
  const parsed = challengeId.safeParse(formData.get('challenge'));
  if (!parsed.success) redirect('/smp/app/progres?pesan=tidak-valid');
  let result = 'gagal';
  try {
    await requireRole('student_smp');
    const client = await createSupabaseClient();
    if (client) {
      const { error } = await client.rpc('claim_smp_challenge', { p_challenge_id: parsed.data });
      result = error ? (error.code === '23505' ? 'sudah-ada' : 'gagal') : 'tersimpan';
    }
  } catch {
    // Never reveal provider details or claim success.
  }
  redirect(`/smp/app/progres?pesan=${result}`);
}
