import Link from 'next/link';
import { caseStatuses, formatDate, label, reportCategories, riskLevels, caseCode } from '@/lib/protection/labels';
import { schoolCases } from './school-data';
import styles from './school.module.css';

const tabs = [
  { id: 'semua', label: 'Semua' },
  { id: 'aktif', label: 'Aktif' },
  { id: 'perlu-tindakan', label: 'Perlu tindakan' },
  { id: 'rujukan', label: 'Dirujuk' },
  { id: 'selesai', label: 'Ditutup' },
] as const;

type Tab = (typeof tabs)[number]['id'];
const validTab = (value: string | undefined): Tab => tabs.some((tab) => tab.id === value) ? value as Tab : 'semua';

export async function SchoolCases({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const selected = validTab((await searchParams).tab);
  const cases = await schoolCases();
  const visible = (cases ?? []).filter((item) => {
    if (selected === 'aktif') return item.status !== 'closed';
    if (selected === 'perlu-tindakan') return item.status === 'action_required';
    if (selected === 'rujukan') return item.status === 'referred';
    if (selected === 'selesai') return item.status === 'closed';
    return true;
  });
  return (
    <>
      <p className={styles.eyebrow}>LAPORAN KASUS</p>
      <h1 className={styles.title}>Laporan yang ditugaskan</h1>
      <p className={styles.intro}>Kasus jalur sekolah yang ditugaskan kepadamu. Identitas pelapor tidak ditampilkan. Risiko hanya ditetapkan oleh petugas.</p>
      <p className={styles.notice}>Simulasi dengan data fiktif. Laporan yang melibatkan staf sekolah dapat diarahkan melalui jalur independen dan tidak otomatis ditampilkan kepada sekolah.</p>
      <nav aria-label="Filter status kasus" className={styles.actions}>{tabs.map((tab) => <Link key={tab.id} href={tab.id === 'semua' ? '/sekolah/kasus' : `/sekolah/kasus?tab=${tab.id}`} className={selected === tab.id ? styles.button : styles.buttonQuiet} aria-current={selected === tab.id ? 'page' : undefined}>{tab.label}</Link>)}</nav>
      <section className={styles.panel} style={{ marginTop: 16 }} aria-labelledby="daftar"><div className={styles.panelHead}><h2 id="daftar">Daftar kasus</h2><span className={styles.badge}>{cases === null ? 'Belum dimuat' : `${visible.length} kasus ditampilkan`}</span></div>
        {cases === null ? <p className={styles.empty} role="alert">Kasus tidak dapat dimuat. Coba lagi nanti.</p> : visible.length === 0 ? <p className={styles.empty}>Tidak ada kasus pada pilihan ini.</p> : (
          <div className={styles.tableWrap}><table className={styles.table}>
            <caption className="sr-only">Kasus yang ditugaskan kepada akun ini</caption>
            <thead><tr><th scope="col">Referensi</th><th scope="col">Kategori</th><th scope="col">Status</th><th scope="col">Risiko</th><th scope="col">Diperbarui</th><th scope="col">Tindakan</th></tr></thead>
            <tbody>{visible.map((item) => <tr key={item.case_id}>
              <td><strong>{caseCode(item.case_reference)}</strong>{item.needs_immediate_help && <><br /><span className={`${styles.badge} ${styles.badgeWarn}`}>Butuh bantuan segera</span></>}</td>
              <td>{label(reportCategories, item.category)}</td><td>{label(caseStatuses, item.status)}</td><td>{label(riskLevels, item.risk_level)}</td><td>{formatDate(item.updated_at)}</td>
              <td><Link href={`/sekolah/kasus/${item.case_id}`}>Buka kasus</Link></td>
            </tr>)}</tbody>
          </table></div>
        )}
      </section>
    </>
  );
}
