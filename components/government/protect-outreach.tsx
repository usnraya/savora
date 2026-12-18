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

export const levels: { id: Level; title: string; Icon: typeof School }[] = [
  { id: 'sd', title: 'SD', Icon: BookOpen },
  { id: 'smp', title: 'SMP', Icon: School },
  { id: 'sma', title: 'SMA', Icon: GraduationCap },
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
    <div className={styles.page}>
      <p className={styles.eyebrow}>SOSIALISASI</p>
      <h1 className={styles.pageTitle}>Urutan sekolah berdasarkan laporan</h1>
      <p className={styles.pageIntro}>Pilih jenjang. Sekolah dengan laporan siswa terbanyak ada di atas, jadi sosialisasi bisa didahulukan di sana.</p>
      <nav aria-label="Pilih jenjang" className={styles.tabs}>
        {levels.map(({ id, title, Icon }) => (
          <Link key={id} href={`/pemerintah/sosialisasi?jenjang=${id}`} aria-current={id === level ? 'page' : undefined} className={styles.tab}>
            <Icon size={20} aria-hidden="true" />{title}
          </Link>
        ))}
      </nav>

      {rows === null ? <p className={styles.empty} role="alert">Data sekolah belum dapat dimuat. Coba lagi nanti.</p> : (
        <>
          <ul className={styles.stats}>
            <li><span>Total laporan</span><strong>{sum}</strong></li>
            <li><span>Sekolah dengan laporan</span><strong>{withReports.length}<small> dari {rows.length}</small></strong></li>
            <li><span>Prioritas pertama</span><strong className={styles.statName}>{withReports[0]?.school_name ?? '—'}</strong></li>
          </ul>
          <section className={styles.rankBox} aria-labelledby="urutan">
            <h2 id="urutan">Urutan sekolah {current.title}</h2>
            {rows.length === 0 ? <p className={styles.empty}>Belum ada sekolah {current.title} yang terverifikasi.</p> : (
              <div className={styles.rankScroll}><table className={styles.rankTable}>
                <caption className="sr-only">Sekolah {current.title} diurutkan dari laporan terbanyak</caption>
                <thead><tr><th scope="col">#</th><th scope="col">Sekolah</th><th scope="col">Laporan</th><th scope="col">30 hari</th><th scope="col">Masih ditangani</th><th scope="col">Jenis terbanyak</th><th scope="col">Saran</th></tr></thead>
                <tbody>{rows.map((r, i) => (
                  <tr key={r.school_id}>
                    <td><span className={`${styles.rankNo} ${i < 3 && r.total > 0 ? styles.rankTop : ''}`}>{i + 1}</span></td>
                    <td className={styles.schoolCell}><strong>{r.school_name}</strong><small>{r.region_name ?? 'Wilayah belum diatur'}</small></td>
                    <td data-label="Laporan"><span className={styles.barCell}><span className={styles.bar} aria-hidden="true"><span style={{ width: `${Math.round((r.total / max) * 100)}%` }} /></span><strong>{r.total}</strong></span></td>
                    <td data-label="30 hari terakhir">{r.last_30_days}</td>
                    <td data-label="Masih ditangani"><span>{r.open_cases}{r.urgent_open > 0 && <small className={styles.urgentText}>{r.urgent_open} butuh bantuan segera</small>}</span></td>
                    <td data-label="Jenis terbanyak">{r.top_category ? label(reportCategories, r.top_category) : '—'}</td>
                    <td data-label="Saran">{r.total === 0 ? <span className={styles.adviceLow}>Belum perlu</span> : i < 3 ? <span className={styles.adviceHigh}>Sosialisasi segera</span> : <span className={styles.adviceMid}>Jadwalkan</span>}</td>
                  </tr>
                ))}</tbody>
              </table></div>
            )}
          </section>
          <p className={styles.fairNote}>Jumlah laporan bukan bukti kesalahan sekolah: sekolah yang siswanya berani melapor bisa terlihat lebih tinggi. Pakai urutan ini untuk merencanakan sosialisasi, bukan untuk menilai atau mengumumkan sekolah. Semua data fiktif.</p>
        </>
      )}
    </div>
  );
}
