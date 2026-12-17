import type { Metadata } from 'next';
import { UserPlus, UserRound } from 'lucide-react';
import { AppEntry, EntryRows, entryStyles as e } from '@/components/auth/app-entry';
import { GoogleMark } from '@/components/auth/google-mark';
import { SubmitButton } from '@/components/auth/submit-button';
import styles from '@/components/auth/auth.module.css';
import { readActivation } from '@/lib/auth/student-session';
import { cancelActivation, changeCode, confirmLink, submitCode } from './actions';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Akun Google belum terdaftar — SAVORA' };

const keep = ' Kodemu belum terpakai.';
const messages: Record<string, string> = {
  invalid_code: 'Kode belum bisa digunakan. Periksa kembali atau minta bantuan sekolah.',
  personal_google_not_allowed: 'Sekolahmu belum mengizinkan akun Google pribadi. Ganti ke akun Google sekolah atau gunakan nama pengguna.' + keep,
  domain_not_allowed: 'Akun Google ini bukan akun sekolah yang diizinkan. Ganti akun Google.' + keep,
  email_mismatch: 'Akun Google ini tidak cocok dengan akun sekolahmu. Coba pakai akun Google lain.' + keep,
  method_not_allowed: 'Sekolahmu belum mengaktifkan masuk dengan Google untuk jenjang ini. Gunakan nama pengguna.' + keep,
  consent_pending: 'Persetujuan masih diproses sekolah, jadi akses kelas belum dibuka.' + keep,
  school_unavailable: 'Data sekolahmu belum siap. Minta bantuan wali kelas.' + keep,
  membership_unavailable: 'Data kelasmu belum siap. Minta bantuan wali kelas.' + keep,
  identity_already_linked: 'Akun Google ini sudah terhubung ke akun lain. Ganti akun Google atau minta bantuan sekolah.',
  'terlalu-sering': 'Terlalu banyak percobaan. Tunggu 15 menit lalu coba lagi, atau minta bantuan sekolah.',
  gagal: 'Layanan sedang bermasalah. Coba lagi sebentar lagi.',
};

const homes = { smp: 'SAVORA Connect (SMP)', sma: 'SAVORA Rise (SMA)' } as const;

function GoogleAccount({ email }: { email: string | null }) {
  return (
    <div className={styles.account}>
      <span className={styles.accountIcon}><UserRound size={20} aria-hidden="true" /></span>
      <span><small>Akun Google yang dipilih</small><strong>{email ?? 'Akun Google tanpa alamat email'}</strong></span>
    </div>
  );
}

function SwitchAccount() {
  return (
    <form action="/auth/google" method="post">
      <button type="submit" className={styles.google}><GoogleMark /> Ganti akun Google</button>
    </form>
  );
}

export default async function GoogleActivationPage({ searchParams }: { searchParams: Promise<{ galat?: string }> }) {
  const { galat } = await searchParams;
  const activation = await readActivation();
  const message = galat ? messages[galat] ?? messages.gagal : null;

  if (!activation) {
    return (
      <AppEntry back="/app" backLabel="Kembali" title="Sesi aktivasi sudah berakhir" lede="Demi keamanan, langkah ini cuma berlaku 15 menit. Mulai lagi lewat Google.">
        <div className={e.card}>
          <form action="/auth/google" method="post" className={styles.googleForm}>
            <button type="submit" className={styles.google}><GoogleMark /> Mulai ulang dengan Google</button>
          </form>
        </div>
      </AppEntry>
    );
  }

  if (activation.codeHash && activation.level) {
    return (
      <AppEntry tone={activation.level} title="Hubungkan akun ini?" lede={`Setelah terhubung, kamu bisa masuk ke ${homes[activation.level]} dengan akun Google ini tanpa kode lagi.`}>
        <div className={e.card}>
          {message && <p className={styles.error} role="alert">{message}</p>}
          <GoogleAccount email={activation.email} />
          <form action={confirmLink} className={styles.form}>
            <SubmitButton pending="Menghubungkan…">Hubungkan akun ini</SubmitButton>
          </form>
          <div className={styles.stack}>
            <SwitchAccount />
            <form action={changeCode}><button type="submit" className={styles.secondary}>Ubah kode</button></form>
          </div>
        </div>
      </AppEntry>
    );
  }

  return (
    <AppEntry back="/app" backLabel="Kembali" title="Akun Google ini belum terdaftar" lede="Masukkan kode aktivasi dari sekolahmu untuk menghubungkannya.">
      {message && <p className={styles.error} role="alert">{message}</p>}
      <div className={e.card}>
        <GoogleAccount email={activation.email} />
        <form action={submitCode} className={styles.form}>
          <div className={styles.field}>
            <label htmlFor="kode">Kode aktivasi dari sekolah</label>
            <input className={`${styles.input} ${styles.codeInput}`} id="kode" name="kode" required
              autoComplete="one-time-code" autoCapitalize="characters" spellCheck={false} maxLength={24}
              aria-describedby="kode-hint" />
            <p id="kode-hint" className={styles.hint}>Kode hanya untukmu. Jangan bagikan ke teman atau grup kelas.</p>
          </div>
          <SubmitButton pending="Memeriksa…">Lanjutkan</SubmitButton>
        </form>
        <p className={styles.googleHint}>Belum punya kode? Minta ke wali kelas atau admin sekolahmu.</p>
        <div className={styles.stack}><SwitchAccount /></div>
        <form action={cancelActivation} className={styles.links}><button type="submit" className={styles.linkButton}>Batal</button></form>
      </div>
      <EntryRows label="Pilihan lain" rows={[
        { href: '/daftar/smp', icon: <UserPlus size={20} />, title: 'Siswa SMP tanpa kode?', note: 'Daftar sendiri, cukup pilih kelas dan kota' },
        { href: '/daftar/sma', icon: <UserPlus size={20} />, title: 'Siswa SMA tanpa kode?', note: 'Daftar sendiri, cukup pilih kelas dan kota' },
      ]} />
    </AppEntry>
  );
}
