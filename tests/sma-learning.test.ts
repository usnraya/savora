import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { smaLessons, smaLevelPercent, smaLevels } from '../lib/learning/sma-content';
import { lessonMeta } from '../components/student-app/lesson-meta';

const mocks = vi.hoisted(() => ({ rpc: vi.fn(), requireRole: vi.fn() }));
vi.mock('@/lib/auth/authorize', () => ({ requireRole: mocks.requireRole }));
vi.mock('@/lib/supabase/server', () => ({ createSupabaseClient: async () => ({ rpc: mocks.rpc }) }));
import { submitSmaQuiz } from '../app/sma/app/belajar/actions';

beforeEach(() => { vi.clearAllMocks(); mocks.requireRole.mockResolvedValue({ userId: 'u' }); });

describe('SMA learning action', () => {
  it('rejects unknown lessons, wrong answer counts and out-of-range indexes without calling the database', async () => {
    for (const [id, answers] of [['unknown', [0, 1, 2, 0]], ['smp-matematika', [1, 0, 1, 0]], ['sma-matematika', [0, 1, 2]], ['sma-matematika', [0, 1, 2, 4]], ['sma-matematika', [0, 1, -1, 3]]] as const) {
      expect((await submitSmaQuiz(id, [...answers])).ok).toBe(false);
    }
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it('requires an SMA student and only sends the lesson id and answers', async () => {
    mocks.rpc.mockImplementation(async (name: string) => name === 'my_sma_progress'
      ? { data: [{ total_xp: 30 }], error: null }
      : { data: [{ score: 4, completed: true, first_time: true }], error: null });
    expect(await submitSmaQuiz('sma-fisika', [1, 0, 1, 1])).toEqual({ ok: true, score: 4, completed: true, firstTime: true, xp: 10, bonus: [], totalXp: 30 });
    expect(mocks.requireRole).toHaveBeenCalledWith('student_sma');
    expect(mocks.rpc).toHaveBeenCalledWith('submit_sma_quiz', { p_quiz_id: 'sma-fisika', p_answers: [1, 0, 1, 1] });
  });

  it('gives no XP for a retry or an imperfect score', async () => {
    mocks.rpc.mockImplementation(async (name: string) => name === 'my_sma_progress'
      ? { data: [{ total_xp: 10 }], error: null }
      : { data: [{ score: 3, completed: false, first_time: false }], error: null });
    expect(await submitSmaQuiz('sma-fisika', [1, 0, 1, 0])).toMatchObject({ ok: true, xp: 0, totalXp: 10 });
  });

  it('never claims success when the database fails or the role is wrong', async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: { message: 'x' } });
    expect((await submitSmaQuiz('sma-kimia', [2, 0, 1, 1])).ok).toBe(false);
    mocks.requireRole.mockRejectedValue(new Error('denied'));
    expect((await submitSmaQuiz('sma-kimia', [2, 0, 1, 1])).ok).toBe(false);
  });
});

describe('SMA content and migration', () => {
  const sql = readFileSync('supabase/migrations/20261217000029_sma_learning.sql', 'utf8');
  const keys = readFileSync('supabase/migrations/20261217000034_four_option_quizzes.sql', 'utf8');
  it('matches every answer key and has an icon for every lesson', () => {
    expect(smaLessons).toHaveLength(7);
    for (const lesson of smaLessons) {
      expect(lesson.questions).toHaveLength(4);
      expect(keys, lesson.id).toContain(`('${lesson.id}', array[${lesson.questions.map((q) => q.correct).join(',')}]::smallint[])`);
      expect(lessonMeta[lesson.id], lesson.id).toBeDefined();
      for (const q of lesson.questions) expect(new Set(q.options).size).toBe(4);
    }
  });
  it('keeps the quiz tables free of XP; XP and levels come from migration 38 and match the app', () => {
    expect(sql.replace(/--.*$/gm, '')).not.toMatch(/\bxp\b|rank/i);
    const xp = readFileSync('supabase/migrations/20261218000038_sma_xp_rank.sql', 'utf8');
    expect(xp.replace(/\s+/g, " ")).toContain(`values ${smaLevels.map((l) => `(${l.level}, ${l.minXp})`).join(', ')}`);
    expect(xp).toMatch(/10 \* count\(\*\)/);
    expect(smaLevelPercent(30, 3)).toBe(50);
    expect(smaLevelPercent(99, 6)).toBe(100);
  });
  it('accepts answers 0-3 only in the SMP and SMA submit functions', () => {
    expect(keys.match(/not between 0 and 3/g)).toHaveLength(2);
    expect(keys).not.toMatch(/submit_quiz|submit_sd/);
  });
});
