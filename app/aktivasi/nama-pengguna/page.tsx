import type { Metadata } from 'next';
import { ShieldCheck } from 'lucide-react';
import { AppEntry, entryStyles as e } from '@/components/auth/app-entry';
import { activationMessage } from '@/components/auth/messages';
import { PasswordField } from '@/components/auth/password-field';
import { SubmitButton } from '@/components/auth/submit-button';
import styles from '@/components/auth/auth.module.css';
import { readUsernameStep } from '@/lib/auth/username-step';
import { completeUsernameActivation, previewUsernameCode, resetUsernameStep } from '../actions';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Aktifkan akun — SAVORA' };

// SMP/SMA activation without Google: code from the school, then the student's own password.
export default async function UsernameActivationPage({ searchParams }: { searchParams: Promise<{ galat?: string }> }) {
  const { galat } = await searchParams;
  const message = activationMessage(galat);
  const step = await readUsernameStep();

  if (step) {
    return (
      <AppEntry back="/aktivasi" backLabel="Kembali" title="Buat kata sandimu"
        lede="Kata sandi ini hanya milikmu. Kamu akan memakainya setiap masuk.">
        {message && <p className={styles.error} role="alert">{message}</p>}
        <div className={e.card}>
          <p className={styles.lede}>Nama penggunamu: <strong>{step.username}</strong></p>
          <form action={completeUsernameActivation} className={styles.form}>
            <input type="hidden" name="username" value={step.username} autoComplete="username" />
            <PasswordField id="sandi" name="sandi" label="Kata sandi baru" autoComplete="new-password"
              hint="Minimal 10 karakter. Kalimat pendek yang mudah kamu ingat juga boleh." />
            <PasswordField id="sandi2" name="sandi2" label="Ketik ulang kata sandi" autoComplete="new-password" />
            <SubmitButton pending="Mengaktifkan…">Aktifkan akun</SubmitButton>
          </form>
          <form action={resetUsernameStep} className={styles.links}><button type="submit" className={styles.linkButton}>Bukan akunku, ganti kode</button></form>
        </div>
        <p className={e.tip}><ShieldCheck size={16} aria-hidden="true" /> Guru dan admin tidak bisa melihat kata sandimu. Jangan kasih tahu siapa pun.</p>
      </AppEntry>
    );
  }

  return (
    <AppEntry back="/aktivasi" backLabel="Kembali" title="Aktifkan dengan nama pengguna"
      lede="Untuk siswa SMP dan SMA. Masukkan kode aktivasi dari sekolahmu.">
      {message && <p className={styles.error} role="alert">{message}</p>}
      <div className={e.card}>
        <form action={previewUsernameCode} className={styles.form}>
          <div className={styles.field}>
            <label htmlFor="kode">Kode aktivasi</label>
            <input className={`${styles.input} ${styles.codeInput}`} id="kode" name="kode" required placeholder="Contoh: SVR-1234"
              autoComplete="one-time-code" autoCapitalize="characters" spellCheck={false} maxLength={24} />
          </div>
          <SubmitButton pending="Memeriksa…">Lanjutkan</SubmitButton>
        </form>
      </div>
      <p className={e.tip}><ShieldCheck size={16} aria-hidden="true" /> Kode hanya untukmu. Jangan bagikan ke teman atau grup kelas.</p>
    </AppEntry>
  );
}
