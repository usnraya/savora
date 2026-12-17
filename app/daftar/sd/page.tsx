import type { Metadata } from 'next';
import { HeartHandshake, KeyRound, ShieldCheck, Smartphone } from 'lucide-react';
import { AppEntry, EntryRows, entryStyles as e } from '@/components/auth/app-entry';
import { GoogleMark } from '@/components/auth/google-mark';
import { SignupForm } from '@/components/auth/signup-form';
import { cityOptions } from '@/lib/regions';
import sd from '@/components/auth/signup.module.css';
import styles from '@/components/auth/auth.module.css';
import { readGuardian } from '@/lib/auth/guardian';
import { leaveGuardian, registerSd } from './actions';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Daftar SD bersama orang tua — SAVORA' };

const messages: Record<string, string> = {
  isian: 'Pilih kelas dan daerah, lalu centang persetujuan orang tua.',
  'pin-lemah': 'PIN harus 6 angka dan tidak mudah ditebak (bukan 111111 atau 123456).',
  'pin-beda': 'Kedua PIN belum sama. Coba ketik ulang.',
  email_unverified: 'Email akun Google ini belum terverifikasi oleh Google. Pakai akun Google lain.',
  guardian_is_student: 'Akun Google tadi sudah dipakai sebagai akun siswa, jadi tidak bisa memberi izin. Masuk lagi dengan akun Google milik orang tua atau wali (pilih akun yang berbeda).',
  device_in_use: 'HP atau laptop ini sudah dipakai akun SD lain. Daftar di perangkat lain, atau kelola akun anak lewat Untuk orang tua.',
  too_many_children: 'Satu akun orang tua bisa mendaftarkan paling banyak 5 anak.',
  invalid_city: 'Pilih daerah dari daftar.',
  'terlalu-sering': 'Terlalu banyak pendaftaran dari jaringan ini. Coba lagi satu jam lagi.',
  gagal: 'Layanan sedang bermasalah. Coba lagi sebentar lagi.',
};

// SD sign-up without a school code. Children under 13 cannot have their own Google account and need
// a parent's consent, so a parent or guardian signs in with their own Google and sets it up together.
export default async function SdSignupPage({ searchParams }: { searchParams: Promise<{ galat?: string }> }) {
  const { galat } = await searchParams;
  const guardian = await readGuardian();
  const message = galat ? messages[galat] ?? messages.gagal : null;

  if (!guardian) {
    return (
      <AppEntry tone="sd" back="/masuk?jenjang=sd" backLabel="Kembali" app="SD" kicker="Jenjang SD"
        title="Daftar bersama orang tua" lede="Ajak ayah, ibu, atau walimu. Cuma butuh 2 menit, tanpa kode sekolah.">
        {message && <p className={styles.error} role="alert">{message}</p>}
        <div className={e.card}>
          <ol className={styles.iconSteps}>
            <li><ShieldCheck size={20} aria-hidden="true" /> <span>Orang tua masuk dengan akun Google <strong>milik orang tua</strong>.</span></li>
            <li><HeartHandshake size={20} aria-hidden="true" /> <span>Pilih kelas dan daerah, lalu buat PIN bersama.</span></li>
            <li><Smartphone size={20} aria-hidden="true" /> <span>HP atau laptop ini jadi perangkatmu untuk masuk.</span></li>
          </ol>
          <form action="/auth/google" method="post" className={styles.googleForm}>
            <input type="hidden" name="tujuan" value="wali" />
            <button type="submit" className={styles.google}><GoogleMark /> Orang tua: lanjut dengan Google</button>
          </form>
          <p className={styles.googleHint}>Akun Google orang tua hanya dipakai untuk izin dan bantuan (HP baru atau lupa PIN). Orang tua tidak bisa melihat isi aplikasi anak.</p>
        </div>
        <EntryRows label="Pilihan lain" rows={[
          { href: '/aktivasi/sd', icon: <KeyRound size={20} />, title: 'Punya kode dari guru?', note: 'Aktifkan akun yang dibuat sekolah' },
        ]} />
      </AppEntry>
    );
  }

  return (
    <AppEntry tone="sd" back="/masuk?jenjang=sd" backLabel="Kembali" app="SD" kicker="Jenjang SD"
      title="Sedikit lagi!" lede="Isi bersama anak. Nama dibuat otomatis, tanpa nama asli.">
      <div className={`${e.card} ${sd.card}`}>
        {message && <p className={`${styles.error} ${sd.serverError}`} role="alert">{message}</p>}
        <SignupForm action={registerSd} cities={cityOptions()} grades={['1', '2', '3', '4', '5', '6']} withPin
          consent="Saya orang tua atau wali anak ini, dan saya setuju anak memakai SAVORA (prototipe dengan data fiktif)."
          submit="Buat akun" pending="Menyiapkan akun…"
          footnote={<>Masuk sebagai orang tua: <strong>{guardian.email ?? 'akun Google'}</strong>. Jangan tulis nama asli, alamat, atau cerita nyata.</>} />
        <form action={leaveGuardian} className={styles.links}><button type="submit" className={styles.linkButton}>Bukan akun orang tua? Batal</button></form>
      </div>
    </AppEntry>
  );
}
