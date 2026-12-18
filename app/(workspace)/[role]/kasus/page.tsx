import { notFound } from "next/navigation";
import { CaseCard, type CaseView } from "@/components/protection/case-card";
import { SchoolCases } from "@/components/school/school-cases";
import { Empty, Notice } from "@/components/protection/frame";
import styles from "@/components/protection/protection.module.css";
import { assignOfficer } from "@/app/kasus-actions";
import { OfficerPicker, type OfficerOption } from "@/components/protection/officer-picker";
import { caseStatuses, formatDate, label, reportCategories, riskLevels, caseCode } from "@/lib/protection/labels";
import { flashFor } from "@/lib/protection/messages";
import { authedClient, call, guard, problem } from "@/lib/protection/rpc";

export const dynamic = "force-dynamic";

type SchoolRow = {
  case_id: string; case_reference: string; category: string; needs_immediate_help: boolean; contact_preference: string;
  status: string; risk_level: string; description: string; attached_story: string | null; created_at: string;
};
type GovRow = Omit<SchoolRow, "attached_story"> & { referral_id: string; reason: string; referred_at: string };
type Triage = { referral_id: string; case_reference: string; category: string; needs_immediate_help: boolean; status: string; risk_level: string; referred_at: string };
type Stat = { dimension: string; bucket: string; total: number | null };

export default async function Cases({ params, searchParams }: {
  params: Promise<{ role: string }>; searchParams: Promise<{ pesan?: string; tab?: string }>;
}) {
  const { role } = await params;
  const { pesan } = await searchParams;
  if (role !== "sekolah" && role !== "pemerintah") notFound();
  const supabase = await authedClient(false, "/portal");
  const flash = flashFor(pesan);
  const flashEl = flash && <p role={flash.tone === "error" ? "alert" : "status"} className={`${styles.flash} ${flash.tone === "ok" ? styles.flashOk : styles.flashError}`}>{flash.text}</p>;

  // School staff land here after every case action; the result message must be shown to them too.
  if (role === "sekolah") return <SchoolCases searchParams={searchParams} flash={flashEl} />;

  const result = await call<GovRow[]>(supabase, "gov_referrals");
  const rows = guard(result);
  const triageResult = await call<Triage[]>(supabase, "gov_unassigned_referrals");
  // A non-supervisor is refused here; that is expected and simply hides the supervisor section.
  const triage = triageResult.ok ? triageResult.data : null;
  const statsResult = await call<Stat[]>(supabase, "gov_aggregate_stats");
  const stats = statsResult.ok ? statsResult.data : [];
  const pickers = new Map<string, OfficerOption[] | null>(await Promise.all((triage ?? []).map(async (t) => {
    const list = await call<OfficerOption[]>(supabase, "gov_eligible_officers", { p_referral_id: t.referral_id });
    return [t.referral_id, list.ok ? list.data : null] as const;
  })));
  const views: CaseView[] = (rows ?? []).map((r) => ({
    caseId: r.case_id, updateId: r.referral_id, reference: r.case_reference, category: r.category, urgent: r.needs_immediate_help,
    contact: r.contact_preference, status: r.status, risk: r.risk_level, description: r.description, referral: r.reason, date: r.referred_at,
  }));

  return (
    <>
      <p className={styles.eyebrow}>PUSAT PERLINDUNGAN ANAK PEMERINTAH (SIMULASI)</p>
      <h1>Rujukan yang ditugaskan</h1>
      <p className={styles.intro}>Hanya rujukan yang ditugaskan kepadamu. Sekolah asal dan identitas pelapor tidak ditampilkan.</p>
      {flashEl}
      <Notice>Simulasi dengan data fiktif; tidak ada lembaga pemerintah nyata yang terlibat.</Notice>
      {rows === null ? <div style={{ marginTop: 24 }}><Empty>{problem(result.ok ? "gagal" : result.reason)}</Empty></div>
        : views.length === 0 ? <div style={{ marginTop: 24 }}><Empty>Belum ada rujukan yang ditugaskan kepadamu.</Empty></div>
        : <ul className={styles.stack} style={{ listStyle: "none", padding: 0 }}>
          {views.map((v) => <CaseCard key={v.updateId} area="pemerintah" view={v} canRequestInfo />)}
        </ul>}

      {triage && (
        <section className={styles.section} aria-labelledby="triase">
          <h2 id="triase">Rujukan belum ditugaskan (supervisor)</h2>
          {triage.length === 0 ? <div style={{ marginTop: 16 }}><Empty>Tidak ada rujukan yang menunggu penugasan.</Empty></div> : (
            <ul className={styles.stack} style={{ listStyle: "none", padding: 0 }}>
              {triage.map((t) => (
                <li key={t.referral_id} className={styles.card}>
                  <div className={styles.row}><h3>{caseCode(t.case_reference)}</h3><span className={styles.meta}>{label(reportCategories, t.category)} · risiko {label(riskLevels, t.risk_level)} · {label(caseStatuses, t.status)} · {formatDate(t.referred_at)}{t.needs_immediate_help ? " · butuh bantuan segera" : ""}</span></div>
                  <form action={assignOfficer} className={styles.form}>
                    <input type="hidden" name="area" value="pemerintah" /><input type="hidden" name="id" value={t.referral_id} />
                    <OfficerPicker id={t.referral_id} options={pickers.get(t.referral_id) ?? null} />
                    <p className={styles.hint}>Sistem menolak petugas yang berkonflik dengan kasus.</p>
                    <div className={styles.actions}><button type="submit" className={styles.btn}>Tugaskan</button></div>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <section className={styles.section} aria-labelledby="statistik">
        <h2 id="statistik">Statistik agregat</h2>
        <p className={styles.hint}>Kelompok kurang dari 5 kasus disembunyikan.</p>
        {stats.length === 0 ? <div style={{ marginTop: 16 }}><Empty>Belum ada data.</Empty></div> : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <caption className={styles.hint} style={{ padding: 10, textAlign: "left" }}>Jumlah kasus per status dan kategori</caption>
              <thead><tr><th scope="col">Dimensi</th><th scope="col">Kelompok</th><th scope="col">Jumlah</th></tr></thead>
              <tbody>
                {stats.map((s) => (
                  <tr key={`${s.dimension}-${s.bucket}`}>
                    <td>{s.dimension === "status" ? "Status" : "Kategori"}</td>
                    <td>{s.dimension === "status" ? label(caseStatuses, s.bucket) : label(reportCategories, s.bucket)}</td>
                    <td>{s.total ?? "Kurang dari 5"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
