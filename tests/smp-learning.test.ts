import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { smpChallenges, smpLessons, smpLevels } from '../lib/learning/smp-content';

const mocks = vi.hoisted(() => ({ rpc: vi.fn(), requireRole: vi.fn(), redirect: vi.fn((u: string) => { throw new Error(`redirect:${u}`); }) }));
vi.mock('next/navigation', () => ({ redirect: mocks.redirect }));
vi.mock('@/lib/auth/authorize', () => ({ requireRole: mocks.requireRole }));
vi.mock('@/lib/supabase/server', () => ({ createSupabaseClient: async () => ({ rpc: mocks.rpc }) }));
import { claimSmpChallenge, submitSmpQuiz } from '../app/smp/app/progres/actions';

const form = (challenge: string) => { const f = new FormData(); f.set('challenge', challenge); return f; };
const go = (run: () => Promise<unknown>) => run().then(() => 'no-redirect', (e: Error) => e.message);
beforeEach(() => { vi.clearAllMocks(); mocks.requireRole.mockResolvedValue({ userId: 'u' }); });

describe('SMP learning action', () => {
  it('rejects unknown lessons, wrong answer counts and out-of-range indexes', async () => {
    for (const [id, answers] of [['unknown', [0, 1, 2, 0]], ['smp-matematika', [0, 1, 2]], ['smp-matematika', [0, 1, 2, 4]], ['smp-matematika', [0, 1, -1, 1]]] as const) {
      expect((await submitSmpQuiz(id, [...answers])).ok).toBe(false);
    }
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it('takes XP and score only from the server', async () => {
    mocks.rpc.mockImplementation(async (fn: string) => {
      if (fn === 'submit_smp_quiz') return { data: [{ score: 4, completed: true, xp_awarded: 10 }], error: null };
      if (fn === 'my_smp_progress') return { data: [{ total_xp: 20, claimable_challenges: ['smp-langkah-awal', 'not-a-challenge'] }], error: null };
      if (fn === 'claim_smp_challenge') return { data: 10, error: null };
      return { data: null, error: { message: 'unexpected' } };
    });
    // Completed challenges are claimed automatically; unknown ids from the server are ignored.
    expect(await submitSmpQuiz('smp-matematika', [1, 0, 1, 0])).toEqual({ ok: true, score: 4, completed: true, firstTime: true, xp: 10, bonus: [{ title: 'Langkah awal', xp: 10 }], totalXp: 30 });
    expect(mocks.rpc).toHaveBeenCalledWith('claim_smp_challenge', { p_challenge_id: 'smp-langkah-awal' });
    expect(mocks.rpc).not.toHaveBeenCalledWith('claim_smp_challenge', { p_challenge_id: 'not-a-challenge' });
    expect(mocks.requireRole).toHaveBeenCalledWith('student_smp');
    expect(mocks.rpc).toHaveBeenCalledWith('submit_smp_quiz', { p_quiz_id: 'smp-matematika', p_answers: [1, 0, 1, 0] });
  });
  it('never reports success on authorization or provider failure', async () => {
    mocks.requireRole.mockRejectedValueOnce(new Error('forbidden'));
    expect((await submitSmpQuiz('smp-matematika', [1, 0, 1, 0])).ok).toBe(false);
    mocks.rpc.mockResolvedValue({ data: null, error: { message: 'private' } });
    expect(JSON.stringify(await submitSmpQuiz('smp-matematika', [1, 0, 1, 0]))).not.toContain('private');
  });
  it('only accepts known challenge ids and maps duplicate claims', async () => {
    expect(await go(() => claimSmpChallenge(form('unknown')))).toBe('redirect:/smp/app/progres?pesan=tidak-valid');
    expect(mocks.rpc).not.toHaveBeenCalled();
    mocks.rpc.mockResolvedValueOnce({ data: 10, error: null });
    expect(await go(() => claimSmpChallenge(form('smp-langkah-awal')))).toBe('redirect:/smp/app/progres?pesan=tersimpan');
    mocks.rpc.mockResolvedValueOnce({ error: { code: '23505' } });
    expect(await go(() => claimSmpChallenge(form('smp-langkah-awal')))).toBe('redirect:/smp/app/progres?pesan=sudah-ada');
  });
});

describe('SMP content and migration', () => {
  const sql = readFileSync('supabase/migrations/20261214000008_smp_learning.sql', 'utf8');
  const keys = readFileSync('supabase/migrations/20261217000034_four_option_quizzes.sql', 'utf8');
  it('matches all six answer keys', () => {
    expect(smpLessons).toHaveLength(6);
    for (const lesson of smpLessons) {
      expect(lesson.questions).toHaveLength(4);
      expect(keys, lesson.id).toContain(`('${lesson.id}', array[${lesson.questions.map((q) => q.correct).join(',')}]::smallint[])`);
      for (const q of lesson.questions) expect(new Set(q.options).size).toBe(4);
    }
  });
  it('matches level thresholds and challenge XP', () => {
    for (const level of smpLevels) expect(sql).toContain(`(${level.level}, ${level.minXp})`);
    for (const [id, challenge] of Object.entries(smpChallenges)) expect(sql).toContain(`('${id}', ${challenge.xp},`);
  });
});
