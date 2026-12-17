import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { BookOpenCheck, CalendarHeart, CheckCircle2, ClipboardList, HeartHandshake, KeyRound, LifeBuoy, LogIn, Trophy } from 'lucide-react';
import { AppEntry, EntryRows, entryStyles as e } from '@/components/auth/app-entry';
import { Note } from '@/components/auth/note';
import { PasswordField } from '@/components/auth/password-field';
import { SchoolCodeField } from '@/components/auth/school-code-field';
import { SubmitButton } from '@/components/auth/submit-button';
import styles from '@/components/auth/auth.module.css';
import { newUsernameCookie } from '@/lib/auth/guardian';
import { readSession } from '@/lib/auth/session';
import { readTransferStep, type TransferPreview } from '@/lib/auth/transfer-step';
import { createAdminClient } from '@/lib/supabase/admin';
import { createSupabaseClient } from '@/lib/supabase/server';
import { cancelTransfer, confirmTransfer, previewTransfer } from '../pindah/actions';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Hubungkan sekolah — SAVORA' };

const page = '/hubungkan-sekolah';
const errors: Record<string, string> = {
  invalid_code: 'Kode belum bisa dipakai. Periksa lagi, atau minta kode baru ke wali kelas.',
  still_enrolled: 'Akunmu sudah terhubung ke sekolah lain. Minta sekolah lama mengakhiri keanggotaanmu dulu.',
  account_unavailable: 'Akun ini sedang tidak aktif. Minta bantuan sekolah.',
  school_unavailable: 'Sekolah ini belum siap di SAVORA. Minta bantuan admin sekolah.',
  membership_unavailable: 'Data kelasmu di sekolah belum siap. Minta bantuan wali kelas.',
  consent_pending: 'Sekolah masih menyelesaikan persetujuan. Kodemu belum terpakai.',
  needs_review: 'Ini perlu diperiksa petugas sekolah. Tunjukkan pesan ini ke admin sekolah. Kodemu belum terpakai.',
  needs_password: 'Buat kata sandi dulu untuk melanjutkan.',
  'sandi-lemah': 'Kata sandi minimal 10 karakter dan tidak memuat nama penggunamu.',
  'sandi-beda': 'Kedua kata sandi belum sama. Ketik ulang, ya.',
  'terlalu-sering': 'Terlalu banyak percobaan. Tunggu 15 menit lalu coba lagi.',
  gagal: 'Layanan sedang bermasalah. Coba lagi sebentar lagi.',
};
type Level = 'sd' | 'smp' | 'sma';
const levelOf = (roles: string[]): Level | undefined =>
  roles.includes('student_sd') ? 'sd' : roles.includes('student_smp') ? 'smp' : roles.includes('student_sma') ? 'sma' : undefined;
const apps: Record<Level, string> = { sd: 'Play', smp: 'Connect', sma: 'Rise' };
const perks = [
  { icon: Trophy, title: 'Peringkat sekolah', text: 'Bandingkan progres belajar dengan teman satu sekolah.' },
  { icon: CalendarHeart, title: 'Program sekolah', text: 'Kegiatan dan pengumuman dari sekolahmu.' },
  { icon: ClipboardList, title: 'Tugas dari guru', text: 'Latihan yang diberikan gurumu, langsung di aplikasi.' },
  { icon: HeartHandshake, title: 'Layanan BK', text: 'Minta waktu bicara dengan guru BK sekolahmu.' },
];

// Optional step after sign-up, and later from Profil. A school is linked only with the student's own
// code (or QR) from that school, so membership is always verified by the school.
export default async function LinkSchoolPage({ searchParams }: { searchParams: Promise<{ galat?: string; baru?: string; berhasil?: string; dari?: string }> }) {
  const { galat, baru, berhasil, dari } = await searchParams;
  const session = await readSession();
  if (!session.signedIn) {
    return (
      <AppEntry back="/app" backLabel="Kembali" title="Hubungkan sekolah" lede="Masuk dulu ke akun SAVORA-mu, lalu buka lagi QR atau masukkan kode dari sekolah.">
        <EntryRows label="Pilihan" rows={[
          { href: '/app', icon: <LogIn size={20} />, title: 'Masuk atau daftar', note: 'Pilih jenjangmu dulu' },
          { href: '/aktivasi', icon: <KeyRound size={20} />, title: 'Akunmu dibuat sekolah?', note: 'Aktifkan dengan kode dari sekolah' },
        ]} />
      </AppEntry>
    );
  }
  const level = levelOf(session.roles);
  const tone = level;
  const app = level ? apps[level] : undefined;
  const destination = session.destination ?? '/app';
  const skipTo = dari === 'profil' && level ? `/${level}/app/profil` : destination;
  const error = galat ? errors[galat] ?? errors.gagal : null;

  const client = await createSupabaseClient(false);
  const user = client ? (await client.auth.getUser()).data.user : null;
  if (!client || !user) redirect('/app');
  const link = await client.rpc('my_school_link');
  const linked = !link.error && (link.data as { linked?: boolean } | null)?.linked === true;
  const school = !link.error ? (link.data as { school?: string | null } | null)?.school ?? null : null;

  if (berhasil || linked) {
    return (
      <AppEntry tone={tone} app={app} back={skipTo} backLabel="Kembali" title={berhasil ? 'Sekolahmu terhubung!' : 'Sudah terhubung ke sekolah'}
        lede={school ? `Akunmu sekarang terhubung ke ${school}.` : 'Akunmu sudah terhubung ke sekolah.'}>
        <div className={e.card}>
          <p className={styles.success} role="status"><CheckCircle2 size={18} aria-hidden="true" /> Fitur sekolah sudah terbuka di aplikasimu.</p>
          <ul className={styles.perks}>
            {perks.map(({ icon: Icon, title }) => <li key={title}><Icon size={18} aria-hidden="true" /> {title}</li>)}
          </ul>
          <Link href={destination} className={styles.primary}>Lanjut ke aplikasi</Link>
        </div>
      </AppEntry>
    );
  }

  const step = await readTransferStep(user.id);
  const admin = createAdminClient();
  let plan: (TransferPreview & { ok?: boolean }) | null = null;
  if (step && admin) {
    const { data, error: failed } = await admin.rpc('svc_preview_transfer', { p_account: user.id, p_code_hash: step.codeHash });
    plan = failed ? null : (data as TransferPreview & { ok?: boolean });
  }
  if (plan?.ok && plan.level) {
    return (
      <AppEntry tone={tone} app={app} back={skipTo} backLabel="Kembali" title="Ini sekolahmu?">
        <div className={e.card}>
          {error && <p className={styles.error} role="alert">{error}</p>}
          <dl className={styles.summary}>
            <div><dt>Sekolah</dt><dd>{plan.school}</dd></div>
            {plan.username && <div><dt>Nama pengguna</dt><dd>{plan.username}</dd></div>}
          </dl>
          <ul className={styles.hintList}>
            <li>Akunmu tetap sama: progres, lencana, dan nama samaranmu ikut.</li>
            <li>Laporan yang sudah kamu kirim tetap ditangani tim yang sama. Cerita dan catatan pribadimu tidak dibagikan ke sekolah.</li>
            <li>Teman sekolah hanya melihat nama samaranmu di peringkat, bukan nama aslimu.</li>
            {(plan.removed_methods ?? 0) > 0 && <li>{plan.removed_methods} cara masuk tidak dipakai sekolah ini dan akan dilepas.</li>}
          </ul>
          <form action={confirmTransfer} className={styles.form}>
            <input type="hidden" name="halaman" value={page} />
            {plan.needs_password && (
              <>
                <Note>Sekolahmu tidak memakai cara masukmu sekarang. Buat kata sandi supaya kamu bisa masuk dengan nama pengguna <strong>{plan.username}</strong>.</Note>
                <PasswordField id="sandi" name="sandi" label="Kata sandi baru" autoComplete="new-password" hint="Minimal 10 karakter dan tidak memuat nama penggunamu." />
                <PasswordField id="sandi2" name="sandi2" label="Ketik ulang kata sandi" autoComplete="new-password" />
              </>
            )}
            <SubmitButton pending="Menghubungkan…">Ya, hubungkan</SubmitButton>
          </form>
          <form action={cancelTransfer} className={styles.links}>
            <input type="hidden" name="halaman" value={page} />
            <button type="submit" className={styles.linkButton}>Bukan, ganti kode</button>
          </form>
        </div>
      </AppEntry>
    );
  }

  // Shown once after an SD sign-up with a parent: the generated username to write down.
  const jar = await cookies();
  const newName = baru ? jar.get(newUsernameCookie)?.value : undefined;
  const fresh = Boolean(baru);
  return (
    <AppEntry tone={tone} app={app} back={fresh ? undefined : skipTo} backLabel="Kembali"
      title={fresh ? 'Akunmu siap!' : 'Hubungkan sekolah'}
      lede={fresh ? 'Satu langkah lagi kalau mau: hubungkan sekolahmu. Boleh dilewati dulu.' : 'Pakai kode atau QR khusus untukmu dari sekolah.'}>
      {newName && /^[a-z][a-z0-9]{3,19}$/.test(newName) && (
        <div className={styles.usernameBox} role="status">
          <span>Nama penggunamu</span>
          <strong>{newName}</strong>
          <small>Catat bersama orang tua. Dipakai bersama PIN untuk masuk.</small>
        </div>
      )}
      <div className={e.split}>
        <section className={e.card} aria-labelledby="judul-kode">
          <h2 id="judul-kode" className={e.sheetTitle}>Punya kode dari sekolah?</h2>
          {error && <p className={styles.error} role="alert">{error}</p>}
          <form action={previewTransfer} className={styles.form}>
            <input type="hidden" name="halaman" value={page} />
            <SchoolCodeField />
            <SubmitButton pending="Memeriksa…">Periksa kode</SubmitButton>
          </form>
          <div className={styles.skip}>
            <Link href={skipTo} className={styles.skipLink}>Lewati untuk sekarang</Link>
            <p>Kamu bisa menghubungkannya nanti{level ? ' di Profil' : ''}.</p>
          </div>
        </section>
        <div className={e.side}>
          <h2 className={e.sideTitle}>Kalau terhubung, kamu dapat</h2>
          <ul className={styles.perkList}>
            {perks.map(({ icon: Icon, title, text }) => (
              <li key={title}><span aria-hidden="true"><Icon size={20} /></span><div><strong>{title}</strong><small>{text}</small></div></li>
            ))}
          </ul>
          <p className={e.tip}><LifeBuoy size={16} aria-hidden="true" /> Lapor dan Bantuan tetap bisa dipakai tanpa sekolah. <BookOpenCheck size={16} aria-hidden="true" /> Belajar juga.</p>
        </div>
      </div>
    </AppEntry>
  );
}
