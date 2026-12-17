import { notFound } from 'next/navigation';
import { StaffInviteForm } from '@/components/school/staff-invite-form';
import { AccountsHeader, AdminOnly, Flash, MfaRequired, NotAdmin, roleText } from '@/components/school/student-accounts';
import styles from '@/components/school/school.module.css';
import { pickSchool, schoolOverview } from '@/lib/school/admin';
import { createSupabaseClient } from '@/lib/supabase/server';
import { endStaff, revokeStaffInvite } from './actions';

export const dynamic = 'force-dynamic';

type Staff = { id: string; role: string; email: string | null; class: string | null; starts_on: string; self: boolean };
type Invite = { id: string; role: string; class: string | null; expires_at: string };
const date = (value: string) => new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeZone: 'Asia/Jakarta' }).format(new Date(value));

export default async function StaffPage({ params, searchParams }: {
  params: Promise<{ role: string }>; searchParams: Promise<{ sekolah?: string; info?: string; galat?: string }>;
}) {
  if ((await params).role !== 'sekolah') notFound();
  const query = await searchParams;
  const { schools, school } = await pickSchool(query.sekolah);
  if (!school) return <NotAdmin />;
  if (!school.mfa) return <MfaRequired back={`/sekolah/akun-siswa/staf?sekolah=${school.id}`} />;
  const header = <AccountsHeader current="/sekolah/akun-siswa/staf" schools={schools} school={school} />;
  if (school.role !== 'school_admin') return <>{header}<AdminOnly /></>;

  const client = await createSupabaseClient(false);
  const [list, overview] = await Promise.all([client?.rpc('admin_list_staff', { p_school: school.id }), schoolOverview(school.id)]);
  const data = (list && !list.error ? list.data : null) as { ok?: boolean; staff?: Staff[]; invitations?: Invite[] } | null;

  return (
    <>
      {header}
      <Flash info={query.info} galat={query.galat} />
      <section className={styles.panel} style={{ marginTop: 20 }} aria-labelledby="staf-aktif">
        <div className={styles.panelHead}><h2 id="staf-aktif">Staf aktif</h2><span className={styles.badge}>{data?.staff?.length ?? 0} orang</span></div>
        {!data?.ok ? <p className={styles.empty} role="alert">Data staf tidak dapat dimuat.</p> : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead><tr><th scope="col">Email</th><th scope="col">Peran</th><th scope="col">Kelas</th><th scope="col">Mulai</th><th scope="col">Tindakan</th></tr></thead>
              <tbody>
                {data.staff!.map((s) => (
                  <tr key={s.id}>
                    <td>{s.email ?? '—'}{s.self ? ' (kamu)' : ''}</td>
                    <td>{roleText[s.role] ?? s.role}</td>
                    <td>{s.class ?? '—'}</td>
                    <td>{date(s.starts_on)}</td>
                    <td>{s.self ? '—' : (
                      <form action={endStaff} className={styles.inlineForm}>
                        <input type="hidden" name="sekolah" value={school.id} /><input type="hidden" name="id" value={s.id} />
                        <button type="submit" className={styles.miniDanger}>Akhiri</button>
                      </form>
                    )}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className={styles.panel} style={{ marginTop: 20 }} aria-labelledby="undang-staf">
        <h2 id="undang-staf">Undang staf</h2>
        <p>Wali kelas hanya melihat siswa di kelasnya dan bisa menerbitkan kode aktivasi, reset, dan perangkat untuk kelas itu, serta menyetujui sesi komputer kelas. Petugas pemulihan bisa menerbitkan kode reset dan perangkat untuk semua siswa. Keduanya wajib memakai verifikasi dua langkah.</p>
        <StaffInviteForm school={school.id} classes={overview?.classes ?? []} />
        {(data?.invitations?.length ?? 0) > 0 && (
          <>
            <h3>Kode staf yang belum dipakai</h3>
            <ul className={styles.plainList}>
              {data!.invitations!.map((inv) => (
                <li key={inv.id}>
                  <form action={revokeStaffInvite} className={styles.inlineForm}>
                    <input type="hidden" name="sekolah" value={school.id} /><input type="hidden" name="id" value={inv.id} />
                    <span>{roleText[inv.role]}{inv.class ? ` · ${inv.class}` : ''} · berlaku sampai {date(inv.expires_at)}</span>
                    <button type="submit" className={styles.miniQuiet}>Batalkan</button>
                  </form>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </>
  );
}
