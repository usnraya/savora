import type { Metadata } from 'next';
import { Smartphone, KeyRound } from 'lucide-react';
import { AppEntry, entryStyles as e } from '@/components/auth/app-entry';
import { GoogleMark } from '@/components/auth/google-mark';
import { PinFields } from '@/components/auth/pin-fields';
import { SubmitButton } from '@/components/auth/submit-button';
import styles from '@/components/auth/auth.module.css';
import { readGuardian } from '@/lib/auth/guardian';
import { createAdminClient } from '@/lib/supabase/admin';
import { guardianDevice, guardianLeave, guardianPin } from './actions';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Untuk orang tua — SAVORA' };

const errors: Record<string, string> = {
  'pin-lemah': 'PIN harus 6 angka dan tidak mudah ditebak (bukan 111111 atau 123456).',
  'pin-beda': 'Kedua PIN belum sama. Coba ketik ulang.',
  device_in_use: 'Perangkat ini sudah dipakai akun SD lain.',
  email_unverified: 'Email akun Google ini belum terverifikasi oleh Google.',
  'terlalu-sering': 'Terlalu banyak percobaan. Tunggu 15 menit lalu coba lagi.',
  gagal: 'Belum berhasil. Coba lagi sebentar lagi.',
};
const infos: Record<string, string> = {
  perangkat: 'Perangkat ini sekarang bisa dipakai anak untuk masuk dengan nama pengguna dan PIN.',
  pin: 'PIN baru tersimpan. Anak bisa masuk dengan PIN baru.',
};
type Child = { account_id: string; username: string; grade: number | null; linked: boolean };

// For parents and guardians of SD accounts they set up: a new device or a new PIN. Nothing about
// the child's activity, stories, or reports is shown here.
export default async function GuardianPage({ searchParams }: { searchParams: Promise<{ galat?: string; info?: string }> }) {
  const { galat, info } = await searchParams;
  const guardian = await readGuardian();
  const error = galat ? errors[galat] ?? errors.gagal : null;
  const notice = !error && info ? infos[info] ?? null : null;

  if (!guardian) {
    return (
      <AppEntry tone="sd" back="/masuk?jenjang=sd" backLabel="Kembali" app="Play" kicker="Untuk orang tua"
        title="Kelola akun SD anak" lede="Untuk akun yang Anda daftarkan sendiri: pakai HP baru atau atur ulang PIN.">
        {error && <p className={styles.error} role="alert">{error}</p>}
        <div className={e.card}>
          <form action="/auth/google" method="post" className={styles.googleForm}>
            <input type="hidden" name="tujuan" value="wali" />
            <input type="hidden" name="lanjut" value="kelola" />
            <button type="submit" className={styles.google}><GoogleMark /> Masuk dengan Google orang tua</button>
          </form>
          <p className={styles.googleHint}>Pakai akun Google yang sama dengan saat mendaftar. Akun yang dibuat sekolah dibantu oleh wali kelas.</p>
        </div>
      </AppEntry>
    );
  }

  const admin = createAdminClient();
  const list = admin ? await admin.rpc('svc_guardian_children', { p_issuer: guardian.issuer, p_subject: guardian.subject }) : null;
  const children = (!list || list.error || !Array.isArray(list.data) ? [] : list.data) as Child[];

  return (
    <AppEntry tone="sd" back="/masuk?jenjang=sd" backLabel="Kembali" app="Play" kicker="Untuk orang tua"
      title="Akun anak" lede={`Masuk sebagai ${guardian.email ?? 'orang tua'}. Sesi ini berakhir sendiri dalam 15 menit.`}>
      {error && <p className={styles.error} role="alert">{error}</p>}
      {notice && <p className={styles.success} role="status">{notice}</p>}
      {children.length === 0 && (
        <div className={e.card}><p className={styles.hint}>Belum ada akun SD yang didaftarkan dengan akun Google ini.</p></div>
      )}
      {children.map((child) => (
        <section key={child.account_id} className={e.card} aria-labelledby={`anak-${child.account_id}`}>
          <h2 id={`anak-${child.account_id}`} className={e.sheetTitle}>{child.username}</h2>
          <p className={styles.hint}>{child.grade ? `Kelas ${child.grade}` : 'SD'} · {child.linked ? 'Terhubung ke sekolah' : 'Belum terhubung ke sekolah'}</p>
          <form action={guardianDevice} className={styles.form}>
            <input type="hidden" name="anak" value={child.account_id} />
            <SubmitButton pending="Menyimpan…"><Smartphone size={18} aria-hidden="true" /> Pakai HP atau laptop ini untuk {child.username}</SubmitButton>
          </form>
          <details className={styles.details}>
            <summary><KeyRound size={18} aria-hidden="true" /> Lupa PIN? Buat PIN baru</summary>
            <form action={guardianPin} className={styles.form}>
              <input type="hidden" name="anak" value={child.account_id} />
              <PinFields label="PIN baru 6 angka" idPrefix={`${child.account_id}-`} />
              <SubmitButton pending="Menyimpan…">Simpan PIN baru</SubmitButton>
            </form>
          </details>
        </section>
      ))}
      <form action={guardianLeave} className={styles.links}><button type="submit" className={styles.linkButton}>Selesai</button></form>
    </AppEntry>
  );
}
