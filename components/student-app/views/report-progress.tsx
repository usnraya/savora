import type { StudentType } from '@/components/student-app/student-shell';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { HeartHandshake, LifeBuoy } from 'lucide-react';
import { Row, StudentEmpty, StudentFlash, StudentTitle } from '@/components/student-app/student-ui';
import styles from '@/components/student-app/app.module.css';
import { caseStatuses, formatDate, label, reportCategories, caseCode } from '@/lib/protection/labels';
import { authedClient, call, guard } from '@/lib/protection/rpc';
import { markSeen } from '@/lib/student/inbox-server';

type Item = { report_id: string; case_reference: string; category: string; status: string; created_at: string };
type Step = { occurred_at: string; status: string; message: string };

export async function ReportProgressView({ type, params, searchParams }: { type: StudentType; params: Promise<{ id: string }>; searchParams: Promise<{ pesan?: string }> }) {
  const base = `/${type}/app`;
  const { id } = await params;
  const { pesan } = await searchParams;
  if (!z.string().uuid().safeParse(id).success) notFound();
  const supabase = await authedClient(false);
  await markSeen(supabase, 'lapor');
  const item = guard(await call<Item[]>(supabase, 'my_reports'))?.find((report) => report.report_id === id);
  if (!item) notFound();
  const steps = guard(await call<Step[]>(supabase, 'my_case_timeline', { p_report_id: id }));
  return (
    <>
      <StudentTitle title={label(reportCategories, item.category)} back={`${base}/lapor`} subtitle={`${caseCode(item.case_reference)} · ${formatDate(item.created_at)}`} />
      <StudentFlash code={pesan} />
      <p><span className={styles.studentBadge}>{label(caseStatuses, item.status)}</span></p>
      <p className={styles.studentNotice}>Di sini kamu hanya melihat status dan pesan untukmu. Catatan internal tidak ditampilkan.</p>
      {!steps || steps.length === 0 ? <StudentEmpty>Belum ada pembaruan.</StudentEmpty> : <ol className={styles.studentTimeline}>{steps.map((step, index) => <li key={index}><strong>{label(caseStatuses, step.status)}</strong><p style={{ color: '#52647a' }}>{formatDate(step.occurred_at)}</p><p>{step.message}</p></li>)}</ol>}
      <section className={styles.studentSection} aria-labelledby="sambil"><h2 id="sambil">Sambil menunggu</h2>
        <ul className={styles.studentList}>
          <li><Row href={`${base}/bantuan/orang-tepercaya`} icon={<LifeBuoy size={22} aria-hidden="true" />} title="Bicara dengan orang tepercaya" text="Kamu tidak harus menunggu laporan diproses untuk minta bantuan." /></li>
          <li><Row href={`${base}/safe-space?tab=tulis`} icon={<HeartHandshake size={22} aria-hidden="true" />} title="Ceritakan perasaanmu" text="Tulis di Safe Space tanpa nama. Dibaca moderator dulu." /></li>
        </ul>
      </section>
    </>
  );
}
