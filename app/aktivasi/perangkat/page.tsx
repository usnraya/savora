import type { Metadata } from 'next';
import { Info } from 'lucide-react';
import { AppEntry, entryStyles as e } from '@/components/auth/app-entry';
import { activationMessage } from '@/components/auth/messages';
import { CompanionCheck } from '@/components/auth/pin-fields';
import { SubmitButton } from '@/components/auth/submit-button';
import styles from '@/components/auth/auth.module.css';
import { registerDevice } from '../actions';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Daftarkan HP baru — SAVORA' };

export default async function DevicePage({ searchParams }: { searchParams: Promise<{ galat?: string }> }) {
  const message = activationMessage((await searchParams).galat);
  return (
    <AppEntry tone="sd" back="/masuk?jenjang=sd" backLabel="Kembali" app="Play" kicker="Jenjang SD" title="Daftarkan HP baru"
      lede="Untuk akun SD yang sudah aktif. Orang tua minta kode ke sekolah, lalu masukkan di HP atau laptop baru ini.">
      {message && <p className={styles.error} role="alert">{message}</p>}
      <div className={e.card}>
      <form action={registerDevice} className={styles.form}>
        <div className={styles.field}>
          <label htmlFor="nama">Nama pengguna</label>
          <input className={styles.input} id="nama" name="nama" required autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={20} />
        </div>
        <div className={styles.field}>
          <label htmlFor="kode">Kode HP baru dari sekolah</label>
          <input className={`${styles.input} ${styles.codeInput}`} id="kode" name="kode" required autoComplete="one-time-code"
            autoCapitalize="characters" spellCheck={false} maxLength={24} />
        </div>
        <CompanionCheck text="Saya orang tua/pendamping, dan HP ini dipakai anak saya." />
        <SubmitButton pending="Mendaftarkan…">Daftarkan HP ini</SubmitButton>
      </form>
      </div>
      <p className={e.tip}><Info size={16} aria-hidden="true" /> Setelah itu, masuk pakai nama pengguna dan PIN yang sama. HP lama bisa dihapus dari menu Profil.</p>
    </AppEntry>
  );
}
