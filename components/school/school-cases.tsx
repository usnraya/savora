import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { caseStatuses, formatDate, label, reportCategories, riskLevels, caseCode } from '@/lib/protection/labels';
import { schoolCases, schoolReferrals } from './school-data';
import styles from './school.module.css';

const tabs = [
  { id: 'semua', label: 'Semua' },
  { id: 'aktif', label: 'Aktif' },
  { id: 'perlu-tindakan', label: 'Perlu tindakan' },
  { id: 'rujukan', label: 'Dirujuk' },
  { id: 'selesai', label: 'Ditutup' },
] as const;

type Tab = (typeof tabs)[number]['id'];
const riskRank: Record<string, number> = { critical: 3, high: 2, medium: 1, low: 0, pending_assessment: 0 };
const urgent = (item: { needs_immediate_help: boolean; risk_level: string; status: string }) =>
  item.status !== 'closed' && (item.needs_immediate_help || item.risk_level === 'high' || item.risk_level === 'critical');
const validTab = (value: string | undefined): Tab => tabs.some((tab) => tab.id === value) ? value as Tab : 'semua';

export async function SchoolCases({ searchParams, flash }: { searchParams: Promise<{ tab?: string }>; flash?: React.ReactNode }) {
  const selected = validTab((await searchParams).tab);
  const [cases, referrals] = await Promise.all([schoolCases(), schoolReferrals()]);
  // A referred case stays under Dirujuk while the government handles it, whatever its status.
  const referred = (item: { case_id: string; status: string }) => referrals ? referrals.has(item.case_id) : item.status === 'referred';
  const visible = (cases ?? []).filter((item) => {
    if (selected === 'aktif') return item.status !== 'closed';
    if (selected === 'perlu-tindakan') return item.status === 'action_required';
    if (selected === 'rujukan') return referred(item);
    if (selected === 'selesai') return item.status === 'closed';
    return true;
  }).sort((a, b) =>
    // Open cases needing help now come first, then risk set by staff, then the longest-waiting update.
    Number(b.status !== 'closed') - Number(a.status !== 'closed') ||
    Number(b.needs_immediate_help) - Number(a.needs_immediate_help) ||
    (riskRank[b.risk_level] ?? 0) - (riskRank[a.risk_level] ?? 0) ||
    Date.parse(a.updated_at) - Date.parse(b.updated_at));
  return (
    <>
      <p className={styles.eyebrow}>LAPORAN KASUS</p>
      <h1 className={styles.title}>Laporan yang ditugaskan</h1>
      <p className={styles.intro}>Kasus jalur sekolah yang ditugaskan kepadamu, termasuk tindak lanjut dan rujukan. Yang butuh bantuan segera atau berisiko tinggi tampil paling atas. Identitas pelapor tidak ditampilkan; risiko hanya ditetapkan oleh petugas.</p>
      {flash}
      <p className={styles.notice}>Simulasi dengan data fiktif. Laporan yang melibatkan staf sekolah dapat diarahkan melalui jalur independen dan tidak otomatis ditampilkan kepada sekolah.</p>
      <nav aria-label="Filter status kasus" className={styles.tabs}>{tabs.map((tab) => <Link key={tab.id} href={tab.id === 'semua' ? '/sekolah/kasus' : `/sekolah/kasus?tab=${tab.id}`} aria-current={selected === tab.id ? 'page' : undefined}>{tab.label}</Link>)}</nav>
      <section className={styles.panel} style={{ marginTop: 16 }} aria-labelledby="daftar"><div className={styles.panelHead}><h2 id="daftar">Daftar kasus</h2><span className={styles.badge}>{cases === null ? 'Belum dimuat' : `${visible.length} kasus ditampilkan`}</span></div>
        {cases === null ? <p className={styles.empty} role="alert">Kasus tidak dapat dimuat. Coba lagi nanti.</p> : visible.length === 0 ? <p className={styles.empty}>Tidak ada kasus pada pilihan ini.</p> : (
          <div className={styles.tableWrap}><table className={styles.table}>
            <caption className="sr-only">Kasus yang ditugaskan kepada akun ini</caption>
            <thead><tr><th scope="col">Referensi</th><th scope="col">Kategori</th><th scope="col">Status</th><th scope="col">Risiko</th><th scope="col">Diperbarui</th><th scope="col">Tindakan</th></tr></thead>
            <tbody>{visible.map((item) => <tr key={item.case_id} className={urgent(item) ? styles.urgentRow : undefined}>
              <td className={styles.cellStack}><strong>{caseCode(item.case_reference)}</strong>{item.status !== 'closed' && item.needs_immediate_help ? <span className={`${styles.badge} ${styles.badgeWarn}`}>Butuh bantuan segera</span> : urgent(item) && <span className={`${styles.badge} ${styles.badgeWarn}`}>Risiko tinggi</span>}</td>
              <td>{label(reportCategories, item.category)}</td>
              <td className={styles.cellStack}><span>{label(caseStatuses, item.status)}</span>{referrals?.has(item.case_id) && <small>{referrals.get(item.case_id)!.assigned ? 'Ditangani Pusat Perlindungan' : 'Menunggu petugas Pusat Perlindungan'}</small>}</td>
              <td><span className={`${styles.riskChip} ${styles[`risk_${item.risk_level}`] ?? ''}`}>{label(riskLevels, item.risk_level)}</span></td>
              <td className={styles.nowrap}>{formatDate(item.updated_at)}</td>
              <td><Link href={`/sekolah/kasus/${item.case_id}`} className={styles.openLink} aria-label={`Buka kasus ${caseCode(item.case_reference)}`}>Buka <ChevronRight size={15} aria-hidden="true" /></Link></td>
            </tr>)}</tbody>
          </table></div>
        )}
      </section>
    </>
  );
}
