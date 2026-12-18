import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AuthLayout } from '@/components/auth/auth-layout';
import { SubmitButton } from '@/components/auth/submit-button';
import styles from '@/components/auth/auth.module.css';
import { normalizeCode, sha256Hex } from '@/lib/auth/secrets';
import { createSupabaseClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Gabung sebagai staf — SAVORA' };

const errors: Record<string, string> = {
  invalid_code: 'Kode staf belum bisa digunakan. Periksa kembali atau minta kode baru ke admin sekolah.',
  student_account: 'Akun siswa tidak bisa menjadi staf. Masuk dengan akun guru.',
  gagal: 'Permintaan belum berhasil. Coba lagi sebentar lagi.',
};

async function redeem(form: FormData) {
  'use server';
  const raw = form.get('kode');
  const code = typeof raw === 'string' ? normalizeCode(raw) : '';
  if (!/^[A-Z0-9]{8,16}$/.test(code)) redirect('/gabung-staf?galat=invalid_code');
  const client = await createSupabaseClient();
  if (!client || !(await client.auth.getUser()).data.user) redirect('/portal?lanjut=gabung-staf');
  const { data, error } = await client.rpc('staff_redeem_invite', { p_code_hash: sha256Hex(code) });
  const result = (data ?? {}) as { ok?: boolean; reason?: string };
  if (error || !result.ok) redirect(`/gabung-staf?galat=${result.reason && result.reason in errors ? result.reason : 'gagal'}`);
  redirect('/keamanan?kembali=%2Fsekolah%2Fakun-siswa');
}

export default async function JoinStaffPage({ searchParams }: { searchParams: Promise<{ galat?: string }> }) {
  const client = await createSupabaseClient(false);
  if (!client || !(await client.auth.getUser()).data.user) redirect('/portal?lanjut=gabung-staf');
  const { galat } = await searchParams;
  return (
    <AuthLayout pose="support" aside="Terima kasih sudah ikut menjaga siswa.">
      <h1 className={styles.title}>Gabung sebagai staf sekolah</h1>
      <p className={styles.lede}>Masukkan kode staf dari admin sekolahmu. Setelah itu kamu akan diminta mengaktifkan verifikasi dua langkah.</p>
      {galat && <p className={styles.error} role="alert">{errors[galat] ?? errors.gagal}</p>}
      <form action={redeem} className={styles.form}>
        <div className={styles.field}>
          <label htmlFor="kode">Kode staf</label>
          <input className={styles.input} id="kode" name="kode" required autoComplete="off" spellCheck={false} maxLength={20} placeholder="XXXX-XXXX-XXXX" />
        </div>
        <SubmitButton pending="Memeriksa…">Gabung</SubmitButton>
      </form>
      <div className={styles.links}><p>Sekolahmu belum terdaftar? <Link href="/daftar-sekolah">Daftarkan sekolah</Link></p></div>
    </AuthLayout>
  );
}
