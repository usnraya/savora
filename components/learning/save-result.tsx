'use client';

import Link from 'next/link';
import { useState } from 'react';
import { submitQuiz, type QuizResult } from '@/app/sd/progres/actions';
import type { QuizId } from '@/lib/learning/content';

// Explicit opt-in: guests can keep using the local quiz; no result is sent automatically.
export function SaveResult({ id, answers }: { id: QuizId; answers: number[] }) {
  const [result, setResult] = useState<QuizResult | null>(null);
  const [pending, setPending] = useState(false);

  async function save() {
    setPending(true);
    try { setResult(await submitQuiz(id, answers)); }
    catch { setResult({ ok: false, message: 'Hasilmu belum tersimpan. Coba lagi sebentar, ya.' }); }
    finally { setPending(false); }
  }

  return (
    <div className="mt-5 rounded-xl bg-[#EAF4FF] p-4">
      <p>Ingin menyimpan kemajuan? Masuk dengan akun demo SD. XP diberikan sekali jika semua jawaban benar.</p>
      <div className="mt-3 flex flex-wrap gap-3">
        <button type="button" disabled={pending} onClick={save} className="min-h-11 rounded-lg bg-[#1e5be0] px-4 py-2 font-bold text-white disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-4">{pending ? 'Menyimpan…' : 'Simpan hasil dan XP'}</button>
        <Link href="/sd/progres" className="inline-flex min-h-11 items-center font-bold text-[#1e5be0] underline focus-visible:outline-2 focus-visible:outline-offset-4">Lihat progres</Link>
      </div>
      <p aria-live="polite" className="mt-3 font-semibold">
        {result && (result.ok ? (result.completed ? (result.xp > 0 ? `Hebat! Kamu mendapat ${result.xp} XP.` : 'Latihan ini sudah pernah selesai, jadi XP tidak ditambah lagi.') : `Belum semua benar (${result.score} dari ${answers.length}). Coba lagi, ya.`) : result.message)}
      </p>
    </div>
  );
}
