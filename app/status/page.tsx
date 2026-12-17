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
  suspended: { title: 'Akunmu sedang diistirahatkan.', body: 'Untuk sementara akun ini belum bisa dipakai. Coba bicara dengan wali kelas atau admin sekolahmu, mereka bisa bantu menjelaskan langkah berikutnya.' },
  pending: { title: 'Kelasmu belum dimulai.', body: 'Sekolah sudah menyiapkan kelasmu, tapi tanggal mulainya belum tiba. Mampir lagi nanti, atau tanyakan ke wali kelasmu, ya.' },
  no_membership: { title: 'Kamu belum masuk kelas mana pun.', body: 'Tenang, akunmu tetap aman. Minta wali kelas atau admin sekolah mengecek daftar kelasmu, ya.' },
  multiple: { title: 'Data kelasmu sedang dicek.', body: 'Akunmu tercatat di lebih dari satu kelas. Supaya aman, kelas ditahan dulu sampai petugas sekolah selesai mengecek.' },
  school_unverified: { title: 'Sekolahmu masih dicek.', body: 'Kami sedang mengecek data sekolahmu. Kelasmu akan terbuka begitu pengecekan selesai.' },
  consent_pending: { title: 'Sebentar lagi, ya.', body: 'Sekolah masih menyelesaikan persetujuan untuk akunmu. Kelasmu akan terbuka begitu persetujuan selesai.' },
};
const fallback = { title: 'Ruangmu belum siap.', body: 'Akunmu belum terhubung ke ruang mana pun. Coba tanyakan ke wali kelas, admin sekolah, atau pengelola demo, ya.' };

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
