'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { createSupabaseClient } from '@/lib/supabase/server';
import { requireRole } from '@/lib/auth/authorize';
import { challenges, quizzes, type ChallengeId, type QuizId } from '@/lib/learning/content';
import { sdLessons } from '@/lib/learning/sd-lessons';
import type { QuizResult as PracticeResult } from '@/components/student-app/lesson-quiz';

const quizId = z.enum(Object.keys(quizzes) as [QuizId]);
const challengeId = z.enum(Object.keys(challenges) as [ChallengeId]);
// Length is checked against the quiz's answer key by the database.
const answersSchema = z.array(z.number().int().min(0).max(2)).min(3).max(10);

export type QuizResult = { ok: true; score: number; completed: boolean; xp: number } | { ok: false; message: string };

// Never accept XP, score, a user id, or a completion flag from the browser.
export async function submitQuiz(id: string, answers: number[]): Promise<QuizResult> {
  const parsed = z.object({ id: quizId, answers: answersSchema }).safeParse({ id, answers });
  if (!parsed.success) return { ok: false, message: 'Jawaban belum sesuai. Periksa kembali.' };
  try {
    await requireRole('student_sd');
    const client = await createSupabaseClient();
    if (!client) return { ok: false, message: 'Belum bisa menyimpan sekarang. Coba lagi sebentar, ya.' };
    const { data, error } = await client.rpc('submit_learning_quiz', { p_quiz_id: parsed.data.id, p_answers: parsed.data.answers });
    if (error?.message === 'Quiz not for this grade') return { ok: false, message: 'Latihan ini untuk kelas lain. Pilih materi untuk kelasmu.' };
    if (error || !Array.isArray(data) || !data[0]) return { ok: false, message: 'Hasilmu belum tersimpan. Coba lagi sebentar, ya.' };
    const row = data[0];
    if (typeof row.score !== 'number' || typeof row.completed !== 'boolean' || typeof row.xp_awarded !== 'number') {
      return { ok: false, message: 'Hasilnya belum bisa dibaca. Coba lagi sebentar, ya.' };
    }
    return { ok: true, score: row.score, completed: row.completed, xp: row.xp_awarded };
  } catch {
    return { ok: false, message: 'Hasil belum tersimpan. Masuk dengan akun demo SD dan coba lagi.' };
  }
}

// Shared practice screen (LessonQuiz). Only a perfect run is sent to the database, as before; the
// database re-grades it and decides the XP. Other runs are scored here from the same answer key.
export async function submitSdPractice(id: string, answers: number[]): Promise<PracticeResult> {
  const parsed = z.object({ id: quizId, answers: answersSchema }).safeParse({ id, answers });
  if (!parsed.success) return { ok: false, message: 'Jawaban belum sesuai. Periksa kembali.' };
  const questions = sdLessons[parsed.data.id].questions;
  const score = parsed.data.answers.filter((a, i) => questions[i]?.correct === a).length;
  if (score < questions.length) return { ok: true, score, completed: false, firstTime: false, xp: 0, bonus: [], totalXp: null };
  const saved = await submitQuiz(parsed.data.id, parsed.data.answers);
  if (!saved.ok) return saved;
  return { ok: true, score: saved.score, completed: saved.completed, firstTime: saved.xp > 0, xp: saved.xp, bonus: [], totalXp: null };
}

// The landing page is chosen from a fixed list, never taken from the form.
const destinations = { app: '/sd/app/bermain?tab=tantangan&pesan=', progres: '/sd/progres?pesan=' } as const;

export async function claimChallenge(formData: FormData) {
  const parsed = challengeId.safeParse(formData.get('challenge'));
  const from = formData.get('dari') === 'app' ? destinations.app : destinations.progres;
  if (!parsed.success) redirect(`${from}tidak-valid`);
  let result = 'gagal';
  try {
    await requireRole('student_sd');
    const client = await createSupabaseClient();
    if (client) {
      const { error } = await client.rpc('claim_learning_challenge', { p_challenge_id: parsed.data });
      result = error ? (error.code === '23505' ? 'sudah-ada' : 'gagal') : 'tersimpan';
    }
  } catch {
    // Do not reveal provider errors or claim success.
  }
  redirect(`${from}${result}`);
}
