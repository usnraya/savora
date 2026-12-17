import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ShieldCheck } from 'lucide-react';
import { AuthLayout } from '@/components/auth/auth-layout';
import { SubmitButton } from '@/components/auth/submit-button';
import styles from '@/components/auth/auth.module.css';
import { readSession } from '@/lib/auth/session';
import { createSupabaseClient } from '@/lib/supabase/server';
import { restartEnrolment, verifyFactor } from './actions';
import { safeReturn } from './return-path';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Verifikasi dua langkah — SAVORA' };

const errors: Record<string, string> = {
  kode: 'Kode belum cocok atau sudah lewat. Masukkan 6 angka terbaru dari aplikasi autentikator.',
  gagal: 'Verifikasi belum bisa disiapkan. Coba lagi sebentar lagi.',
};

function CodeForm({ factorId, back, label }: { factorId: string; back: string; label: string }) {
  return (
    <form action={verifyFactor} className={styles.form}>
      <input type="hidden" name="faktor" value={factorId} />
      <input type="hidden" name="kembali" value={back} />
      <div className={styles.field}>
        <label htmlFor="kode">Kode 6 angka</label>
        <input className={styles.input} id="kode" name="kode" inputMode="numeric" autoComplete="one-time-code"
          pattern="[0-9 ]{6,7}" maxLength={7} required />
      </div>
      <SubmitButton pending="Memeriksa…">{label}</SubmitButton>
    </form>
  );
}

// Staff only: TOTP enrolment and step-up. Student accounts never need this page.
export default async function SecurityPage({ searchParams }: { searchParams: Promise<{ kembali?: string; galat?: string; daftar?: string }> }) {
  const session = await readSession();
  if (!session.signedIn) redirect('/portal');
  if (!session.roles.some((role) => role === 'school' || role === 'government')) redirect(session.destination);
  const query = await searchParams;
  const back = safeReturn(query.kembali);
  const error = query.galat ? errors[query.galat] ?? errors.gagal : null;
  const client = await createSupabaseClient(false);
  if (!client) redirect('/portal');

  const [{ data: level }, { data: factors }] = await Promise.all([
    client.auth.mfa.getAuthenticatorAssuranceLevel(),
    client.auth.mfa.listFactors(),
  ]);
  const verified = (factors?.all ?? []).find((f) => f.factor_type === 'totp' && f.status === 'verified');

  if (level?.currentLevel === 'aal2') {
    return (
      <AuthLayout pose="support" aside="Akun staf terlindungi dua lapis.">
        <h1 className={styles.title}><ShieldCheck size={24} aria-hidden="true" /> Verifikasi dua langkah aktif</h1>
        <p className={styles.lede}>Sesi ini sudah terverifikasi. Data siswa bisa dibuka sesuai peranmu.</p>
        <div className={styles.links}><p><Link href={back}>Lanjutkan</Link></p></div>
      </AuthLayout>
    );
  }

  if (verified) {
    return (
      <AuthLayout pose="support" aside="Satu langkah lagi.">
        <h1 className={styles.title}>Masukkan kode verifikasi</h1>
        <p className={styles.lede}>Buka aplikasi autentikator di HP-mu, lalu ketik 6 angka untuk SAVORA.</p>
        {error && <p className={styles.error} role="alert">{error}</p>}
        <CodeForm factorId={verified.id} back={back} label="Verifikasi" />
        <p className={styles.hint}>HP hilang? Minta admin lain atau tim operasional SAVORA mengatur ulang verifikasi dua langkahmu.</p>
      </AuthLayout>
    );
  }

  // No verified factor: enrol only when asked, after removing any unfinished attempt.
  if (query.daftar !== '1') {
    return (
      <AuthLayout pose="support" aside="Melindungi data siswa dimulai dari akun staf.">
        <h1 className={styles.title}>Aktifkan verifikasi dua langkah</h1>
        <p className={styles.lede}>Staf sekolah wajib memakai kode dari aplikasi autentikator (Google Authenticator, Microsoft Authenticator, atau sejenisnya) sebelum membuka data siswa.</p>
        <form action={restartEnrolment} className={styles.form}>
          <input type="hidden" name="kembali" value={back} />
          <SubmitButton>Mulai</SubmitButton>
        </form>
      </AuthLayout>
    );
  }

  const enrolled = await client.auth.mfa.enroll({ factorType: 'totp', friendlyName: `SAVORA ${new Date().toISOString().slice(0, 16)}` });
  if (enrolled.error || !enrolled.data) {
    return (
      <AuthLayout pose="support">
        <h1 className={styles.title}>Verifikasi dua langkah belum bisa disiapkan</h1>
        <p className={styles.error} role="alert">Proyek Supabase mungkin belum mengaktifkan MFA TOTP, atau ada percobaan lain yang belum selesai.</p>
        <form action={restartEnrolment} className={styles.form}>
          <input type="hidden" name="kembali" value={back} />
          <SubmitButton variant="secondary">Coba lagi</SubmitButton>
        </form>
      </AuthLayout>
    );
  }
  return (
    <AuthLayout pose="support" aside="Pindai sekali, pakai setiap masuk.">
      <h1 className={styles.title}>Pindai kode QR</h1>
      <p className={styles.lede}>Buka aplikasi autentikator, pilih tambah akun, lalu pindai kode ini. Setelah itu masukkan 6 angka yang muncul.</p>
      {error && <p className={styles.error} role="alert">{error}</p>}
      {/* eslint-disable-next-line @next/next/no-img-element -- data URL from Supabase, not a remote image */}
      <img src={enrolled.data.totp.qr_code} alt="Kode QR untuk aplikasi autentikator" width={200} height={200} className={styles.qr} />
      <details className={styles.hint}>
        <summary>Tidak bisa memindai? Ketik kunci ini</summary>
        <code className={styles.secret}>{enrolled.data.totp.secret}</code>
      </details>
      <CodeForm factorId={enrolled.data.id} back={back} label="Aktifkan" />
    </AuthLayout>
  );
}
