import { describe, expect, it } from 'vitest';
import { lessonViews, stepsFor, type StepBlock } from '@/lib/learning/lesson-steps';
import { smpLessons } from '@/lib/learning/smp-content';
import { smaLessons } from '@/lib/learning/sma-content';

const all = [...smpLessons, ...smaLessons];
const blocksOf = (id: (typeof all)[number]['id']) => stepsFor(id, []).flatMap((s) => s.blocks ?? []);

describe('materi dan latihan', () => {
  it('setiap materi punya minimal tiga langkah berjudul dengan teks dan contoh visual', () => {
    for (const lesson of all) {
      const steps = stepsFor(lesson.id, lesson.material);
      expect(steps.length, lesson.id).toBeGreaterThanOrEqual(3);
      for (const step of steps) {
        expect(step.title).not.toMatch(/^Bagian \d/);
        expect(step.text.trim().length, `${lesson.id}: ${step.title}`).toBeGreaterThan(20);
        expect(step.blocks?.length ?? 0, `${lesson.id}: ${step.title}`).toBeGreaterThan(0);
      }
    }
  });

  it('setiap soal punya tampilan, empat pilihan berbeda, dan kunci 0–3 yang bervariasi', () => {
    for (const lesson of all) {
      const quiz = lessonViews[lesson.id].quiz;
      expect(quiz, lesson.id).toHaveLength(lesson.questions.length);
      for (const [i, q] of lesson.questions.entries()) {
        expect(new Set(q.options).size, `${lesson.id} #${i + 1}`).toBe(4);
        expect(q.correct).toBeGreaterThanOrEqual(0);
        expect(q.correct).toBeLessThanOrEqual(3);
        expect(quiz[i].prompt.trim().length).toBeGreaterThan(5);
        expect(q.explanation.trim().length).toBeGreaterThan(10);
      }
      expect(new Set(lesson.questions.map((q) => q.correct)).size, lesson.id).toBeGreaterThan(1);
    }
  });

  it('contoh PLSV benar: 2x + 3 = 11 menghasilkan x = 4', () => {
    const solve = blocksOf('smp-matematika').find((b): b is Extract<StepBlock, { kind: 'solve' }> => b.kind === 'solve');
    expect(solve?.steps.map((s) => s.formula)).toEqual(['2x + 3 = 11', '2x = 8', 'x = 4']);
    expect(2 * 4 + 3).toBe(11);
  });

  it('kunci soal hitungan sesuai perhitungan', () => {
    const answer = (id: string, i: number) => { const q = all.find((l) => l.id === id)!.questions[i]; return q.options[q.correct]; };
    expect(answer('smp-matematika', 0)).toBe(String(15 - 7));
    expect(answer('smp-matematika', 1)).toBe(`x = ${18 / 3}`);
    expect(answer('smp-matematika', 2)).toBe(String((9 + 5) / 2));
    expect(answer('sma-matematika', 0)).toBe(String(2 * 4 + 3));
    expect(answer('sma-matematika', 2)).toBe(String((8 - 2) / (3 - 1)));
    expect(answer('sma-matematika', 3)).toBe(`x = ${8 / 4}`);
    expect(answer('sma-fisika', 0)).toBe(`${100 / 20} m/s`);
    expect(answer('sma-fisika', 2)).toBe(`${0 + 2 * 5} m/s`);
  });

  it('grafik dan skala memakai nilai yang masuk akal', () => {
    for (const lesson of all) for (const block of blocksOf(lesson.id)) {
      if (block.kind === 'ph') for (const m of block.markers) expect(m.value >= 0 && m.value <= 14).toBe(true);
      if (block.kind === 'meter') for (const m of block.items) expect(m.value >= 0 && m.value <= 100).toBe(true);
      if (block.kind === 'graph') for (const l of block.lines) expect(block.caption + l.label).toContain(String(l.c));
    }
  });

  it('tanda tebal selalu berpasangan', () => {
    for (const lesson of all) for (const step of stepsFor(lesson.id, lesson.material)) {
      const tips = (step.blocks ?? []).flatMap((b) => (b.kind === 'tip' ? [b.text] : []));
      for (const text of [step.text, ...tips]) expect((text.match(/\*\*/g) ?? []).length % 2, `${lesson.id}: ${step.title}`).toBe(0);
    }
  });
});
