import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { caseStatuses, formatDate, label, reportCategories, riskLevels, caseCode } from '@/lib/protection/labels';
import { schoolCases } from './school-data';
import styles from './school.module.css';
import { ReferralDirectory } from './referral-directory';

// No school-wide aggregate or roster is inferred here. Every row is already authorized by school_cases().
export async function SchoolSection({ section }: { section: string }) {
  if (section === 'tindak-lanjut' || section === 'rujukan') {
    const cases = await schoolCases();
    const active = (cases ?? []).filter((item) => item.status !== 'closed');
    const referred = (cases ?? []).filter((item) => item.status === 'referred');
    const isReferral = section === 'rujukan';
    const items = isReferral ? referred : active;
    return (
      <>
        <p className={styles.eyebrow}>{isReferral ? 'RUJUKAN' : 'TINDAK LANJUT'}</p>
        <h1 className={styles.title}>{isReferral ? 'Rujukan kasus' : 'Tindak lanjut kasus'}</h1>
        <p className={styles.intro}>{isReferral ? 'Kasus yang statusnya saat ini dirujuk. Rujukan dilakukan dari detail kasus oleh petugas yang ditugaskan.' : 'Kasus aktif yang ditugaskan kepadamu. Buka detail untuk memperbarui status, menilai risiko, atau menambah catatan internal.'}</p>
        <p className={styles.notice}>Simulasi / demo dengan data fiktif. {isReferral ? 'Daftar ini berdasarkan status kasus saat ini, bukan riwayat lengkap atau status penerimaan lembaga. Tidak ada lembaga nyata yang dihubungi.' : 'Identitas pelapor tidak ditampilkan. Catatan internal tidak terlihat oleh pelajar.'}</p>
        <section className={styles.panel} style={{ marginTop: 20 }} aria-labelledby="daftar"><div className={styles.panelHead}><h2 id="daftar">{isReferral ? 'Status: dirujuk' : 'Kasus aktif'}</h2><Link href="/sekolah/kasus" className={styles.panelLink}>Semua laporan <ArrowRight size={16} aria-hidden="true" /></Link></div>
          {cases === null ? <p className={styles.empty} role="alert">Kasus tidak dapat dimuat. Coba lagi nanti.</p> : items.length === 0 ? <p className={styles.empty}>Belum ada {isReferral ? 'kasus dengan status dirujuk' : 'kasus aktif'} yang ditugaskan.</p> : (
            <ul className={styles.list}>{items.map((item) => <li key={item.case_id}><strong>{caseCode(item.case_reference)}</strong> <span className={styles.badge}>{label(caseStatuses, item.status)}</span><small>{label(reportCategories, item.category)} · risiko {label(riskLevels, item.risk_level)} · {formatDate(item.updated_at)}</small><Link href={`/sekolah/kasus/${item.case_id}`} className={styles.panelLink}>Buka detail</Link></li>)}</ul>
          )}
        </section>
        {isReferral && <ReferralDirectory />}
      </>
    );
  }

  return null;
}

export const schoolSections = ['tindak-lanjut', 'rujukan'] as const;
