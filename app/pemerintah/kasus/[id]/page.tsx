import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { GovUpdateForm } from '@/components/government/gov-update-form';
import { CaseTimeline } from '@/components/protection/case-timeline';
import { govData } from '@/components/government/protect-data';
import styles from '@/components/government/government.module.css';
import { caseCode, caseStatuses, contactPreferences, formatDate, label, reportCategories, riskLevels } from '@/lib/protection/labels';
import { flashFor } from '@/lib/protection/messages';

export const dynamic = 'force-dynamic';
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

// One referral assigned to this officer. Anything else (another officer's, unknown) is a 404.
export default async function Referral({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ pesan?: string }> }) {
  const { id } = await params;
  if (!uuid.test(id)) notFound();
  const { mine, mineError } = await govData();
  if (mine === null) return <p className={styles.empty} role="alert">Rujukan belum dapat dimuat ({mineError ?? 'coba lagi'}).</p>;
  const r = mine.find((item) => item.referral_id === id);
  if (!r) notFound();
  const flash = flashFor((await searchParams).pesan);
  return (
    <>
      <Link href="/pemerintah/kasus" className={styles.link}><ArrowLeft size={15} aria-hidden="true" /> Kembali ke rujukan</Link>
      <p className={styles.eyebrow} style={{ marginTop: 14 }}>DETAIL RUJUKAN</p>
      <h1 className={styles.title}>{caseCode(r.case_reference)}</h1>
      <p className={styles.badgeRow}>
        <span className={styles.badge}>{label(caseStatuses, r.status)}</span>
        <span className={styles.badge}>Risiko {label(riskLevels, r.risk_level).toLowerCase()}</span>
        {r.needs_immediate_help && <span className={`${styles.badge} ${styles.danger}`}>Butuh bantuan segera</span>}
      </p>
      {flash && <p role={flash.tone === 'error' ? 'alert' : 'status'} className={`${styles.flash} ${flash.tone === 'ok' ? styles.flashOk : styles.flashError}`}>{flash.text}</p>}
      <div className={styles.grid} style={{ marginTop: 14 }}>
        <section className={`${styles.panel} ${styles.span6}`} aria-labelledby="dari-sekolah">
          <h2 id="dari-sekolah">Dari sekolah</h2>
          <p className={styles.smallNote}>Dirujuk oleh petugas sekolah pada {formatDate(r.referred_at)}. Nama sekolah dan petugas tidak ditampilkan.</p>
          <h3 style={{ marginTop: 12 }}>Alasan rujukan</h3>
          <p className={styles.quote}>{r.reason}</p>
        </section>
        <section className={`${styles.panel} ${styles.span6}`} aria-labelledby="laporan">
          <h2 id="laporan">Laporan pelajar</h2>
          <dl className={styles.detailGrid}>
            <dt>Kategori</dt><dd>{label(reportCategories, r.category)}</dd>
            <dt>Preferensi kontak</dt><dd>{label(contactPreferences, r.contact_preference)}</dd>
          </dl>
          <p className={styles.quote}>{r.description}</p>
        </section>
      </div>
      <GovUpdateForm referral={r} />
      <CaseTimeline caseId={r.case_id} />
      <p className={styles.scopeLine}>Simulasi dengan data fiktif. Identitas pelapor tidak pernah ditampilkan; jangan memasukkan informasi pribadi atau kejadian nyata.</p>
    </>
  );
}
