import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { judgeSignIn, validJudgeToken } from './actions';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Akses juri · SAVORA', robots: { index: false, follow: false } };

const roles = [
  { id: 'sd', label: 'Siswa SD', text: 'SAVORA Play: belajar, bermain, tanding, lapor' },
  { id: 'smp', label: 'Siswa SMP', text: 'SAVORA Connect: belajar, tanding, komunitas, Safe Space, lapor' },
  { id: 'sma', label: 'Siswa SMA', text: 'SAVORA Rise: belajar, tanding, eksplorasi karier, lapor' },
  { id: 'sekolah', label: 'Web sekolah (Guru BK)', text: 'Laporan kasus, siswa & akun, program dan BK' },
  { id: 'pemerintah', label: 'Web pemerintah', text: 'Beranda dan Sosialisasi (jumlah laporan per sekolah)' },
] as const;

// Judge entry: only reachable with the secret link; otherwise it does not exist.
export default async function Juri({ searchParams }: { searchParams: Promise<{ k?: string; galat?: string }> }) {
  const { k, galat } = await searchParams;
  if (!(await validJudgeToken(k))) notFound();
  return (
    <main style={{ maxWidth: 560, margin: '0 auto', padding: '40px 20px', fontFamily: 'system-ui, sans-serif', color: '#334155' }}>
      <h1 style={{ fontSize: 28, margin: 0, color: '#1e293b' }}>Akses juri SAVORA</h1>
      <p style={{ fontSize: 16, lineHeight: 1.6 }}>Pilih tampilan yang ingin dinilai. Satu klik langsung masuk, tanpa kata sandi atau kode. Semua data di dalamnya fiktif.</p>
      {galat && <p role="alert" style={{ padding: 12, borderRadius: 10, background: '#fef2f2', color: '#b42318' }}>Belum berhasil masuk. Coba klik sekali lagi.</p>}
      <ul style={{ listStyle: 'none', padding: 0, margin: '24px 0 0', display: 'grid', gap: 12 }}>
        {roles.map((r) => (
          <li key={r.id}>
            <form action={judgeSignIn}>
              <input type="hidden" name="k" value={k} />
              <input type="hidden" name="peran" value={r.id} />
              <button type="submit" style={{ width: '100%', minHeight: 64, padding: '14px 18px', textAlign: 'left', border: '1px solid #cbd5e1', borderRadius: 14, background: '#fff', cursor: 'pointer', font: 'inherit' }}>
                <strong style={{ display: 'block', fontSize: 18, color: '#1e5be0' }}>Masuk sebagai {r.label}</strong>
                <span style={{ fontSize: 14 }}>{r.text}</span>
              </button>
            </form>
          </li>
        ))}
      </ul>
      <p style={{ fontSize: 14, lineHeight: 1.6, marginTop: 24 }}>Untuk pindah peran, kembali ke halaman ini lalu pilih peran lain. Mohon tidak memasukkan data pribadi sungguhan.</p>
    </main>
  );
}
