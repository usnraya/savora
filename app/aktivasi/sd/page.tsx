import type { Metadata } from 'next';
import { Info } from 'lucide-react';
import { AppEntry, entryStyles as e } from '@/components/auth/app-entry';
import { activationMessage } from '@/components/auth/messages';
import { CompanionCheck, PinFields } from '@/components/auth/pin-fields';
import { SubmitButton } from '@/components/auth/submit-button';
import styles from '@/components/auth/auth.module.css';
import { activateSd } from '../actions';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Aktifkan akun SD — SAVORA' };

export default async function SdActivationPage({ searchParams }: { searchParams: Promise<{ galat?: string }> }) {
  const message = activationMessage((await searchParams).galat);
  return (
    <AppEntry tone="sd" back="/masuk?jenjang=sd" backLabel="Kembali" app="Play" kicker="Jenjang SD" title="Aktifkan akun SD"
      lede="Kerjakan bareng orang tua, di HP atau laptop yang akan kamu pakai di rumah.">
      {message && <p className={styles.error} role="alert">{message}</p>}
      <div className={e.card}>
      <form action={activateSd} className={styles.form}>
        <div className={styles.field}>
          <label htmlFor="nama">Nama pengguna</label>
          <input className={styles.input} id="nama" name="nama" required autoComplete="username" autoCapitalize="none"
            spellCheck={false} maxLength={20} placeholder="Contoh: awan274" />
        </div>
        <div className={styles.field}>
          <label htmlFor="kode">Kode aktivasi dari sekolah</label>
          <input className={`${styles.input} ${styles.codeInput}`} id="kode" name="kode" required
            autoComplete="one-time-code" autoCapitalize="characters" spellCheck={false} maxLength={24} />
        </div>
        <CompanionCheck text="Saya orang tua/pendamping, dan ini benar akun anak saya." />
        <PinFields />
        <SubmitButton pending="Menyiapkan…">Aktifkan di HP ini</SubmitButton>
      </form>
      </div>
      <p className={e.tip}><Info size={16} aria-hidden="true" /> PIN hanya bisa dipakai di HP atau laptop ini. Jangan aktifkan di komputer sekolah. Di sekolah, cukup masuk pakai PIN lalu minta izin guru.</p>
    </AppEntry>
  );
}
