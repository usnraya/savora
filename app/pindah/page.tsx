import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AppEntry, entryStyles as e } from '@/components/auth/app-entry';
import { Note } from '@/components/auth/note';
import { PasswordField } from '@/components/auth/password-field';
import { SubmitButton } from '@/components/auth/submit-button';
import styles from '@/components/auth/auth.module.css';
import { readTransferStep, type TransferPreview } from '@/lib/auth/transfer-step';
import { createAdminClient } from '@/lib/supabase/admin';
import { createSupabaseClient } from '@/lib/supabase/server';
import { cancelTransfer, confirmTransfer, previewTransfer } from './actions';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Pindah sekolah — SAVORA' };

const errors: Record<string, string> = {
  invalid_code: 'Kode belum bisa digunakan. Periksa kembali atau minta kode baru ke sekolah barumu.',
  still_enrolled: 'Akunmu masih terdaftar di sekolah lama. Minta sekolah lama mengakhiri keanggotaanmu dulu, lalu coba lagi.',
  account_unavailable: 'Akun ini sedang tidak aktif. Minta bantuan sekolah.',
  school_unavailable: 'Sekolah barumu belum siap di SAVORA. Minta bantuan admin sekolah.',
  membership_unavailable: 'Data kelasmu di sekolah baru belum siap. Minta bantuan wali kelas.',
  consent_pending: 'Sekolah baru masih menyelesaikan persetujuan. Kodemu belum terpakai.',
  needs_review: 'Perpindahan ini perlu diperiksa petugas sekolah. Tunjukkan pesan ini ke admin sekolah barumu. Kodemu belum terpakai.',
  needs_password: 'Buat kata sandi dulu untuk melanjutkan.',
  'sandi-lemah': 'Kata sandi minimal 10 karakter dan tidak memuat nama penggunamu.',
  'sandi-beda': 'Kedua kata sandi belum sama. Ketik ulang, ya.',
  'terlalu-sering': 'Terlalu banyak percobaan. Tunggu 15 menit lalu coba lagi.',
  gagal: 'Layanan sedang bermasalah. Coba lagi sebentar lagi.',
};
const levels = { sd: 'SD (SAVORA Play)', smp: 'SMP (SAVORA Connect)', sma: 'SMA (SAVORA Rise)' } as const;

export default async function TransferPage({ searchParams }: { searchParams: Promise<{ galat?: string }> }) {
  const client = await createSupabaseClient(false);
  const user = client ? (await client.auth.getUser()).data.user : null;
  if (!user) redirect('/app');
  const { galat } = await searchParams;
  const error = galat ? errors[galat] ?? errors.gagal : null;

  const step = await readTransferStep(user.id);
  const admin = createAdminClient();
  let plan: (TransferPreview & { ok?: boolean }) | null = null;
  if (step && admin) {
    const { data, error: failed } = await admin.rpc('svc_preview_transfer', { p_account: user.id, p_code_hash: step.codeHash });
    plan = failed ? null : (data as TransferPreview & { ok?: boolean });
  }

  if (plan?.ok && plan.level) {
    return (
      <AppEntry back="/app" backLabel="Kembali" title="Periksa dulu sebelum pindah">
        <div className={e.card}>
        {error && <p className={styles.error} role="alert">{error}</p>}
        <dl className={styles.summary}>
          <div><dt>Sekolah baru</dt><dd>{plan.school}</dd></div>
          <div><dt>Jenjang</dt><dd>{levels[plan.level]}</dd></div>
          {plan.username && <div><dt>Nama pengguna</dt><dd>{plan.username}</dd></div>}
        </dl>
        <ul className={styles.hintList}>
          <li>Akunmu tetap sama: progres, lencana, dan catatan pribadimu ikut.</li>
          <li>Catatan konseling dan laporan dari sekolah lama tidak dipindahkan ke sekolah baru.</li>
          {(plan.removed_methods ?? 0) > 0 && <li>{plan.removed_methods} cara masuk tidak diizinkan sekolah baru dan akan dilepas.</li>}
        </ul>
        <form action={confirmTransfer} className={styles.form}>
          {plan.needs_password && (
            <>
              <Note>Sekolah barumu tidak memakai cara masukmu sekarang. Buat kata sandi supaya kamu tetap bisa masuk dengan nama pengguna <strong>{plan.username}</strong>.</Note>
              <PasswordField id="sandi" name="sandi" label="Kata sandi baru" autoComplete="new-password"
                hint="Minimal 10 karakter dan tidak memuat nama penggunamu." />
              <PasswordField id="sandi2" name="sandi2" label="Ketik ulang kata sandi" autoComplete="new-password" />
            </>
          )}
          <SubmitButton pending="Memindahkan…">Ya, pindahkan akunku</SubmitButton>
        </form>
        <form action={cancelTransfer} className={styles.links}>
          <button type="submit" className={styles.linkButton}>Batal, ganti kode</button>
        </form>
        </div>
    </AppEntry>
    );
  }

  return (
    <AppEntry back="/app" backLabel="Kembali" title="Pindah sekolah atau naik jenjang" lede="Sudah punya akun SAVORA dari sekolah lama? Masukkan kode dari sekolah barumu supaya akun yang sama dipakai lagi, tanpa akun ganda.">
      <div className={e.card}>
      {error && <p className={styles.error} role="alert">{error}</p>}
      <form action={previewTransfer} className={styles.form}>
        <div className={styles.field}>
          <label htmlFor="kode">Kode dari sekolah baru</label>
          <input className={styles.input} id="kode" name="kode" required autoComplete="off" autoCapitalize="characters"
            spellCheck={false} maxLength={20} placeholder="XXXX-XXXX-XXXX" />
        </div>
        <SubmitButton pending="Memeriksa…">Periksa kode</SubmitButton>
      </form>
      <p className={styles.hint}>Sekolah lama perlu mengakhiri keanggotaanmu dulu. Kode tidak dipakai sampai kamu menekan konfirmasi.</p>
      </div>
    </AppEntry>
  );
}
