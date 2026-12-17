import { describe, expect, it } from 'vitest';
import { lessonViews, stepsFor } from '@/lib/learning/lesson-steps';
import { smpLessons } from '@/lib/learning/smp-content';
import { smaLessons } from '@/lib/learning/sma-content';

describe('langkah materi', () => {
  const all = [...smpLessons, ...smaLessons];

  it('setiap materi punya judul langkah untuk setiap paragraf', () => {
    for (const lesson of all) {
      const view = lessonViews[lesson.id];
      expect(view, lesson.id).toBeDefined();
      expect(view!.steps.length, lesson.id).toBe(lesson.material.length);
      for (const step of stepsFor(lesson.id, lesson.material)) {
        expect(step.title).not.toMatch(/^Bagian \d/);
        expect(step.text.trim().length).toBeGreaterThan(20);
      }
    }
  });

  it('contoh PLSV benar: 2x + 3 = 11 menghasilkan x = 4', () => {
    const steps = stepsFor('smp-matematika', smpLessons[0].material);
    const solve = steps.find((s) => s.block?.kind === 'solve')?.block;
    expect(solve?.kind).toBe('solve');
    if (solve?.kind !== 'solve') return;
    expect(solve.steps.map((s) => s.formula)).toEqual(['2x + 3 = 11', '2x = 8', 'x = 4']);
    expect(2 * 4 + 3).toBe(11);
  });

  it('tanda tebal selalu berpasangan', () => {
    for (const lesson of all) for (const step of stepsFor(lesson.id, lesson.material)) {
      expect((step.text.match(/\*\*/g) ?? []).length % 2, `${lesson.id}: ${step.title}`).toBe(0);
    }
  });
});
