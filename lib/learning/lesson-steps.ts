import type { LessonId } from '@/components/student-app/lesson-meta';

// How a lesson's material is presented as numbered steps. Texts may use **bold**. When a step has no
// text, the matching paragraph from the lesson's material is shown, so the content stays in one place.
export type SolveStep = { title: string; formula: string };
export type StepBlock =
  | { kind: 'formula'; label: string; formula: string }
  | { kind: 'balance' }
  | { kind: 'solve'; steps: SolveStep[]; check: string };
export type LessonStep = { title: string; text?: string; block?: StepBlock };
// How a practice question is shown: a short instruction plus the formula in its own box.
export type QuizDisplay = { prompt: string; formula?: string };
export type LessonView = { summary?: string; short?: string; steps: LessonStep[]; quiz?: (QuizDisplay | null)[] };

export const lessonViews: Partial<Record<LessonId, LessonView>> = {
  'smp-matematika': {
    summary: 'Mencari nilai **x** dengan menjaga kedua ruas tetap seimbang.',
    short: 'PLSV',
    quiz: [
      { prompt: 'Tentukan nilai x yang memenuhi persamaan berikut:', formula: 'x + 7 = 15' },
      { prompt: 'Berapakah nilai x dari persamaan di bawah ini?', formula: '3x = 18' },
      { prompt: 'Selesaikan persamaan berikut untuk mencari nilai x:', formula: '2x − 5 = 9' },
      null,
    ],
    steps: [
      {
        title: 'Apa itu PLSV?',
        text: 'Persamaan linear satu variabel adalah kalimat matematika dengan tanda sama dengan (=) yang memuat **satu variabel berpangkat satu**.',
        block: { kind: 'formula', label: 'Contoh rumus', formula: '2x + 3 = 11' },
      },
      {
        title: 'Konsep keseimbangan',
        text: 'Bayangkan persamaan seperti **timbangan yang seimbang**. Apa pun operasi yang kamu lakukan di ruas kiri, lakukan juga hal yang sama di ruas kanan.',
        block: { kind: 'balance' },
      },
      {
        title: 'Contoh langkah demi langkah',
        text: 'Ikuti alur di bawah untuk menemukan nilai **x** dari soal awal.',
        block: {
          kind: 'solve',
          steps: [
            { title: 'Soal awal', formula: '2x + 3 = 11' },
            { title: 'Kurangi 3 di kedua ruas', formula: '2x = 8' },
            { title: 'Bagi kedua ruas dengan 2', formula: 'x = 4' },
          ],
          check: 'Cek: 2(4) + 3 = 11. Benar, jadi x = 4.',
        },
      },
    ],
  },
  'smp-bahasa-indonesia': { steps: [{ title: 'Apa itu teks eksposisi?' }, { title: 'Kalimat utama dan penjelas' }] },
  'smp-ipa': { steps: [{ title: 'Hukum kekekalan energi' }, { title: 'Energi potensial dan kinetik' }] },
  'smp-bahasa-inggris': { steps: [{ title: 'Kapan dipakai?' }, { title: 'Kalimat negatif dan tanya' }] },
  'smp-keamanan-digital': { steps: [{ title: 'Apa itu jejak digital?' }, { title: 'Menilai sebuah kabar' }, { title: 'Jaga privasimu' }] },
  'smp-empati': { steps: [{ title: 'Perundungan dan empati' }, { title: 'Peran saksi' }] },
  'sma-matematika': {
    steps: [
      { title: 'Bentuk fungsi linear', block: { kind: 'formula', label: 'Bentuk umum', formula: 'f(x) = mx + c' } },
      { title: 'Menghitung gradien' },
      { title: 'Titik potong sumbu x' },
    ],
  },
  'sma-fisika': { steps: [{ title: 'Gerak lurus beraturan (GLB)' }, { title: 'Gerak lurus berubah beraturan (GLBB)' }, { title: 'Satuan SI' }] },
  'sma-kimia': { steps: [{ title: 'Skala pH' }, { title: 'Kertas lakmus' }, { title: 'Contoh di rumah' }] },
  'sma-bahasa-indonesia': { steps: [{ title: 'Ciri kalimat efektif' }, { title: 'Hemat kata' }, { title: 'Hati-hati dengan kata depan' }] },
  'sma-bahasa-inggris': { steps: [{ title: 'Kapan memakai kalimat pasif?' }, { title: 'Contoh present dan past' }, { title: 'Kata kerja tidak beraturan' }] },
  'sma-keamanan-digital': { steps: [{ title: 'Apa itu pemerasan online?' }, { title: 'Langkah aman' }, { title: 'Kenali tanda bahaya' }] },
  'sma-relasi-sehat': { steps: [{ title: 'Ciri relasi sehat' }, { title: 'Tanda tidak sehat' }, { title: 'Persetujuan' }] },
};

// Steps for a lesson: the view's steps where given, otherwise one plain step per paragraph.
export function stepsFor(id: LessonId, material: string[]): { title: string; text: string; block?: StepBlock }[] {
  const view = lessonViews[id];
  return material.map((paragraph, i) => {
    const step = view?.steps[i];
    return { title: step?.title ?? `Bagian ${i + 1}`, text: step?.text ?? paragraph, block: step?.block };
  });
}
