import { CaseCard, type CaseView } from "@/components/protection/case-card";
import { Empty, Frame, Notice } from "@/components/protection/frame";
import styles from "@/components/protection/protection.module.css";
import { authedClient, call, guard, problem } from "@/lib/protection/rpc";

export const dynamic = "force-dynamic";

type Row = {
  case_id: string; case_reference: string; category: string; needs_immediate_help: boolean; involves_school_staff: boolean;
  contact_preference: string; status: string; risk_level: string; description: string; attached_story: string | null; created_at: string;
};

export default async function Independent({ searchParams }: { searchParams: Promise<{ pesan?: string }> }) {
  const { pesan } = await searchParams;
  const supabase = await authedClient(false, "/portal");
  const result = await call<Row[]>(supabase, "independent_cases");
  const loaded = guard(result);
  const rows = loaded ?? [];
  const views: CaseView[] = rows.map((r) => ({
    caseId: r.case_id, updateId: r.case_id, reference: r.case_reference, category: r.category, urgent: r.needs_immediate_help,
    staff: r.involves_school_staff, contact: r.contact_preference, status: r.status, risk: r.risk_level,
    description: r.description, story: r.attached_story, date: r.created_at,
  }));
  return (
    <Frame eyebrow="JALUR INDEPENDEN" title="Kasus jalur independen" wide flash={pesan}
      intro="Kasus yang tidak ditangani sekolah. Hanya kasus yang ditugaskan dan sudah lolos pemeriksaan konflik kepentingan.">
      <Notice>Demonstrasi dengan data fiktif. Penugasan dilakukan tim penerima dan diperiksa ulang terhadap konflik kepentingan.</Notice>
      {views.length === 0 ? <div style={{ marginTop: 24 }}><Empty>{loaded === null ? problem(result.ok ? "gagal" : result.reason) : "Belum ada kasus yang ditugaskan."}</Empty></div> : (
        <ul className={styles.stack} style={{ listStyle: "none", padding: 0 }}>
          {views.map((v) => <CaseCard key={v.caseId} area="independen" view={v} />)}
        </ul>
      )}
    </Frame>
  );
}
