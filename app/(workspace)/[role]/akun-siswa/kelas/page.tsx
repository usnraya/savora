import { notFound, redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { AccountsHeader, Flash, MfaRequired, NotAdmin } from '@/components/school/student-accounts';
import styles from '@/components/school/school.module.css';
import { pickSchool } from '@/lib/school/admin';
import { createSupabaseClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

type Request = { id: string; nickname: string; class: string; pairing: string; label: string | null; status: string; requested_at: string; expires_at: string | null };
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const page = '/sekolah/akun-siswa/kelas';
const time = (value: string) => new Intl.DateTimeFormat('id-ID', { timeStyle: 'short', timeZone: 'Asia/Jakarta' }).format(new Date(value));

async function act(fn: string, form: FormData, extra: Record<string, unknown>, info: string) {
  'use server';
  const school = form.get('sekolah');
  const id = form.get('id');
  if (typeof school !== 'string' || typeof id !== 'string' || !uuid.test(school) || !uuid.test(id)) redirect(page);
  const client = await createSupabaseClient();
  const result = client ? await client.rpc(fn, { p_school: school, p_request: id, ...extra }) : null;
  const data = (result?.data ?? {}) as { ok?: boolean; reason?: string };
  revalidatePath(page);
  redirect(`${page}?sekolah=${school}&${data.ok ? `info=${info}` : `galat=${data.reason === 'forbidden' ? 'ditolak' : encodeURIComponent(data.reason ?? 'gagal')}`}`);
}

async function approve(form: FormData) {
  'use server';
  const minutes = Number(form.get('menit'));
  await act('staff_decide_classroom', form, { p_approve: true, p_minutes: [30, 60, 90, 120].includes(minutes) ? minutes : 60 }, 'disetujui');
}
async function deny(form: FormData) {
  'use server';
  await act('staff_decide_classroom', form, { p_approve: false, p_minutes: null }, 'ditolak');
}
async function end(form: FormData) {
  'use server';
  await act('staff_end_classroom', form, {}, 'diakhiri');
}

// Homeroom teachers (own class) and school admins approve short sessions on shared computers.
export default async function ClassroomPage({ params, searchParams }: {
  params: Promise<{ role: string }>; searchParams: Promise<{ sekolah?: string; info?: string; galat?: string }>;
}) {
  if ((await params).role !== 'sekolah') notFound();
  const query = await searchParams;
  const { schools, school } = await pickSchool(query.sekolah);
  if (!school) return <NotAdmin />;
  if (!school.mfa) return <MfaRequired back={`${page}?sekolah=${school.id}`} />;
  const header = <AccountsHeader current={page} schools={schools} school={school} />;
  if (school.role === 'recovery_officer') {
    return <>{header}<section className={styles.panel} style={{ marginTop: 20 }}><h2>Khusus wali kelas dan admin</h2><p>Persetujuan komputer kelas diberikan oleh wali kelas siswa atau admin sekolah.</p></section></>;
  }
  const client = await createSupabaseClient(false);
  const result = client ? await client.rpc('staff_classroom_requests', { p_school: school.id }) : null;
  const data = (result && !result.error ? result.data : null) as { ok?: boolean; requests?: Request[] } | null;
  const pending = (data?.requests ?? []).filter((r) => r.status === 'pending');
  const active = (data?.requests ?? []).filter((r) => r.status === 'claimed');

  return (
    <>
      <meta httpEquiv="refresh" content="15" />
      {header}
      <Flash info={query.info} galat={query.galat} />
      <section className={styles.panel} style={{ marginTop: 20 }} aria-labelledby="minta-izin">
        <div className={styles.panelHead}><h2 id="minta-izin">Menunggu izin</h2><span className={styles.badge}>{pending.length}</span></div>
        <p>Siswa SD yang memasukkan PIN benar di komputer bersama menunggu di sini. Setujui hanya bila angka di layar siswa sama dengan angka di bawah dan siswanya ada di depanmu.</p>
        {!data?.ok ? <p className={styles.empty} role="alert">Data tidak dapat dimuat.</p> : pending.length === 0 ? <p className={styles.empty}>Tidak ada permintaan. Halaman ini memuat ulang setiap 15 detik.</p> : (
          <ul className={styles.plainList}>
            {pending.map((r) => (
              <li key={r.id} className={styles.panel}>
                <p><strong>{r.nickname}</strong> · kelas {r.class} · {r.label ?? 'komputer'} · {time(r.requested_at)}</p>
                <p>Angka di layar siswa: <span className={styles.pairing}>{r.pairing}</span></p>
                <div className={styles.actions}>
                  <form action={approve} className={styles.inlineForm}>
                    <input type="hidden" name="sekolah" value={school.id} /><input type="hidden" name="id" value={r.id} />
                    <label>Lama sesi <select name="menit" className={styles.select} defaultValue="60">
                      <option value="30">30 menit</option><option value="60">60 menit</option><option value="90">90 menit</option><option value="120">120 menit</option>
                    </select></label>
                    <button type="submit" className={styles.miniButton}>Setujui</button>
                  </form>
                  <form action={deny} className={styles.inlineForm}>
                    <input type="hidden" name="sekolah" value={school.id} /><input type="hidden" name="id" value={r.id} />
                    <button type="submit" className={styles.miniDanger}>Tolak</button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className={styles.panel} style={{ marginTop: 20 }} aria-labelledby="sesi-aktif">
        <div className={styles.panelHead}><h2 id="sesi-aktif">Sesi aktif di komputer kelas</h2><span className={styles.badge}>{active.length}</span></div>
        {active.length === 0 ? <p className={styles.empty}>Tidak ada sesi aktif.</p> : (
          <ul className={styles.plainList}>
            {active.map((r) => (
              <li key={r.id}>
                <form action={end} className={styles.inlineForm}>
                  <input type="hidden" name="sekolah" value={school.id} /><input type="hidden" name="id" value={r.id} />
                  <span><strong>{r.nickname}</strong> · {r.class} · berakhir {r.expires_at ? time(r.expires_at) : '—'}</span>
                  <button type="submit" className={styles.miniDanger}>Akhiri sekarang</button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>
      <p className={styles.notice}>Sesi komputer kelas tidak mendaftarkan perangkat dan berakhir otomatis. Siswa tetap perlu PIN yang benar; angka pasangan saja tidak memberi akses.</p>
    </>
  );
}
