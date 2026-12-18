import Link from 'next/link';
import { caseStatuses, formatDate, label, reportCategories, riskLevels, caseCode } from '@/lib/protection/labels';
import { flashFor } from '@/lib/protection/messages';
import { byPriority, govData, type GovReferral } from './protect-data';
import styles from './government.module.css';

const tabs = [
  { id: 'aktif', label: 'Aktif', match: (r: GovReferral) => r.status !== 'closed' },
  { id: 'baru', label: 'Baru dari sekolah', match: (r: GovReferral) => r.status === 'referred' },
  { id: 'perlu-info', label: 'Menunggu informasi', match: (r: GovReferral) => r.status === 'action_required' },
  { id: 'ditutup', label: 'Ditutup', match: (r: GovReferral) => r.status === 'closed' },
] as const;
type Tab = (typeof tabs)[number]['id'];
const pick = (value: string | undefined): Tab => tabs.some((t) => t.id === value) ? value as Tab : 'aktif';
const urgent = (r: GovReferral) => r.status !== 'closed' && (r.needs_immediate_help || r.risk_level === 'high' || r.risk_level === 'critical');

export async function ProtectCases({ tab, pesan }: { tab?: string; pesan?: string }) {
  const selected = pick(tab);
  const { mine, mineError } = await govData();
  const flash = flashFor(pesan);
  const current = tabs.find((t) => t.id === selected)!;
  const rows = byPriority((mine ?? []).filter(current.match));
  return (
    <>
      <p className={styles.eyebrow}>RUJUKAN</p><h1 className={styles.title}>Rujukan dari sekolah</h1>
      <p className={styles.intro}>Kasus yang dirujuk petugas sekolah dan ditugaskan kepadamu. Yang butuh bantuan segera atau berisiko tinggi tampil paling atas. Identitas pelapor tidak ditampilkan.</p>
      {flash && <p role={flash.tone === 'error' ? 'alert' : 'status'} className={`${styles.flash} ${flash.tone === 'ok' ? styles.flashOk : styles.flashError}`}>{flash.text}</p>}
      <nav aria-label="Filter rujukan" className={styles.filters}>
        {tabs.map((t) => {
          const count = mine?.filter(t.match).length;
          return <Link key={t.id} href={t.id === 'aktif' ? '/pemerintah/kasus' : `/pemerintah/kasus?tab=${t.id}`} aria-current={t.id === selected ? 'page' : undefined}
            className={t.id === selected ? styles.filterActive : styles.filter}>{t.label}{count !== undefined ? ` (${count})` : ''}</Link>;
        })}
      </nav>
      <section className={styles.panel} style={{ marginTop: 14 }} aria-labelledby="daftar-rujukan">
        <div className={styles.panelHead}><h2 id="daftar-rujukan">{current.label}</h2><span className={styles.badge}>Tanpa identitas pelapor</span></div>
        {mine === null ? <p className={styles.empty} role="alert">Rujukan belum dapat dimuat ({mineError ?? 'coba lagi'}).</p>
          : rows.length === 0 ? <p className={styles.empty}>Tidak ada rujukan pada pilihan ini.</p> : (
          <div className={styles.tableWrap}><table className={styles.table}><caption className="sr-only">Rujukan yang ditugaskan kepada akun ini</caption>
            <thead><tr><th scope="col">Referensi</th><th scope="col">Kategori</th><th scope="col">Status</th><th scope="col">Risiko</th><th scope="col">Dirujuk</th><th scope="col">Tindakan</th></tr></thead>
            <tbody>{rows.map((r) => (
              <tr key={r.referral_id} className={urgent(r) ? styles.urgentRow : undefined}>
                <td><strong>{caseCode(r.case_reference)}</strong>
                  {r.status !== 'closed' && r.needs_immediate_help ? <><br /><span className={`${styles.badge} ${styles.danger}`}>Butuh bantuan segera</span></>
                    : urgent(r) && <><br /><span className={`${styles.badge} ${styles.danger}`}>Risiko tinggi</span></>}</td>
                <td>{label(reportCategories, r.category)}</td>
                <td>{label(caseStatuses, r.status)}</td>
                <td>{label(riskLevels, r.risk_level)}</td>
                <td>{formatDate(r.referred_at)}</td>
                <td><Link className={styles.link} href={`/pemerintah/kasus/${r.referral_id}`}>Buka rujukan</Link></td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </section>
      <p className={styles.scopeLine}>Hanya rujukan yang ditugaskan kepadamu. Rujukan baru dari sekolah ditugaskan oleh supervisor lewat Triase.</p>
    </>
  );
}
