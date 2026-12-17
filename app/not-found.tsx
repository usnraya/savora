import Link from 'next/link';
import { Compass } from 'lucide-react';
import styles from '@/components/pwa/state.module.css';

export default function NotFound() {
  return (
    <main className={styles.page}>
      <div className={styles.card}>
        <span className={styles.icon} aria-hidden="true"><Compass size={30} /></span>
        <h1>Halaman ini belum tersedia.</h1>
        <p>Mungkin alamatnya salah ketik atau halamannya sudah pindah.</p>
        <div className={styles.actions}>
          <Link className={styles.primary} href="/app">Buka SAVORA App</Link>
          <Link className={styles.secondary} href="/beranda">Kembali ke beranda</Link>
        </div>
      </div>
    </main>
  );
}
