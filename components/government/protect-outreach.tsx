import Link from 'next/link';
import { BookOpen, GraduationCap, School } from 'lucide-react';
import { authedClient, call } from '@/lib/protection/rpc';
import { label, reportCategories } from '@/lib/protection/labels';
import styles from './government.module.css';

export type Level = 'sd' | 'smp' | 'sma';
export type RankRow = {
  school_id: string; school_name: string; region_name: string | null; total: number; last_30_days: number;
  open_cases: number; urgent_open: number; top_category: string | null;
};

export const levels: { id: Level; title: string; text: string; Icon: typeof School }[] = [
  { id: 'sd', title: 'SD', text: 'Sekolah dasar, kelas 1–6', Icon: BookOpen },
  { id: 'smp', title: 'SMP', text: 'Sekolah menengah pertama', Icon: School },
  { id: 'sma', title: 'SMA', text: 'Sekolah menengah atas', Icon: GraduationCap },
];

export async function loadRanking(level: Level): Promise<RankRow[] | null> {
  const result = await call<RankRow[]>(await authedClient(false), 'gov_school_case_ranking', { p_level: level });
  return result.ok && Array.isArray(result.data) ? result.data : null;
}

// Schools of one level, most reports first, so outreach goes where it is needed most.
// Counts only: no report text, reporter, or case reference is loaded here.
export async function ProtectOutreach({ level }: { level: Level }) {
  const rows = await loadRanking(level);
  const withReports = rows?.filter((r) => r.total > 0) ?? [];
  const max = Math.max(1, ...withReports.map((r) => r.total));
  const sum = withReports.reduce((n, r) => n + r.total, 0);
  const current = levels.find((l) => l.id === level)!;
  return (
    <>
      <p className={styles.eyebrow}>SOSIALISASI TEPAT SASARAN</p>
      <h1 className={styles.title}>Sekolah yang paling membutuhkan sosialisasi</h1>
      <p className={styles.intro}>Pilih jenjang. Sekolah diurutkan dari jumlah laporan siswa terbanyak, supaya sosialisasi pencegahan didahulukan di sekolah yang paling membutuhkan.</p>
      <nav aria-label="Pilih jenjang" className={styles.levelPick}>
        {levels.map(({ id, title, text, Icon }) => (
          <Link key={id} href={`/pemerintah/sosialisasi?jenjang=${id}`} aria-current={id === level ? 'page' : undefined} className={styles.levelCard}>
            <span className={styles.levelIcon} aria-hidden="true"><Icon size={22} /></span>
            <span><strong>{title}</strong><small>{text}</small></span>
          </Link>
        ))}
      </nav>

      {rows === null ? <p className={styles.empty} role="alert" style={{ marginTop: 16 }}>Data sekolah belum dapat dimuat. Coba lagi nanti.</p> : (
        <>
          <ul className={`${styles.metrics} ${styles.metrics3}`}>
            <li className={styles.metric}><span>Laporan {current.title}</span><strong>{sum}</strong><small>Dari semua sekolah {current.title}</small></li>
            <li className={styles.metric}><span>Sekolah dengan laporan</span><strong>{withReports.length}</strong><small>Dari {rows.length} sekolah terverifikasi</small></li>
            <li className={styles.metric}><span>Prioritas pertama</span><strong className={styles.metricText}>{withReports[0]?.school_name ?? '—'}</strong><small>{withReports[0] ? `${withReports[0].total} laporan` : 'Belum ada laporan'}</small></li>
          </ul>
          <section className={styles.panel} style={{ marginTop: 16 }} aria-labelledby="urutan">
            <div className={styles.panelHead}><h2 id="urutan">Urutan sekolah {current.title}</h2><span className={styles.badge}>Hanya jumlah, tanpa identitas</span></div>
            {rows.length === 0 ? <p className={styles.empty}>Belum ada sekolah {current.title} yang terverifikasi.</p> : (
              <div className={styles.tableWrap}><table className={`${styles.table} ${styles.rankTable}`}>
                <caption className="sr-only">Sekolah {current.title} diurutkan dari laporan terbanyak</caption>
                <thead><tr><th scope="col">#</th><th scope="col">Sekolah</th><th scope="col">Laporan</th><th scope="col">30 hari terakhir</th><th scope="col">Masih ditangani</th><th scope="col">Jenis terbanyak</th><th scope="col">Saran</th></tr></thead>
                <tbody>{rows.map((r, i) => (
                  <tr key={r.school_id}>
                    <td><span className={`${styles.rankNo} ${i < 3 && r.total > 0 ? styles.rankTop : ''}`}>{i + 1}</span></td>
                    <td><strong>{r.school_name}</strong><br /><small className={styles.muted}>{r.region_name ?? 'Wilayah belum diatur'}</small></td>
                    <td data-label="Laporan"><span className={styles.barCell}><span className={styles.bar} aria-hidden="true"><span style={{ width: `${Math.round((r.total / max) * 100)}%` }} /></span><strong>{r.total}</strong></span></td>
                    <td data-label="30 hari terakhir">{r.last_30_days}</td>
                    <td data-label="Masih ditangani"><span>{r.open_cases}{r.urgent_open > 0 && <><br /><small className={styles.urgentText}>{r.urgent_open} butuh bantuan segera</small></>}</span></td>
                    <td data-label="Jenis terbanyak">{r.top_category ? label(reportCategories, r.top_category) : '—'}</td>
                    <td data-label="Saran">{r.total === 0 ? <span className={styles.adviceLow}>Belum perlu</span> : i < 3 ? <span className={styles.adviceHigh}>Sosialisasi segera</span> : <span className={styles.adviceMid}>Jadwalkan</span>}</td>
                  </tr>
                ))}</tbody>
              </table></div>
            )}
            <p className={styles.panelNote} style={{ marginTop: 12 }}>Jumlah laporan bukan bukti kesalahan sekolah: sekolah yang siswanya berani melapor bisa terlihat lebih tinggi. Gunakan urutan ini untuk merencanakan sosialisasi, bukan untuk menilai atau mengumumkan sekolah.</p>
          </section>
        </>
      )}
      <p className={styles.notice} style={{ marginTop: 16 }}><strong>Simulasi / demo.</strong> Semua sekolah dan laporan fiktif.</p>
    </>
  );
}
