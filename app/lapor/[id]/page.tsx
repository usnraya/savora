import { notFound } from "next/navigation";
import { z } from "zod";
import { Frame, Empty, Badge } from "@/components/protection/frame";
import styles from "@/components/protection/protection.module.css";
import { caseStatuses, reportCategories, label, formatDate, caseCode } from "@/lib/protection/labels";
import { authedClient, call, guard } from "@/lib/protection/rpc";

export const dynamic = "force-dynamic";

type Item = { report_id: string; case_reference: string; category: string; status: string; created_at: string };
type Step = { occurred_at: string; status: string; message: string };

export default async function ReportProgress({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ pesan?: string }>;
}) {
  const { id } = await params;
  const { pesan } = await searchParams;
  if (!z.string().uuid().safeParse(id).success) notFound();
  const supabase = await authedClient(false);
  const reports = guard(await call<Item[]>(supabase, "my_reports"));
  const item = reports?.find((r) => r.report_id === id);
  if (!item) notFound();
  const steps = guard(await call<Step[]>(supabase, "my_case_timeline", { p_report_id: id }));

  return (
    <Frame eyebrow="PERKEMBANGAN LAPORAN" title={caseCode(item.case_reference)} flash={pesan}
      intro="Di sini kamu hanya melihat status dan pesan untukmu. Catatan internal tidak ditampilkan."
      links={[{ href: "/lapor", text: "Semua laporan" }]}>
      <p><Badge>{label(caseStatuses, item.status)}</Badge> <span className={styles.meta}>{label(reportCategories, item.category)} · dikirim {formatDate(item.created_at)}</span></p>
      <section className={styles.section} aria-labelledby="linimasa">
        <h2 id="linimasa">Linimasa</h2>
        {!steps || steps.length === 0 ? <Empty>Belum ada pembaruan.</Empty> : (
          <ol className={styles.timeline}>
            {steps.map((step, index) => (
              <li key={index}>
                <strong>{label(caseStatuses, step.status)}</strong>
                <p className={styles.meta}>{formatDate(step.occurred_at)}</p>
                <p>{step.message}</p>
              </li>
            ))}
          </ol>
        )}
      </section>
    </Frame>
  );
}
