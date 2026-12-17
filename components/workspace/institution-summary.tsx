import Link from "next/link";
import { Badge, Empty } from "@/components/protection/frame";
import { authedClient, call, guard } from "@/lib/protection/rpc";
import { caseStatuses, formatDate, label, riskLevels, caseCode } from "@/lib/protection/labels";
import { summarize, type CaseLine } from "@/lib/protection/summary";
import styles from "./workspace.module.css";

type SchoolRow = { case_reference: string; status: string; risk_level: string; needs_immediate_help: boolean; updated_at: string };
type GovRow = { case_reference: string; status: string; risk_level: string; needs_immediate_help: boolean; referred_at: string };

// Server component: reads only what the signed-in officer may already see through the case functions.
export async function InstitutionSummary({ role }: { role: "sekolah" | "pemerintah" }) {
  const supabase = await authedClient(false);
  let lines: CaseLine[] | null;
  let unassigned: number | null = null;

  if (role === "sekolah") {
    const rows = guard(await call<SchoolRow[]>(supabase, "school_cases"));
    lines = rows && rows.map((r) => ({ reference: r.case_reference, status: r.status, risk: r.risk_level, urgent: r.needs_immediate_help, date: r.updated_at }));
  } else {
    const rows = guard(await call<GovRow[]>(supabase, "gov_referrals"));
    lines = rows && rows.map((r) => ({ reference: r.case_reference, status: r.status, risk: r.risk_level, urgent: r.needs_immediate_help, date: r.referred_at }));
    // Refused for non-supervisors: expected, and simply hides the tile.
    const triage = await call<unknown[]>(supabase, "gov_unassigned_referrals");
    unassigned = triage.ok ? triage.data.length : null;
  }
  if (lines === null) return <section className={styles.panel}><Empty>Ringkasan tidak dapat dimuat. Coba lagi nanti.</Empty></section>;

  const s = summarize(lines);
  const href = `/${role}/kasus`;
  const tiles = [
    { name: role === "sekolah" ? "Kasus aktif" : "Rujukan aktif", value: s.active },
    { name: "Butuh bantuan segera", value: s.urgent, tone: s.urgent > 0 },
    { name: "Risiko tinggi atau kritis", value: s.highRisk, tone: s.highRisk > 0 },
    { name: "Perlu tindakan atau informasi", value: s.needsAction },
    ...(role === "sekolah" ? [{ name: "Sudah dirujuk", value: s.referred }] : []),
    ...(unassigned !== null ? [{ name: "Belum ditugaskan", value: unassigned, tone: unassigned > 0 }] : []),
  ];

  return (
    <section className={styles.panel} aria-labelledby="ringkasan-judul">
      <div className={styles.panelHead}>
        <h2 id="ringkasan-judul">Ringkasan</h2>
        <Link href={href} className={styles.panelLink}>Buka semua kasus</Link>
      </div>
      <ul className={styles.tiles}>
        {tiles.map((tile) => (
          <li key={tile.name} className={tile.tone ? styles.tileHot : styles.tile}>
            <strong>{tile.value}</strong><span>{tile.name}</span>
          </li>
        ))}
      </ul>
      <h3 className={styles.panelSub}>Perlu perhatian lebih dulu</h3>
      <p className={styles.panelNote}>Urutan hanya membantu membaca: bantuan segera, lalu risiko yang ditetapkan petugas, lalu kasus terlama. Penilaian tetap oleh manusia.</p>
      {s.attention.length === 0 ? <Empty>Tidak ada kasus aktif.</Empty> : (
        <ul className={styles.attention}>
          {s.attention.map((line) => (
            <li key={line.reference}>
              <strong>{caseCode(line.reference)}</strong>
              <span className={styles.attentionBadges}>
                {line.urgent && <Badge tone="danger">Segera</Badge>}
                <Badge>{label(caseStatuses, line.status)}</Badge>
                <Badge tone={line.risk === "high" || line.risk === "critical" ? "warn" : undefined}>Risiko: {label(riskLevels, line.risk)}</Badge>
              </span>
              <small>{formatDate(line.date)}</small>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
