import { notFound } from 'next/navigation';
import { z } from 'zod';
import Link from 'next/link';
import { SdIcon } from '@/components/student-app/sd-icon';
import { AppHeader, Empty, Flash } from '@/components/student-app/ui';
import styles from '@/components/student-app/app.module.css';
import { caseStatuses, formatDate, label, reportCategories, caseCode } from '@/lib/protection/labels';
import { authedClient, call, guard } from '@/lib/protection/rpc';
import { markSeen } from '@/lib/student/inbox-server';

type Item = { report_id: string; case_reference: string; category: string; status: string; created_at: string };
type Step = { occurred_at: string; status: string; message: string };

export default async function ChildReportProgress({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ pesan?: string }> }) {
  const { id } = await params;
  const { pesan } = await searchParams;
  if (!z.string().uuid().safeParse(id).success) notFound();
  const supabase = await authedClient(false);
  const item = guard(await call<Item[]>(supabase, 'my_reports'))?.find((r) => r.report_id === id);
  if (!item) notFound();
  const steps = guard(await call<Step[]>(supabase, 'my_case_timeline', { p_report_id: id }));
  await markSeen(supabase, 'lapor');
  return (
    <>
      <AppHeader title="Detail laporan" back="/sd/app/lapor" />
      <Flash code={pesan} />
      <section className={styles.helpMain} aria-labelledby="status">
        <SdIcon name="bantuan" size={72} className={styles.helpMainIcon} />
        <div>
          <h2 id="status">Laporanmu sudah tersimpan</h2>
          <p><span className={styles.pill}>{label(caseStatuses, item.status)}</span></p>
          <p>{label(reportCategories, item.category)} · {formatDate(item.created_at)}</p>
          <p>Nomor laporan: {caseCode(item.case_reference)}</p>
        </div>
      </section>
      <p className={styles.notice}>Di sini kamu melihat status dan pesan untukmu. Di prototipe ini belum ada petugas nyata. Kalau kamu dalam bahaya atau masih takut, ceritakan juga ke orang dewasa tepercaya.</p>
      <section className={styles.section} aria-labelledby="langkah">
        <h2 id="langkah">Perkembangan</h2>
        {!steps || steps.length === 0 ? <Empty>Belum ada pembaruan.</Empty> : (
          <ol className={styles.timeline}>
            {steps.map((step, index) => (
              <li key={index}><strong>{label(caseStatuses, step.status)}</strong><p className={styles.muted} style={{ margin: '2px 0' }}>{formatDate(step.occurred_at)}</p><p style={{ margin: 0 }}>{step.message}</p></li>
            ))}
          </ol>
        )}
      </section>
      <div className={styles.helpActions} style={{ marginTop: 20 }}>
        <Link href="/sd/app/lapor#laporanku" className={styles.homeGhost} style={{ marginTop: 0 }}>Semua laporanku</Link>
        <Link href="/sd/app/bantuan" className={styles.homeGhost} style={{ marginTop: 0 }}>Kembali ke Bantuan</Link>
      </div>
    </>
  );
}
