import type { Metadata } from 'next';
import Link from 'next/link';
import { Backpack, Info, School } from 'lucide-react';
import { AppEntry, entryStyles as e } from '@/components/auth/app-entry';
import { activationMessage } from '@/components/auth/messages';
import { PasswordField } from '@/components/auth/password-field';
import { CompanionCheck, PinFields } from '@/components/auth/pin-fields';
import { SubmitButton } from '@/components/auth/submit-button';
import styles from '@/components/auth/auth.module.css';
import { resetPassword, resetPin } from './actions';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Pakai kode reset — SAVORA' };

export default async function ResetPage({ searchParams }: { searchParams: Promise<{ jenis?: string; galat?: string }> }) {
  const { jenis, galat } = await searchParams;
  const message = activationMessage(galat);
  const pin = jenis !== 'sandi';
  return (
    <AppEntry tone={pin ? 'sd' : 'home'} back={pin ? '/pulihkan?jenjang=sd' : '/pulihkan'} backLabel="Kembali"
      title="Pakai kode reset" lede="Masukkan kode reset dari sekolah. Kodenya cuma bisa dipakai sekali.">
      {message && <p className={styles.error} role="alert">{message}</p>}
      <div className={e.card}>
      <nav className={styles.segmented} aria-label="Jenis akun">
        <Link href="/pulihkan/kode?jenis=pin" aria-current={pin ? 'page' : undefined}><Backpack size={17} aria-hidden="true" /> SD</Link>
        <Link href="/pulihkan/kode?jenis=sandi" aria-current={!pin ? 'page' : undefined}><School size={17} aria-hidden="true" /> SMP/SMA</Link>
      </nav>
      <p className={styles.segmentHint}><Info size={15} aria-hidden="true" />{pin ? 'Untuk siswa SD yang masuk pakai PIN 6 angka.' : 'Untuk siswa SMP dan SMA yang masuk pakai kata sandi.'}</p>
      <form action={pin ? resetPin : resetPassword} className={styles.form}>
        <div className={styles.field}>
          <label htmlFor="nama">Nama pengguna</label>
          <input className={styles.input} id="nama" name="nama" required autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={20} />
        </div>
        <div className={styles.field}>
          <label htmlFor="kode">Kode reset dari sekolah</label>
          <input className={`${styles.input} ${styles.codeInput}`} id="kode" name="kode" required autoComplete="one-time-code"
            autoCapitalize="characters" spellCheck={false} maxLength={24} />
        </div>
        {pin ? (
          <>
            <CompanionCheck text="Saya orang tua/pendamping dan sedang membantu anak ini." />
            <PinFields label="PIN baru (6 angka)" />
          </>
        ) : (
          <>
            <PasswordField id="sandi" name="sandi" label="Kata sandi baru" autoComplete="new-password" hint="Minimal 10 karakter." />
            <PasswordField id="sandi2" name="sandi2" label="Ketik ulang kata sandi" autoComplete="new-password" />
          </>
        )}
        <SubmitButton pending="Memulihkan…">{pin ? 'Simpan PIN baru' : 'Simpan kata sandi baru'}</SubmitButton>
      </form>
      </div>
      <p className={e.tip}><Info size={16} aria-hidden="true" /> {pin ? 'Setelah ini, PIN hanya bisa dipakai di HP atau laptop ini. Kamu otomatis keluar di HP atau laptop lain.' : 'Setelah kata sandi diganti, kamu otomatis keluar di HP atau laptop lain.'}</p>
    </AppEntry>
  );
}
