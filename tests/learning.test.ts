import { describe, expect, it, vi, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';

const mocks = vi.hoisted(() => ({ rpc: vi.fn(), requireRole: vi.fn(), redirect: vi.fn((u: string) => { throw new Error(`redirect:${u}`); }) }));
vi.mock('next/navigation', () => ({ redirect: mocks.redirect }));
vi.mock('@/lib/auth/authorize', () => ({ requireRole: mocks.requireRole }));
vi.mock('@/lib/supabase/server', () => ({ createSupabaseClient: async () => ({ rpc: mocks.rpc }) }));

import { claimChallenge, submitQuiz } from '../app/sd/progres/actions';
import { badges, challenges, earnedBadges, levelTitle, levels, quizzes, type Progress } from '../lib/learning/content';
import { sdLessons, specialOrder, subjectOrder } from '../lib/learning/sd-lessons';
import { bandOf } from '../lib/learning/band';
import { toPlan } from '../lib/learning/server';

const form = (challenge: string) => { const f = new FormData(); f.set('challenge', challenge); return f; };
const go = (run: () => Promise<unknown>) => run().then(() => 'no-redirect', (e: Error) => e.message);

beforeEach(() => { vi.clearAllMocks(); mocks.requireRole.mockResolvedValue({ userId: 'u' }); });

describe('submitQuiz', () => {
  it('rejects unknown quizzes and malformed answers before any call', async () => {
    for (const [id, answers] of [['tidak-ada', [0, 1, 2]], ['pertemanan', [0, 1]], ['pertemanan', [0, 1, 3]], ['pertemanan', [0, 1, 1.5]], ['pertemanan', [0, 1, -1]]] as const) {
      expect((await submitQuiz(id, [...answers])).ok).toBe(false);
    }
    expect(mocks.requireRole).not.toHaveBeenCalled();
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it('sends only the quiz id and answers, and returns the server result', async () => {
    mocks.rpc.mockResolvedValue({ data: [{ score: 3, completed: true, xp_awarded: 10 }], error: null });
    expect(await submitQuiz('pertemanan', [0, 1, 2])).toEqual({ ok: true, score: 3, completed: true, xp: 10 });
    expect(mocks.requireRole).toHaveBeenCalledWith('student_sd');
    expect(mocks.rpc).toHaveBeenCalledWith('submit_learning_quiz', { p_quiz_id: 'pertemanan', p_answers: [0, 1, 2] });
  });
  it('never reports success when the role check or database fails', async () => {
    mocks.requireRole.mockRejectedValue(new Error('Forbidden'));
    expect((await submitQuiz('pertemanan', [0, 1, 2])).ok).toBe(false);
    mocks.requireRole.mockResolvedValue({ userId: 'u' });
    mocks.rpc.mockResolvedValue({ data: null, error: { code: '42501', message: 'secret detail' } });
    const result = await submitQuiz('pertemanan', [0, 1, 2]);
    expect(result).toMatchObject({ ok: false });
    expect(JSON.stringify(result)).not.toContain('secret');
    mocks.rpc.mockResolvedValue({ data: [{ score: 'x' }], error: null });
    expect((await submitQuiz('pertemanan', [0, 1, 2])).ok).toBe(false);
  });
});

describe('claimChallenge', () => {
  it('sends app users back to the app and ignores any other destination', async () => {
    mocks.rpc.mockResolvedValue({ data: 10, error: null });
    const f = form('mulai-hebat'); f.set('dari', 'app');
    expect(await go(() => claimChallenge(f))).toBe('redirect:/sd/app/bermain?tab=tantangan&pesan=tersimpan');
    const g = form('mulai-hebat'); g.set('dari', 'https://evil.example');
    expect(await go(() => claimChallenge(g))).toBe('redirect:/sd/progres?pesan=tersimpan');
  });
  it('rejects unknown challenge ids without a database call', async () => {
    expect(await go(() => claimChallenge(form('hadiah-besar')))).toBe('redirect:/sd/progres?pesan=tidak-valid');
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it('maps success, duplicate and failure to fixed messages', async () => {
    mocks.rpc.mockResolvedValueOnce({ data: 10, error: null });
    expect(await go(() => claimChallenge(form('mulai-hebat')))).toBe('redirect:/sd/progres?pesan=tersimpan');
    mocks.rpc.mockResolvedValueOnce({ data: null, error: { code: '23505', message: 'Challenge already claimed' } });
    expect(await go(() => claimChallenge(form('mulai-hebat')))).toBe('redirect:/sd/progres?pesan=sudah-ada');
    mocks.rpc.mockResolvedValueOnce({ data: null, error: { code: '22023', message: 'x' } });
    expect(await go(() => claimChallenge(form('mulai-hebat')))).toBe('redirect:/sd/progres?pesan=gagal');
    mocks.requireRole.mockRejectedValue(new Error('Forbidden'));
    expect(await go(() => claimChallenge(form('mulai-hebat')))).toBe('redirect:/sd/progres?pesan=gagal');
  });
});

describe('content stays in sync with the database seed', () => {
  const sql = readFileSync('supabase/migrations/20261214000007_learning_xp_levels_challenges.sql', 'utf8');
  const foundation = readFileSync('supabase/migrations/20261214000003_learning_foundation.sql', 'utf8');
  const bands = readFileSync('supabase/migrations/20261216000026_sd_grade_bands.sql', 'utf8');
  const perGrade = readFileSync('supabase/migrations/20261218000036_sd_per_grade_curriculum.sql', 'utf8');
  it('every quiz id exists in the seed', () => {
    const more = readFileSync('supabase/migrations/20261216000019_sd_more_quizzes.sql', 'utf8');
    for (const id of Object.keys(quizzes)) expect(sql + foundation + more + bands + perGrade, id).toContain(`'${id}'`);
  });
  it('every challenge id and XP value matches the seed', () => {
    for (const [id, c] of Object.entries(challenges)) expect(sql + bands + perGrade, id).toMatch(new RegExp(`\\('${id}', ${c.xp},`));
  });
  it('quiz answer keys in the browser match the server seed', () => {
    const more = readFileSync('supabase/migrations/20261216000019_sd_more_quizzes.sql', 'utf8');
    const all = sql + foundation + more + bands + perGrade;
    for (const lesson of Object.values(sdLessons)) {
      const key = lesson.questions.map((q) => q.correct).join(',');
      expect(all, lesson.id).toContain(`('${lesson.id}', array[${key}]::smallint[], 10`);
    }
    expect(Object.keys(sdLessons).sort()).toEqual(Object.keys(quizzes).sort());
  });
});

describe('level ladder, badges and subjects', () => {
  const sql = readFileSync('supabase/migrations/20261214000007_learning_xp_levels_challenges.sql', 'utf8');
  const empty: Progress = { total_xp: 0, level: 1, level_min_xp: 0, next_level_xp: 15, completed_quizzes: [], claimed_challenges: [], claimable_challenges: [] };

  it('level thresholds match the database seed', () => {
    for (const { level, minXp } of levels) expect(sql).toContain(`(${level}, ${minXp})`);
    expect(levels).toHaveLength(6);
  });
  it('names every level and falls back safely', () => {
    expect(levelTitle(4)).toBe('Bintang Kelas');
    expect(levelTitle(99)).toBe('Penjelajah Baru');
  });
  it('every badge points at a real quiz or challenge', () => {
    for (const badge of badges) expect(badge.kind === 'quiz' ? badge.id in quizzes : badge.id in challenges, badge.id).toBe(true);
  });
  it('earns badges only from what the server recorded', () => {
    expect(earnedBadges(null)).toEqual([]);
    expect(earnedBadges(empty)).toEqual([]);
    expect(earnedBadges({ ...empty, completed_quizzes: ['matematika'], claimed_challenges: ['mulai-hebat'], claimable_challenges: ['teman-aman'] }).sort()).toEqual(['matematika', 'mulai-hebat']);
  });
});

describe('grade bands (migration 26)', () => {
  const bands = readFileSync('supabase/migrations/20261216000026_sd_grade_bands.sql', 'utf8');
  it('maps grades to bands and falls back to the default layout', () => {
    expect([1, 2, 3, 4, 5, 6].map(bandOf)).toEqual(['awal', 'awal', 'tengah', 'tengah', 'atas', 'atas']);
    expect(bandOf(null)).toBe('atas');
  });
  it('keeps only known ids and a valid grade from the server plan', () => {
    expect(toPlan({ grade: 1, quizzes: ['berhitung', 'hack', 7], challenges: ['aman-awal', 'x'] }))
      .toEqual({ grade: 1, band: 'awal', quizzes: ['berhitung'], challenges: ['aman-awal'] });
    expect(toPlan(null)).toEqual({ grade: null, band: 'atas', quizzes: [], challenges: [] });
    expect(toPlan({ grade: 9, quizzes: 'matematika' })).toEqual({ grade: null, band: 'atas', quizzes: [], challenges: [] });
  });
  it('every quiz carries a grade range and the server checks the grade', () => {
    for (const [id, min, max] of [['berhitung', 1, 2], ['membaca', 1, 2], ['tubuhku', 1, 2], ['berbagi', 1, 2], ['perkalian', 3, 4], ['cerita', 3, 4], ['wujud-benda', 3, 4]] as const) {
      expect(bands, id).toMatch(new RegExp(`\\('${id}', array\\[[0-9,]+\\]::smallint\\[\\], 10, ${min}, ${max}\\)`));
    }
    expect(bands).toContain("raise exception 'Quiz not for this grade'");
    expect(bands).toContain('v_grade between c.grade_min and c.grade_max');
    // The grade is read from trusted school data, never from a parameter.
    expect(bands).toMatch(/my_learning_plan\(\) returns jsonb/);
    expect(bands).not.toMatch(/p_grade/);
  });
  it('every lesson belongs to a subject or special list', () => {
    expect([...subjectOrder, ...specialOrder].sort()).toEqual(Object.keys(sdLessons).sort());
  });
});

describe('per-grade curriculum (migration 36)', () => {
  const perGrade = readFileSync('supabase/migrations/20261218000036_sd_per_grade_curriculum.sql', 'utf8');
  const curriculum: Record<number, string[]> = {
    1: ['berhitung', 'membaca', 'panca-indra', 'tubuhku', 'perasaanku'],
    2: ['nilai-tempat', 'kalimat', 'aturan', 'berbagi', 'rahasia'],
    3: ['perkalian', 'cerita', 'wujud-benda', 'minta-tolong', 'aman-online'],
    4: ['pembagian', 'sinonim', 'gaya', 'keragaman', 'pertemanan', 'keamanan-digital'],
    5: ['matematika', 'bahasa-indonesia', 'ipa', 'jejak-digital', 'berani-bersuara'],
    6: ['bangun-ruang', 'fakta-opini', 'tata-surya', 'ips', 'ppkn', 'kenalan-online'],
  };
  // The grade a quiz ends up in after migration 36: a one-grade insert or a one-grade update.
  const gradeOf = (id: string) => {
    const insert = perGrade.match(new RegExp(`\\('${id}', array\\[[0-9,]+\\]::smallint\\[\\], 10, (\\d), (\\d)\\)`));
    if (insert) return insert[1] === insert[2] ? Number(insert[1]) : null;
    for (const line of perGrade.split('\n')) {
      const m = line.match(/^update private\.learning_quizzes set grade_min = (\d), grade_max = (\d) where id in \((.*)\);$/);
      if (m && m[3].split(', ').includes(`'${id}'`)) return m[1] === m[2] ? Number(m[1]) : null;
    }
    return null;
  };
  it('places every lesson in exactly one grade, as planned', () => {
    const all = Object.values(curriculum).flat();
    expect([...all].sort()).toEqual(Object.keys(sdLessons).sort());
    for (const [grade, ids] of Object.entries(curriculum)) for (const id of ids) expect(gradeOf(id), id).toBe(Number(grade));
  });
  it('gives every grade its own subjects and at least one safety lesson', () => {
    for (const ids of Object.values(curriculum)) {
      expect(ids.filter((id) => subjectOrder.includes(id as never)).length).toBeGreaterThanOrEqual(3);
      expect(ids.filter((id) => specialOrder.includes(id as never)).length).toBeGreaterThanOrEqual(1);
    }
  });
  it('keeps every challenge inside one grade and asks only for that grade\'s lessons', () => {
    const rows = [...perGrade.matchAll(/\('([a-z0-9-]+)', \d+, array\[([^\]]+)\], (\d+), (\d), (\d)\)/g)];
    const updates = [...perGrade.matchAll(/set grade_min = (\d), grade_max = (\d), min_count = (\d+),\s+required_quizzes = array\[([^\]]+)\] where id = '([a-z-]+)'/g)];
    const list = [
      ...rows.map((r) => ({ id: r[1], quizzes: r[2], count: Number(r[3]), min: Number(r[4]), max: Number(r[5]) })),
      ...updates.map((u) => ({ id: u[5], quizzes: u[4], count: Number(u[3]), min: Number(u[1]), max: Number(u[2]) })),
    ];
    expect(list.map((c) => c.id).sort()).toEqual(Object.keys(challenges).filter((id) => id !== 'mulai-hebat').sort());
    for (const c of list) {
      expect(c.min, c.id).toBe(c.max);
      const ids = c.quizzes.split(', ').map((q) => q.replace(/'/g, ''));
      expect(c.count, c.id).toBe(ids.length);
      for (const id of ids) expect(curriculum[c.min], `${c.id}:${id}`).toContain(id);
    }
  });
});
