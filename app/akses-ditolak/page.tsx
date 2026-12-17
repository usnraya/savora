import type { Metadata } from 'next';
import Link from 'next/link';
import { Info, LogOut } from 'lucide-react';
import { logout } from '@/app/login/actions';
import { readSession } from '@/lib/auth/session';
import { AppEntry, entryStyles as e } from '@/components/auth/app-entry';
import styles from '@/components/auth/auth.module.css';

export const metadata: Metadata = { title: 'Akses ditolak — SAVORA' };

export const dynamic = 'force-dynamic';

export default async function AccessDenied() {
  // Signed out (for example after pressing Back): offer sign-in, not sign-out.
  const { signedIn } = await readSession();
  return (
    <AppEntry title="Akses ditolak" lede="Akunmu tidak punya izin untuk membuka halaman ini.">
      <div className={e.card}>
      <p className={`${styles.note} ${styles.noteRow}`}>
        <Info size={18} aria-hidden="true" />
        <span>Izin diberikan oleh sekolah atau pengelola, bukan dipilih sendiri. Kalau merasa ini keliru, hubungi admin sekolahmu.</span>
      </p>
      <Link href="/app" className={`${styles.primary} ${styles.spaced}`}>Ke berandaku</Link>
      {signedIn ? (
        <form action={logout} className={styles.links}>
          <button type="submit" className={styles.linkButton}><LogOut size={15} aria-hidden="true" /> Keluar dan ganti akun</button>
        </form>
      ) : (
        <nav className={styles.linkRow} aria-label="Tautan lain"><Link href="/app">Masuk</Link></nav>
      )}
      </div>
    </AppEntry>
  );
}
