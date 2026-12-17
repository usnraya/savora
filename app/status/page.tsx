import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { logout } from '@/app/login/actions';
import { AppEntry, entryStyles as e } from '@/components/auth/app-entry';
import { Note } from '@/components/auth/note';
import styles from '@/components/auth/auth.module.css';
import type { StudentState } from '@/lib/auth/destination';
import { readSession } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Status akun — SAVORA' };

const copy: Partial<Record<StudentState, { title: string; body: string }>> = {
  suspended: { title: 'Akunmu sedang tidak aktif.', body: 'Untuk sementara akun ini tidak bisa membuka kelas. Hubungi wali kelas atau admin sekolahmu untuk tahu langkah berikutnya.' },
  pending: { title: 'Keanggotaanmu belum berlaku.', body: 'Sekolah sudah menyiapkan kelasmu, tetapi tanggal mulainya belum tiba. Coba lagi nanti atau tanyakan ke wali kelas.' },
  no_membership: { title: 'Kamu belum terdaftar di kelas mana pun.', body: 'Akunmu tetap aman. Minta wali kelas atau admin sekolah memeriksa daftar kelasmu.' },
  multiple: { title: 'Data kelasmu sedang diperiksa.', body: 'Ada lebih dari satu keanggotaan aktif untuk akunmu. Demi keamanan, akses kelas ditahan sampai petugas sekolah memeriksanya.' },
  school_unverified: { title: 'Sekolahmu masih dalam pemeriksaan.', body: 'SAVORA sedang memeriksa data sekolahmu. Akses kelas dibuka setelah pemeriksaan selesai.' },
  consent_pending: { title: 'Menunggu persetujuan.', body: 'Sekolah masih menyelesaikan proses persetujuan untuk akunmu. Akses kelas dibuka setelah persetujuan selesai.' },
};
const fallback = { title: 'Akunmu belum punya ruang yang bisa dibuka.', body: 'Hak akses akunmu belum ditetapkan. Hubungi wali kelas, admin sekolah, atau operator demo.' };

export default async function StatusPage() {
  const session = await readSession();
  if (!session.signedIn) redirect('/app');
  if (session.destination !== '/status') redirect(session.destination);
  const text = copy[session.state] ?? fallback;
  return (
    <AppEntry title={text.title} lede={text.body}>
      <div className={e.card}>
      <Note>{session.state === 'no_membership' ? 'Kalau kamu pindah sekolah atau naik jenjang, jangan aktivasi akun baru. Pakai kode dari sekolah baru di halaman pindah sekolah.' : 'Tidak perlu memasukkan kode aktivasi baru. Data kelas tidak dibuka sampai statusmu jelas.'}</Note>
      <div className={styles.links}>
        {session.state === 'no_membership' && <p><Link href="/pindah">Pindah sekolah? Hubungkan akun lamamu</Link></p>}
        <p><Link href="/bantuan">Lihat bantuan</Link></p>
      </div>
      <form action={logout}><button type="submit" className={styles.secondary}>Keluar</button></form>
      </div>
    </AppEntry>
  );
}
