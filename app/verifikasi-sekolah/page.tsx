import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { AuthLayout } from '@/components/auth/auth-layout';
import { Note } from '@/components/auth/note';
import styles from '@/components/auth/auth.module.css';
import { createSupabaseClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Verifikasi sekolah — SAVORA' };

type Registration = {
  id: string; name: string; institution_ref: string; levels: string[]; applicant_role: string;
  applicant_email: string | null; status: string; decision_note: string | null; created_at: string;
};
const statusText: Record<string, string> = { pending: 'Menunggu', verified: 'Disetujui', rejected: 'Ditolak' };
const errors: Record<string, string> = {
  note_required: 'Tulis alasan penolakan (minimal 5 karakter) agar pendaftar tahu langkah berikutnya.',
  not_pending: 'Pendaftaran ini sudah diputuskan.',
  own_registration: 'Kamu tidak bisa memverifikasi pendaftaranmu sendiri.',
  ref_taken: 'Nomor pokok sekolah sudah dipakai sekolah lain.',
  gagal: 'Keputusan belum tersimpan. Coba lagi.',
};

async function decide(form: FormData) {
  'use server';
  const id = form.get('id');
  const approve = form.get('keputusan') === 'setujui';
  const note = form.get('catatan');
  const client = await createSupabaseClient();
  if (!client || typeof id !== 'string' || !/^[0-9a-f-]{36}$/.test(id)) redirect('/verifikasi-sekolah?galat=gagal');
  const { data, error } = await client.rpc('verifier_decide', { p_registration: id, p_approve: approve, p_note: typeof note === 'string' ? note : null });
  const result = (data ?? {}) as { ok?: boolean; reason?: string };
  revalidatePath('/verifikasi-sekolah');
  if (result.reason === 'mfa_required') redirect('/keamanan?kembali=%2Fverifikasi-sekolah');
  if (error || !result.ok) redirect(`/verifikasi-sekolah?galat=${result.reason && result.reason in errors ? result.reason : 'gagal'}`);
  redirect(`/verifikasi-sekolah?info=${approve ? 'disetujui' : 'ditolak'}`);
}

// Platform verifiers only. The database checks the verifier list and MFA on every call.
export default async function VerifySchoolsPage({ searchParams }: { searchParams: Promise<{ galat?: string; info?: string }> }) {
  const client = await createSupabaseClient(false);
  if (!client || !(await client.auth.getUser()).data.user) redirect('/portal');
  const { galat, info } = await searchParams;
  const { data, error } = await client.rpc('verifier_registrations');
  const result = (error ? {} : data ?? {}) as { ok?: boolean; reason?: string; registrations?: Registration[] };
  if (result.reason === 'mfa_required') redirect('/keamanan?kembali=%2Fverifikasi-sekolah');
  if (!result.ok) redirect('/akses-ditolak');
  const list = result.registrations ?? [];

  return (
    <AuthLayout pose="support" aside="Hanya sekolah terverifikasi yang boleh menyiapkan akun anak.">
      <h1 className={styles.title}>Verifikasi sekolah</h1>
      <p className={styles.lede}>Periksa pendaftaran sekolah sebelum sekolah bisa mengelola akun siswa. Persetujuan menjadikan pendaftar admin pertama sekolah itu.</p>
      <Note>Prototipe: data fiktif, tidak ada pengecekan ke lembaga sungguhan.</Note>
      {galat && <p className={styles.error} role="alert">{errors[galat] ?? errors.gagal}</p>}
      {info && <p className={styles.success} role="status">{info === 'disetujui' ? 'Sekolah disetujui dan pendaftar menjadi admin.' : 'Pendaftaran ditolak dengan catatan.'}</p>}
      {list.length === 0 ? <p className={styles.hint}>Belum ada pendaftaran.</p> : (
        <ul className={styles.devices}>
          {list.map((r) => (
            <li key={r.id} className={styles.device} style={{ display: 'grid' }}>
              <span>
                <strong>{r.name}</strong>
                <small>Nomor pokok {r.institution_ref} · {r.levels.map((l) => l.toUpperCase()).join(', ')} · {r.applicant_role} · {r.applicant_email ?? 'tanpa email'} · {statusText[r.status] ?? r.status}{r.decision_note ? ` · ${r.decision_note}` : ''}</small>
              </span>
              {r.status === 'pending' && (
                <form action={decide} className={styles.form}>
                  <input type="hidden" name="id" value={r.id} />
                  <div className={styles.field}>
                    <label htmlFor={`catatan-${r.id}`}>Catatan (wajib bila menolak)</label>
                    <input className={styles.input} id={`catatan-${r.id}`} name="catatan" maxLength={300} />
                  </div>
                  <span style={{ display: 'flex', gap: 8 }}>
                    <button type="submit" name="keputusan" value="setujui" className={styles.primary}>Setujui</button>
                    <button type="submit" name="keputusan" value="tolak" className={styles.danger}>Tolak</button>
                  </span>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}
      <div className={styles.links}><p><Link href="/portal">Kembali ke dashboard</Link></p></div>
    </AuthLayout>
  );
}
