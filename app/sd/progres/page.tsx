import Link from 'next/link';
import { redirect } from 'next/navigation';
import { requireRole } from '@/lib/auth/authorize';
import { createSupabaseClient } from '@/lib/supabase/server';
import { challenges, quizzes, type Progress } from '@/lib/learning/content';
import { flashFor } from '@/lib/protection/messages';
import { loadPlan } from '@/lib/learning/server';
import { WorkspaceShell } from '@/components/workspace/shell';
import { claimChallenge } from './actions';

export const dynamic = 'force-dynamic';

export default async function ProgressPage({ searchParams }: { searchParams: Promise<{ pesan?: string }> }) {
  try { await requireRole('student_sd'); } catch { redirect('/akses-ditolak'); }
  const { pesan } = await searchParams;
  const flash = flashFor(pesan);
  const client = await createSupabaseClient(false);
  const result = client ? await client.rpc('my_learning_progress') : null;
  const progress: Progress | null = !result?.error && Array.isArray(result?.data) ? result.data[0] ?? null : null;
  const plan = await loadPlan();

  return (
    <WorkspaceShell role="sd">
      <p className="text-sm font-bold tracking-wider text-[#245EA8]">PERJALANAN BELAJARKU</p>
      <h1>Progres dan tantangan</h1>
      <p className="mt-3 leading-7 text-[#52647A]">Belajar sesuai kemampuanmu. Tidak ada batas waktu atau perbandingan dengan teman.</p>
      <p className="mt-4 rounded-xl bg-[#EAF4FF] p-4 leading-7">Prototipe untuk akun fiktif. Jangan masukkan data pribadi atau cerita nyata.</p>
      {flash && <p role={flash.tone === 'error' ? 'alert' : 'status'} className="mt-4 rounded-xl border border-[#B8C7D8] bg-white p-4">{flash.text}</p>}
      {!progress ? (
        <p role="alert" className="mt-6 rounded-2xl border border-[#E2E8F0] bg-white p-6">Progres belum dapat dimuat. Pastikan mode demo sudah aktif, lalu coba lagi.</p>
      ) : (
        <>
          <section className="mt-6 rounded-2xl border border-[#E2E8F0] bg-white p-6" aria-labelledby="level">
            <h2 id="level" className="text-xl font-bold">Level {progress.level}</h2>
            <p className="mt-2 text-lg font-bold">{progress.total_xp} XP</p>
            {progress.next_level_xp === null ? <p className="mt-2">Kamu sudah mencapai level tertinggi di demo ini.</p> : (
              <>
                <label htmlFor="kemajuan" className="mt-3 block">{progress.total_xp} dari {progress.next_level_xp} XP menuju level berikutnya</label>
                <progress id="kemajuan" className="mt-2 h-4 w-full accent-[#245EA8]" value={progress.total_xp - progress.level_min_xp} max={progress.next_level_xp - progress.level_min_xp} />
              </>
            )}
          </section>
          <section className="mt-8" aria-labelledby="latihan">
            <h2 id="latihan" className="text-xl font-bold">Latihanmu</h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {Object.entries(quizzes).filter(([id]) => (plan.quizzes as string[]).includes(id)).map(([id, quiz]) => (
                <li key={id} className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
                  <strong>{quiz.title}</strong><p className="mt-2 text-[#52647A]">{progress.completed_quizzes.includes(id) ? 'Selesai · 10 XP sudah didapat' : 'Belum selesai · 10 XP tersedia'}</p>
                  <Link href={quiz.href} className="mt-3 inline-flex min-h-11 items-center font-bold text-[#245EA8] underline">Buka latihan {quiz.title}</Link>
                </li>
              ))}
            </ul>
          </section>
          <section className="mt-8" aria-labelledby="tantangan">
            <h2 id="tantangan" className="text-xl font-bold">Tantangan pilihan</h2>
            <p className="mt-2 text-[#52647A]">Boleh dicoba kapan saja. Hadiah XP hanya sekali.</p>
            <ul className="mt-4 grid gap-3">
              {Object.entries(challenges).filter(([id]) => (plan.challenges as string[]).includes(id)).map(([id, challenge]) => {
                const claimed = progress.claimed_challenges.includes(id);
                const claimable = progress.claimable_challenges.includes(id);
                return (
                  <li key={id} className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
                    <strong>{challenge.title}</strong><p className="mt-2">{challenge.text} · {challenge.xp} XP</p>
                    {claimed ? <p className="mt-2 font-semibold text-[#14532D]">Hadiah sudah diambil.</p> : claimable ? (
                      <form action={claimChallenge} className="mt-3"><input type="hidden" name="challenge" value={id} /><button type="submit" className="min-h-11 rounded-lg bg-[#245EA8] px-4 py-2 font-bold text-white focus-visible:outline-2 focus-visible:outline-offset-4">Ambil {challenge.xp} XP untuk {challenge.title}</button></form>
                    ) : <p className="mt-2 text-[#52647A]">Belum selesai.</p>}
                  </li>
                );
              })}
            </ul>
          </section>
        </>
      )}
    </WorkspaceShell>
  );
}
