import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { KeyRound, UserRound } from 'lucide-react';
import { AccountFrame } from '@/components/student-app/account-frame';
import { GoogleMark } from '@/components/auth/google-mark';
import { PasswordField } from '@/components/auth/password-field';
import { SubmitButton } from '@/components/auth/submit-button';
import styles from '@/components/auth/auth.module.css';
import { isReverified } from '@/lib/auth/reverify';
import { createSupabaseClient } from '@/lib/supabase/server';
import { addPassword, endVerification, unlinkGoogle, verifyPassword } from './actions';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Cara masuk — SAVORA' };

type Method = { id: string; method: 'google' | 'username_password' | 'sd_pin'; google_kind: 'personal' | 'institution' | null; email_hint: string | null };
type Options = { state?: string; level?: string; google?: boolean; username?: boolean; username_name?: string | null };

const errors: Record<string, string> = {
  verifikasi: 'Verifikasi belum berhasil atau sudah lewat 5 menit. Ulangi verifikasi dulu.',
  'terlalu-sering': 'Terlalu banyak percobaan. Tunggu 15 menit lalu coba lagi.',
  'google-batal': 'Pemilihan akun Google dibatalkan. Tidak ada yang berubah.',
  'google-gagal': 'Google belum bisa dihubungi. Coba lagi sebentar lagi.',
  'sesi-habis': 'Langkah Google sudah kedaluwarsa. Mulai lagi dari tombol di bawah.',
  'cara-terakhir': 'Ini satu-satunya cara masukmu. Tambahkan kata sandi dulu sebelum melepas Google.',
  personal_google_not_allowed: 'Sekolahmu belum mengizinkan akun Google pribadi. Gunakan akun Google sekolah.',
  domain_not_allowed: 'Akun Google ini bukan akun sekolah yang diizinkan.',
  email_mismatch: 'Akun Google ini tidak cocok dengan email sekolah yang terdaftar untukmu.',
  method_not_allowed: 'Cara masuk ini belum diizinkan sekolahmu untuk jenjangmu.',
  consent_pending: 'Izin memakai Google pribadi belum tercatat di sekolah. Minta wali kelas mencatatnya dulu.',
  membership_unavailable: 'Data kelasmu sedang tidak aktif, jadi cara masuk belum bisa diubah.',
  identity_already_linked: 'Akun Google ini sudah terhubung ke akun lain. Tidak ada yang dipindahkan. Pilih akun Google lain atau minta bantuan sekolah.',
  'sandi-lemah': 'Kata sandi minimal 10 karakter dan tidak memuat nama penggunamu.',
  'sandi-beda': 'Kedua kata sandi belum sama. Ketik ulang, ya.',
  gagal: 'Permintaan belum berhasil. Coba lagi atau minta bantuan sekolah.',
};
const infos: Record<string, string> = {
  terverifikasi: 'Terverifikasi. Selama 5 menit kamu bisa mengubah cara masuk.',
  tertaut: 'Akun Google sudah terhubung. Lain kali kamu bisa masuk dengan Google tanpa kode.',
  dilepas: 'Akun Google sudah dilepas dari akunmu.',
  sandi: 'Kata sandi tersimpan. Kamu sekarang juga bisa masuk dengan nama pengguna.',
};

function label(method: Method) {
  if (method.method === 'google') return method.google_kind === 'institution' ? 'Google sekolah' : 'Google pribadi';
  return method.method === 'username_password' ? 'Nama pengguna dan kata sandi' : 'PIN di perangkat terdaftar';
}

export default async function LoginMethodsPage({ searchParams }: { searchParams: Promise<{ galat?: string; info?: string }> }) {
  const client = await createSupabaseClient(false);
  const user = client ? (await client.auth.getUser()).data.user : null;
  if (!client || !user) redirect('/app');
  const { galat, info } = await searchParams;
  const [methodResult, optionResult] = await Promise.all([client.rpc('my_login_methods'), client.rpc('my_login_options')]);
  const methods = (!methodResult.error && Array.isArray(methodResult.data) ? methodResult.data : []) as Method[];
  const options = (optionResult.error ? {} : optionResult.data ?? {}) as Options;
  const verified = await isReverified(user.id);
  const hasPassword = methods.some((m) => m.method === 'username_password');
  const googles = methods.filter((m) => m.method === 'google');
  const error = galat ? errors[galat] ?? errors.gagal : null;
  const notice = info ? infos[info] ?? null : null;

  return (
    <AccountFrame back="/app" title="Cara masuk" lede="Lihat cara masuk yang aktif, hubungkan Google, atau tambahkan kata sandi sebagai cadangan.">
      {error && <p className={styles.error} role="alert">{error}</p>}
      {notice && <p className={styles.success} role="status">{notice}</p>}

      <h2 className={styles.subtitle}>Yang aktif sekarang</h2>
      {methods.length === 0 ? (
        <p className={styles.hint}>Akun ini belum memakai akun sekolah SAVORA, jadi cara masuknya tidak diatur di sini.</p>
      ) : (
        <ul className={styles.devices}>
          {methods.map((method) => (
            <li key={method.id} className={styles.device}>
              <span>
                <strong>{label(method)}</strong>
                <small>{method.method === 'google' ? method.email_hint ?? 'Akun Google' : method.method === 'username_password' ? options.username_name ?? '' : 'Khusus SD'}</small>
              </span>
              {method.method === 'google' && verified && (
                <form action={unlinkGoogle}>
                  <input type="hidden" name="id" value={method.id} />
                  <button type="submit" className={styles.danger} disabled={!hasPassword}
                    aria-describedby={hasPassword ? undefined : 'lepas-syarat'}>Lepas</button>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}
      {verified && googles.length > 0 && !hasPassword && (
        <p id="lepas-syarat" className={styles.hint}>Google baru bisa dilepas setelah kamu punya cara masuk lain yang berfungsi.</p>
      )}

      {options.state === 'active' && options.level !== 'sd' && (
        verified ? (
          <>
            {options.google && (
              <>
                <h2 className={styles.subtitle}>Hubungkan akun Google</h2>
                <p className={styles.hint}>Google hanya dipakai untuk membuktikan dirimu. Sekolah tetap menentukan kelas dan aksesmu.</p>
                <form action="/auth/google" method="post" className={styles.googleForm}>
                  <input type="hidden" name="tujuan" value="tautkan" />
                  <button type="submit" className={styles.google}><GoogleMark /> Pilih akun Google</button>
                </form>
              </>
            )}
            {options.username && !hasPassword && (
              <>
                <h2 className={styles.subtitle}>Tambah kata sandi</h2>
                <p className={styles.hint}>Nama penggunamu: <strong>{options.username_name}</strong>. Berguna kalau suatu saat tidak bisa memakai Google.</p>
                <form action={addPassword} className={styles.form}>
                  <PasswordField id="sandi" name="sandi" label="Kata sandi baru" autoComplete="new-password"
                    hint="Minimal 10 karakter dan tidak memuat nama penggunamu." />
                  <PasswordField id="sandi2" name="sandi2" label="Ketik ulang kata sandi" autoComplete="new-password" />
                  <SubmitButton pending="Menyimpan…">Simpan kata sandi</SubmitButton>
                </form>
              </>
            )}
            <form action={endVerification} className={styles.links}>
              <button type="submit" className={styles.linkButton}>Selesai</button>
            </form>
          </>
        ) : (
          <>
            <h2 className={styles.subtitle}><KeyRound size={18} aria-hidden="true" /> Verifikasi dulu</h2>
            <p className={styles.hint}>Demi keamanan, buktikan bahwa ini kamu sebelum mengubah cara masuk.</p>
            {hasPassword ? (
              <form action={verifyPassword} className={styles.form}>
                <PasswordField id="sandi-lama" name="sandi" label="Kata sandimu sekarang" />
                <SubmitButton pending="Memeriksa…">Verifikasi</SubmitButton>
              </form>
            ) : googles.length > 0 ? (
              <form action="/auth/google" method="post" className={styles.googleForm}>
                <input type="hidden" name="tujuan" value="verifikasi" />
                <button type="submit" className={styles.google}><GoogleMark /> Verifikasi dengan Google</button>
              </form>
            ) : (
              <p className={styles.hint}>Tidak ada cara verifikasi yang tersedia. Minta bantuan sekolah.</p>
            )}
          </>
        )
      )}
      {options.level === 'sd' && (
        <p className={styles.hint}><UserRound size={16} aria-hidden="true" /> Akun SD masuk dengan PIN di perangkat terdaftar. Untuk mengganti PIN, minta kode reset ke sekolah.</p>
      )}
      {options.state && options.state !== 'active' && options.state !== 'legacy' && (
        <p className={styles.hint}>Akunmu belum aktif di sekolah, jadi cara masuk belum bisa diubah.</p>
      )}

      <div className={styles.links}>
        <p><Link href="/profil/perangkat">Perangkat dan sesi</Link></p>
      </div>
      </AccountFrame>
  );
}
