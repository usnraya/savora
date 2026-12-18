import { describe, expect, it } from 'vitest';
import { quizzes, type QuizId } from '@/lib/learning/content';
import { sdLessons } from '@/lib/learning/sd-lessons';
import { sdVisuals } from '@/lib/learning/sd-visuals';

const ids = Object.keys(quizzes) as QuizId[];

describe('contoh gambar materi SD', () => {
  it('setiap materi SD punya paling sedikit satu gambar contoh', () => {
    for (const id of ids) expect(sdVisuals[id]?.length ?? 0, id).toBeGreaterThan(0);
  });

  it('setiap gambar menempel pada langkah yang ada dan punya keterangan', () => {
    for (const id of ids) {
      for (const v of sdVisuals[id]) {
        expect(v.after, `${id}: ${v.title}`).toBeGreaterThanOrEqual(0);
        expect(v.after, `${id}: ${v.title}`).toBeLessThan(sdLessons[id].cards.length);
        expect(v.title.length).toBeGreaterThan(3);
        expect(v.caption.length).toBeGreaterThan(10);
      }
    }
  });

  it('angka pada gambar sesuai dengan keterangannya', () => {
    for (const id of ids) {
      for (const { visual: v, caption } of sdVisuals[id]) {
        if (v.kind === 'add') expect(caption).toContain(String(v.a + v.b));
        if (v.kind === 'sub') expect(caption).toContain(`Sisa ${v.total - v.take}`);
        if (v.kind === 'groups') expect(caption).toContain(String(v.groups * v.each));
        if (v.kind === 'box') expect(caption).toContain(`${v.p * v.l * v.t} cm³`);
        if (v.kind === 'grid100') expect(caption).toContain(`${v.filled}%`);
        if (v.kind === 'place') for (const n of v.numbers) expect(caption).toContain(String(n));
        if (v.kind === 'fraction') for (const f of v.items) expect(caption).toContain(`${Math.round((f.num / f.den) * 100)}%`);
      }
    }
  });
});
