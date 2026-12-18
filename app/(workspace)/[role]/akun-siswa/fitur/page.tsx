import { notFound } from 'next/navigation';
import { AccountsHeader, Flash, MfaRequired, NotAdmin } from '@/components/school/student-accounts';
import styles from '@/components/school/school.module.css';
import { pickSchool } from '@/lib/school/admin';
import { bkPlaces, bkStatus, bkTimes, bkTopics, dateLabel, dateTimeLabel, type BkStatus, type BkTopic } from '@/lib/school/features';
import { createSupabaseClient } from '@/lib/supabase/server';
import { archiveProgram, archiveTask, saveProgram, saveTask, updateBk } from './actions';

export const dynamic = 'force-dynamic';

type Features = {
  ok?: boolean; reason?: string;
  can?: { programs: boolean; tasks: boolean; bk: boolean };
  programs?: { id: string; title: string; body: string; level: 'sd' | 'smp' | 'sma' | null; starts_on: string; ends_on: string | null }[];
  classes?: { id: string; name: string; level: string; academic_year: string }[];
  tasks?: { id: string; title: string; body: string; due_on: string; class: string; done: number; total: number }[];
  bk?: { id: string; topic: BkTopic; preferred: keyof typeof bkTimes; status: BkStatus; scheduled_at: string | null; place: keyof typeof bkPlaces | null; student: string; local_code: string; class: string | null; created_at: string }[];
};
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
const levelText = { sd: 'SD', smp: 'SMP', sma: 'SMA' } as const;

// Program sekolah (admin), tugas kelas (admin or homeroom) and BK requests (Guru BK only).
export default async function SchoolFeaturesPage({ params, searchParams }: {
  params: Promise<{ role: string }>; searchParams: Promise<{ sekolah?: string; info?: string; galat?: string }>;
}) {
  if ((await params).role !== 'sekolah') notFound();
  const query = await searchParams;
  const { schools, school } = await pickSchool(query.sekolah);
  if (!school) return <NotAdmin />;
  if (!school.mfa) return <MfaRequired back={`/sekolah/akun-siswa/fitur?sekolah=${school.id}`} />;
  const header = <AccountsHeader current="/sekolah/akun-siswa/fitur" schools={schools} school={school} />;

  const client = await createSupabaseClient(false);
  const result = client ? await client.rpc('staff_school_features', { p_school: school.id }) : null;
  const data = (result && !result.error ? result.data : null) as Features | null;
  if (!data?.ok) return <>{header}<p className={styles.empty} role="alert">Data belum dapat dimuat. Pastikan kamu staf sekolah ini dan sudah verifikasi dua langkah.</p></>;
  const can = data.can ?? { programs: false, tasks: false, bk: false };
  const hidden = <input type="hidden" name="sekolah" value={school.id} />;

  return (
    <>
      {header}
      <Flash info={query.info} galat={query.galat} />
      <p className={styles.hint} style={{ marginTop: 16 }}>Hanya siswa yang sudah menghubungkan akunnya ke sekolah ini yang melihat program dan tugas. Jangan menulis data pribadi siswa di judul atau isi.</p>

      <section className={styles.panel} style={{ marginTop: 16 }} aria-labelledby="program-judul">
        <div className={styles.panelHead}><h2 id="program-judul">Program sekolah</h2><span className={styles.badge}>{data.programs?.length ?? 0} aktif</span></div>
        {can.programs && (
          <form action={saveProgram} className={styles.formGrid} style={{ marginTop: 12 }}>
            {hidden}
            <label className={styles.fieldLabel}>Judul<input className={styles.input} name="judul" required minLength={3} maxLength={80} placeholder="Contoh: Pekan Literasi" /></label>
            <label className={styles.fieldLabel}>Keterangan (opsional)<textarea className={styles.input} name="isi" maxLength={600} rows={3} /></label>
            <div className={styles.featureRow}>
              <label className={styles.fieldLabel}>Untuk<select className={styles.select} name="jenjang" defaultValue=""><option value="">Semua jenjang</option><option value="sd">SD</option><option value="smp">SMP</option><option value="sma">SMA</option></select></label>
              <label className={styles.fieldLabel}>Mulai<input className={styles.input} type="date" name="mulai" required defaultValue={today()} /></label>
              <label className={styles.fieldLabel}>Selesai (opsional)<input className={styles.input} type="date" name="selesai" /></label>
            </div>
            <button type="submit" className={styles.miniButton}>Terbitkan program</button>
          </form>
        )}
        {(data.programs ?? []).length === 0 ? <p className={styles.empty}>Belum ada program.</p> : (
          <ul className={styles.featureList}>
            {data.programs!.map((p) => (
              <li key={p.id}>
                <div><strong>{p.title}</strong><small>{dateLabel(p.starts_on)}{p.ends_on ? ` – ${dateLabel(p.ends_on)}` : ''} · {p.level ? levelText[p.level] : 'Semua jenjang'}</small>{p.body && <p>{p.body}</p>}</div>
                {can.programs && <form action={archiveProgram}>{hidden}<input type="hidden" name="id" value={p.id} /><button type="submit" className={styles.miniDanger}>Arsipkan</button></form>}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={styles.panel} style={{ marginTop: 20 }} aria-labelledby="tugas-judul">
        <div className={styles.panelHead}><h2 id="tugas-judul">Tugas kelas</h2><span className={styles.badge}>{data.tasks?.length ?? 0} tugas</span></div>
        {!can.tasks ? <p>Tugas dibuat oleh admin sekolah atau wali kelas.</p> : (
          <form action={saveTask} className={styles.formGrid} style={{ marginTop: 12 }}>
            {hidden}
            <div className={styles.featureRow}>
              <label className={styles.fieldLabel}>Kelas<select className={styles.select} name="kelas" required>{(data.classes ?? []).map((c) => <option key={c.id} value={c.id}>{c.name} · {c.level.toUpperCase()} · {c.academic_year}</option>)}</select></label>
              <label className={styles.fieldLabel}>Batas waktu<input className={styles.input} type="date" name="batas" required min={today()} /></label>
            </div>
            <label className={styles.fieldLabel}>Judul<input className={styles.input} name="judul" required minLength={3} maxLength={80} placeholder="Contoh: Latihan pecahan" /></label>
            <label className={styles.fieldLabel}>Petunjuk (opsional)<textarea className={styles.input} name="isi" maxLength={600} rows={3} /></label>
            <button type="submit" className={styles.miniButton}>Kirim tugas</button>
          </form>
        )}
        {(data.tasks ?? []).length > 0 && (
          <ul className={styles.featureList}>
            {data.tasks!.map((t) => (
              <li key={t.id}>
                <div><strong>{t.title}</strong><small>Kelas {t.class} · batas {dateLabel(t.due_on)} · {t.done} dari {t.total} siswa menandai selesai</small>{t.body && <p>{t.body}</p>}</div>
                <form action={archiveTask}>{hidden}<input type="hidden" name="id" value={t.id} /><button type="submit" className={styles.miniDanger}>Arsipkan</button></form>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={styles.panel} style={{ marginTop: 20 }} aria-labelledby="bk-judul">
        <div className={styles.panelHead}><h2 id="bk-judul">Permintaan BK</h2>{can.bk && <span className={styles.badge}>{(data.bk ?? []).filter((r) => r.status === 'menunggu').length} menunggu</span>}</div>
        {!can.bk ? <p>Hanya Guru BK yang melihat permintaan konseling. Admin bisa mengundang Guru BK lewat menu Tim &amp; pengaturan.</p> : (
          <>
            <p>Siswa memilih topik dan waktu, tanpa menulis cerita. Pilih waktu dan tempat. Kalau ada tanda bahaya, ikuti prosedur perlindungan sekolah dan Lapor, bukan jadwal BK biasa.</p>
            {(data.bk ?? []).length === 0 ? <p className={styles.empty}>Belum ada permintaan.</p> : (
              <ul className={styles.featureList}>
                {data.bk!.map((r) => (
                  <li key={r.id}>
                    <div>
                      <strong>{r.student} · {r.local_code}{r.class ? ` · ${r.class}` : ''}</strong>
                      <small>{bkTopics[r.topic]} · ingin {bkTimes[r.preferred].toLowerCase()} · {bkStatus[r.status]}{r.status === 'dijadwalkan' && r.scheduled_at && r.place ? ` · ${dateTimeLabel(r.scheduled_at)}, ${bkPlaces[r.place]}` : ''}</small>
                    </div>
                    {(r.status === 'menunggu' || r.status === 'dijadwalkan') && (
                      <div className={styles.featureActions}>
                        <form action={updateBk} className={styles.inlineForm}>
                          {hidden}<input type="hidden" name="id" value={r.id} /><input type="hidden" name="status" value="dijadwalkan" />
                          <label className={styles.sr} htmlFor={`waktu-${r.id}`}>Waktu</label>
                          <input id={`waktu-${r.id}`} className={styles.input} type="datetime-local" name="waktu" required />
                          <label className={styles.sr} htmlFor={`tempat-${r.id}`}>Tempat</label>
                          <select id={`tempat-${r.id}`} className={styles.select} name="tempat">{(Object.keys(bkPlaces) as (keyof typeof bkPlaces)[]).map((p) => <option key={p} value={p}>{bkPlaces[p]}</option>)}</select>
                          <button type="submit" className={styles.miniButton}>{r.status === 'dijadwalkan' ? 'Ubah jadwal' : 'Jadwalkan'}</button>
                        </form>
                        <form action={updateBk} className={styles.inlineForm}>
                          {hidden}<input type="hidden" name="id" value={r.id} />
                          <button type="submit" name="status" value="selesai" className={styles.miniQuiet}>Selesai</button>
                          <button type="submit" name="status" value="dibatalkan" className={styles.miniDanger}>Batalkan</button>
                        </form>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </section>
    </>
  );
}
