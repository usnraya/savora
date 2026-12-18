import { notFound } from 'next/navigation';
import { MoreHorizontal } from 'lucide-react';
import { AddStudentForm } from '@/components/school/add-student-form';
import { IssueCodeForm } from '@/components/school/issue-code-form';
import { StudentCardForm } from '@/components/school/student-card-form';
import { AccountsHeader, Flash, MfaRequired, NotAdmin } from '@/components/school/student-accounts';
import styles from '@/components/school/school.module.css';
import { cardHolders, pickSchool, schoolOverview, type StudentRow } from '@/lib/school/admin';
import { endMembership, revokeCode, setConsent } from './actions';

export const dynamic = 'force-dynamic';

const statusText: Record<string, string> = { provisioned: 'Belum aktif', active: 'Aktif', suspended: 'Ditangguhkan', closed: 'Ditutup' };
const methodText: Record<string, string> = { google_personal: 'Google pribadi', google_institution: 'Google sekolah', username_password: 'Kata sandi', sd_pin: 'PIN SD' };
const purposeText: Record<string, string> = { activation: 'aktivasi', reset: 'reset', device: 'perangkat' };

// Mirrors private.staff_may; the database decides again on every request.
function purposesFor(student: StudentRow, role?: string) {
  if (student.membership !== 'active') return [];
  if (student.status === 'provisioned') return role === 'recovery_officer' ? [] : ['activation'];
  if (student.status !== 'active') return [];
  return student.level === 'sd' ? ['reset', 'device'] : ['reset'];
}

export default async function StudentAccountsPage({ params, searchParams }: {
  params: Promise<{ role: string }>; searchParams: Promise<{ sekolah?: string; info?: string; galat?: string }>;
}) {
  if ((await params).role !== 'sekolah') notFound();
  const query = await searchParams;
  const { schools, school } = await pickSchool(query.sekolah);
  if (!school) return <NotAdmin />;
  if (!school.mfa) return <MfaRequired back={`/sekolah/akun-siswa?sekolah=${school.id}`} />;
  const [overview, cards] = await Promise.all([schoolOverview(school.id), cardHolders(school.id)]);
  const isAdmin = school.role === 'school_admin';

  return (
    <>
      <AccountsHeader current="/sekolah/akun-siswa" schools={schools} school={school} />
      <Flash info={query.info} galat={query.galat} />
      <section className={styles.panel} style={{ marginTop: 20 }} aria-labelledby="daftar-siswa">
        <div className={styles.panelHead}>
          <h2 id="daftar-siswa">Daftar siswa <span className={styles.badge}>{overview?.students.length ?? 0} siswa</span></h2>
          {isAdmin && overview && <AddStudentForm school={school.id} classes={overview.classes} />}
        </div>
        {!overview ? <p className={styles.empty} role="alert">Data tidak dapat dimuat.</p> : overview.students.length === 0 ? (
          <p className={styles.empty}>Belum ada siswa. Tambah satu per satu, atau unggah banyak sekaligus lewat Impor siswa.</p>
        ) : (
          <div className={`${styles.tableWrap} ${styles.studentWrap}`}>
            <table className={`${styles.table} ${styles.tableTop} ${styles.studentTable}`}>
              <thead><tr>
                <th scope="col">Siswa</th><th scope="col">Nama pengguna</th><th scope="col">Status</th>
                <th scope="col">Persetujuan data</th><th scope="col">Akses</th><th scope="col"><span className="sr-only">Aksi lain</span></th>
              </tr></thead>
              <tbody>
                {overview.students.map((s) => {
                  const codes = purposesFor(s, school.role);
                  const sdCard = s.membership === 'active' && s.status === 'active' && s.level === 'sd';
                  const open = Object.keys(s.open_codes);
                  const googleConsent = isAdmin && s.membership === 'active' && s.level && s.level !== 'sd';
                  const canEnd = isAdmin && s.membership === 'active';
                  return (
                    <tr key={s.account_id}>
                      <td className={styles.cellStack}><strong>{s.nickname}</strong><small>{s.local_code}{s.class ? ` · ${s.class} · ${s.level?.toUpperCase()}` : ''}</small></td>
                      <td><code>{s.username ?? '—'}</code></td>
                      <td className={styles.cellStack}><span className={`${styles.badge} ${s.membership !== 'active' ? styles.badgeMuted : s.status === 'active' ? styles.badgeOk : styles.badgeWarn}`}>{s.membership === 'active' ? statusText[s.status] ?? s.status : 'Keanggotaan berakhir'}</span><small>{s.methods.length ? s.methods.map((m) => methodText[m] ?? m).join(', ') : 'Belum ada cara masuk'}</small></td>
                      <td className={styles.cellStack}>
                        <span className={`${styles.badge} ${s.consent ? styles.badgeOk : styles.badgeWarn}`}>{s.consent ? 'Selesai' : 'Tertunda'}</span>
                        {isAdmin && (
                          <form action={setConsent}>
                            <input type="hidden" name="sekolah" value={school.id} /><input type="hidden" name="akun" value={s.account_id} />
                            <input type="hidden" name="lingkup" value="student_data" /><input type="hidden" name="nilai" value={s.consent ? 'tidak' : 'ya'} />
                            <button type="submit" className={styles.miniLink}>{s.consent ? 'Tarik persetujuan' : 'Catat selesai'}</button>
                          </form>
                        )}
                      </td>
                      <td>
                        {!codes.length && !sdCard && !open.length ? <span className={styles.dash}>—</span> : (
                          <div className={styles.cellActions}>
                            {codes.length > 0 && <IssueCodeForm school={school.id} account={s.account_id} purposes={codes} />}
                            {sdCard && <StudentCardForm school={school.id} account={s.account_id} hasCard={cards.has(s.account_id)} />}
                            {open.map((purpose) => (
                              <form key={purpose} action={revokeCode} className={styles.openCode}>
                                <input type="hidden" name="sekolah" value={school.id} /><input type="hidden" name="akun" value={s.account_id} /><input type="hidden" name="tujuan" value={purpose} />
                                <span>Kode {purposeText[purpose] ?? purpose} terbuka</span>
                                <button type="submit" className={styles.miniLink}>Batalkan</button>
                              </form>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className={styles.moreCell}>
                        {googleConsent || canEnd ? (
                          <details className={styles.moreMenu}>
                            <summary aria-label={`Aksi lain untuk ${s.nickname}`}><MoreHorizontal size={18} aria-hidden="true" /> Lainnya</summary>
                            <div className={styles.moreBody}>
                              {googleConsent && (
                                <form action={setConsent}>
                                  <input type="hidden" name="sekolah" value={school.id} /><input type="hidden" name="akun" value={s.account_id} />
                                  <input type="hidden" name="lingkup" value="personal_google" /><input type="hidden" name="nilai" value="ya" />
                                  <button type="submit" className={styles.moreItem}>Catat izin Google pribadi</button>
                                </form>
                              )}
                              {canEnd && (
                                <form action={endMembership} className={styles.moreEnd}>
                                  <input type="hidden" name="sekolah" value={school.id} /><input type="hidden" name="akun" value={s.account_id} />
                                  <strong>Akhiri keanggotaan</strong>
                                  <label>Alasan <select name="alasan" className={styles.select}><option value="pindah">Pindah sekolah</option><option value="lulus">Lulus</option><option value="keluar">Keluar</option></select></label>
                                  <label className={styles.checkRow}><input type="checkbox" name="yakin" value="ya" /> <span>Akses kelas, Google sekolah, kode terbuka, dan sesi siswa di sekolah ini akan dicabut. Progres pribadi tetap milik siswa.</span></label>
                                  <button type="submit" className={styles.miniDanger}>Akhiri keanggotaan</button>
                                </form>
                              )}
                            </div>
                          </details>
                        ) : <span className={styles.dash}>—</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <p className={styles.notice}>Prototipe dengan data fiktif. Kode hanya ditampilkan sekali saat diterbitkan; menerbitkan kode baru membatalkan kode lama dengan tujuan yang sama. Laporan perlindungan dan catatan konseling tidak terlihat di halaman ini.</p>
    </>
  );
}
