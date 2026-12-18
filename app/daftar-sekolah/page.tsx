import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AuthLayout } from '@/components/auth/auth-layout';
import { Note } from '@/components/auth/note';
import { SubmitButton } from '@/components/auth/submit-button';
import styles from '@/components/auth/auth.module.css';
import { createSupabaseClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Daftarkan sekolah — SAVORA' };

type Registration = { id: string; name: string; institution_ref: string; levels: string[]; status: string; decision_note: string | null; created_at: string };
const statusText: Record<string, string> = { pending: 'Menunggu verifikasi', verified: 'Terverifikasi — kamu admin sekolah ini', rejected: 'Ditolak' };
const errors: Record<string, string> = {
  invalid: 'Periksa lagi isian: nama sekolah 5–120 karakter, nomor pokok 8 angka, pilih minimal satu jenjang, dan jabatanmu.',
  already_pending: 'Kamu masih punya pendaftaran yang menunggu verifikasi.',
  ref_taken: 'Nomor pokok sekolah itu sudah terdaftar atau sedang diperiksa.',
  student_account: 'Akun siswa tidak bisa mendaftarkan sekolah.',
  too_many: 'Batas pendaftaran untuk akun ini sudah tercapai. Hubungi tim SAVORA.',
  konfirmasi: 'Centang pernyataan data fiktif dulu.',
  gagal: 'Pendaftaran belum berhasil. Coba lagi sebentar lagi.',
};

async function register(form: FormData) {
  'use server';
  const text = (name: string) => { const v = form.get(name); return typeof v === 'string' ? v.trim() : ''; };
  if (form.get('fiktif') !== 'ya') redirect('/daftar-sekolah?galat=konfirmasi');
  const levels = form.getAll('jenjang').filter((v): v is string => typeof v === 'string' && ['sd', 'smp', 'sma'].includes(v));
  const client = await createSupabaseClient();
  if (!client || !(await client.auth.getUser()).data.user) redirect('/portal?lanjut=daftar-sekolah');
  const { data, error } = await client.rpc('school_register', { p_name: text('nama'), p_ref: text('npsn'), p_levels: levels, p_role: text('jabatan') });
  const result = (data ?? {}) as { ok?: boolean; reason?: string };
  if (error || !result.ok) redirect(`/daftar-sekolah?galat=${result.reason && result.reason in errors ? result.reason : 'gagal'}`);
  redirect('/daftar-sekolah?info=terkirim');
}

export default async function RegisterSchoolPage({ searchParams }: { searchParams: Promise<{ galat?: string; info?: string }> }) {
  const client = await createSupabaseClient(false);
  if (!client || !(await client.auth.getUser()).data.user) redirect('/portal?lanjut=daftar-sekolah');
  const { galat, info } = await searchParams;
  const mine = await client.rpc('my_school_registrations');
  const registrations = (!mine.error && Array.isArray(mine.data) ? mine.data : []) as Registration[];

  return (
    <AuthLayout pose="support" aside="Satu sekolah, satu admin terverifikasi.">
      <h1 className={styles.title}>Daftarkan sekolah</h1>
      <p className={styles.lede}>Tim SAVORA memeriksa setiap pendaftaran sebelum sekolah bisa menyiapkan akun siswa. Setelah disetujui, kamu menjadi admin pertama sekolah itu.</p>
      <Note>Prototipe: gunakan data sekolah fiktif saja. Tidak ada lembaga sungguhan yang dihubungi.</Note>
      {galat && <p className={styles.error} role="alert">{errors[galat] ?? errors.gagal}</p>}
      {info === 'terkirim' && <p className={styles.success} role="status">Pendaftaran terkirim. Statusnya bisa kamu lihat di bawah.</p>}

      {registrations.length > 0 && (
        <>
          <h2 className={styles.subtitle}>Pendaftaranmu</h2>
          <ul className={styles.devices}>
            {registrations.map((r) => (
              <li key={r.id} className={styles.device}>
                <span>
                  <strong>{r.name}</strong>
                  <small>{r.institution_ref} · {r.levels.map((l) => l.toUpperCase()).join(', ')} · {statusText[r.status] ?? r.status}{r.decision_note ? ` · Catatan: ${r.decision_note}` : ''}</small>
                </span>
                {r.status === 'verified' && <Link href="/sekolah/akun-siswa" className={styles.inlineLink}>Buka</Link>}
              </li>
            ))}
          </ul>
          {registrations.some((r) => r.status === 'pending') && (
            <ol className={styles.steps} aria-label="Langkah berikutnya">
              <li>Tim verifikasi SAVORA memeriksa pendaftaranmu. Di prototipe ini, perannya dijalankan akun demo verifikator.</li>
              <li>Setelah disetujui, statusnya berubah menjadi terverifikasi dan tombol <strong>Buka</strong> muncul di sini.</li>
              <li>Kamu menjadi admin sekolah itu: buat akun siswa, lalu bagikan kode staf ke guru lain.</li>
            </ol>
          )}
          {registrations.some((r) => r.status === 'verified') && (
            <p className={styles.hint}><Link href="/sekolah/dashboard" className={styles.inlineLink}>Ke dashboard sekolah</Link></p>
          )}
        </>
      )}

      <h2 className={styles.subtitle}>Pendaftaran baru</h2>
      <form action={register} className={styles.form}>
        <div className={styles.field}>
          <label htmlFor="nama">Nama sekolah</label>
          <input className={styles.input} id="nama" name="nama" required minLength={5} maxLength={120} placeholder="SMP Fiktif Harapan" />
        </div>
        <div className={styles.field}>
          <label htmlFor="npsn">Nomor pokok sekolah (8 angka, fiktif)</label>
          <input className={styles.input} id="npsn" name="npsn" required inputMode="numeric" pattern="[0-9]{8}" maxLength={8} />
        </div>
        <fieldset className={styles.field}>
          <legend>Jenjang</legend>
          {(['sd', 'smp', 'sma'] as const).map((level) => (
            <label key={level} className={styles.check}><input type="checkbox" name="jenjang" value={level} /> {level.toUpperCase()}</label>
          ))}
        </fieldset>
        <div className={styles.field}>
          <label htmlFor="jabatan">Jabatanmu di sekolah</label>
          <input className={styles.input} id="jabatan" name="jabatan" required minLength={3} maxLength={60} placeholder="Operator sekolah" />
        </div>
        <label className={styles.check}><input type="checkbox" name="fiktif" value="ya" required /> Saya memakai data fiktif dan tidak memasukkan data sekolah atau siswa sungguhan.</label>
        <SubmitButton pending="Mengirim…">Kirim pendaftaran</SubmitButton>
      </form>
    </AuthLayout>
  );
}
