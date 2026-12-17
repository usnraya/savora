'use client';

import Link from 'next/link';
import { RefreshCw } from 'lucide-react';
import styles from '@/components/pwa/state.module.css';

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className={styles.page}>
      <div className={styles.card} role="alert">
        <span className={styles.icon} aria-hidden="true"><RefreshCw size={30} /></span>
        <h1>Halaman belum bisa ditampilkan.</h1>
        <p>Coba lagi sebentar. Kalau masih gagal, periksa koneksi internetmu.</p>
        <div className={styles.actions}>
          <button className={styles.primary} type="button" onClick={reset}>Coba lagi</button>
          <Link className={styles.secondary} href="/app">Ke halaman awal App</Link>
        </div>
      </div>
    </main>
  );
}
