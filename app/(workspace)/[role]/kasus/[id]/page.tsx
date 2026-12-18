import { notFound } from 'next/navigation';
import Link from 'next/link';
import { z } from 'zod';
import { CaseCard, type CaseView } from '@/components/protection/case-card';
import { CaseTimeline } from '@/components/protection/case-timeline';
import { schoolCases } from '@/components/school/school-data';
import styles from '@/components/school/school.module.css';
import { caseCode } from '@/lib/protection/labels';

export const dynamic = 'force-dynamic';

export default async function CaseDetail({ params }: { params: Promise<{ role: string; id: string }> }) {
  const { role, id } = await params;
  if (role !== 'sekolah' || !z.string().uuid().safeParse(id).success) notFound();
  const cases = await schoolCases();
  if (cases === null) return <p className={styles.empty} role="alert">Kasus tidak dapat dimuat. Coba lagi nanti.</p>;
  const item = cases.find((entry) => entry.case_id === id);
  if (!item) notFound();
  const view: CaseView = {
    caseId: item.case_id, updateId: item.case_id, reference: item.case_reference, category: item.category,
    urgent: item.needs_immediate_help, contact: item.contact_preference, status: item.status, risk: item.risk_level,
    description: item.description, story: item.attached_story, date: item.created_at,
  };
  return (
    <>
      <Link href="/sekolah/kasus" className={styles.panelLink}>← Kembali ke laporan</Link>
      <p className={styles.eyebrow}>DETAIL KASUS</p><h1 className={styles.title}>{caseCode(item.case_reference)}</h1>
      <p className={styles.intro}>Hanya informasi yang dapat diakses oleh petugas yang ditugaskan. Pesan untuk pelajar terpisah dari catatan internal.</p>
      <p className={styles.notice}>Ini simulasi dengan data fiktif. Jangan memasukkan informasi pribadi atau kejadian nyata.</p>
      <ul style={{ listStyle: 'none', padding: 0, margin: '20px 0 0' }}><CaseCard area="sekolah" view={view} canRefer={['under_assessment', 'action_required', 'in_progress', 'reopened'].includes(view.status)} /></ul>
      <CaseTimeline caseId={item.case_id} />
    </>
  );
}
