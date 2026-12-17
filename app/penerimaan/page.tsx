import { Badge, Empty, Frame, Notice } from "@/components/protection/frame";
import styles from "@/components/protection/protection.module.css";
import { addNote, assignCase, reviewIntake, setRisk } from "@/app/kasus-actions";
import { OfficerPicker, type OfficerOption } from "@/components/protection/officer-picker";
import { caseStatuses, formatDate, label, reportCategories, riskLevels, caseCode } from "@/lib/protection/labels";
import { authedClient, call, guard, problem } from "@/lib/protection/rpc";

export const dynamic = "force-dynamic";

type Row = {
  case_id: string; case_reference: string; category: string; needs_immediate_help: boolean; involves_school_staff: boolean;
  route: string; status: string; description: string; created_at: string;
};

export default async function Intake({ searchParams }: { searchParams: Promise<{ pesan?: string }> }) {
  const { pesan } = await searchParams;
  const supabase = await authedClient(false, "/portal");
  const result = await call<Row[]>(supabase, "intake_queue");
  const loaded = guard(result);
  const rows = loaded ?? [];
  // Only cases with a route set can be assigned; the database lists who is eligible for each.
  const pickers = new Map<string, OfficerOption[] | null>(await Promise.all(rows.filter((r) => r.status !== "submitted").map(async (r) => {
    const list = await call<OfficerOption[]>(supabase, "intake_eligible_officers", { p_case_id: r.case_id });
    return [r.case_id, list.ok ? list.data : null] as const;
  })));
  return (
    <Frame eyebrow="TIM PENERIMA" title="Penerimaan laporan" wide flash={pesan}
      intro="Tinjau laporan baru dan tentukan jalurnya. Laporan yang melibatkan staf sekolah tidak dapat diarahkan ke sekolah.">
      <Notice>Demonstrasi dengan data fiktif. Identitas pelapor tidak ditampilkan. Penugasan petugas dilakukan di sini setelah jalur ditetapkan.</Notice>
      {rows.length === 0 ? <div style={{ marginTop: 24 }}><Empty>{loaded === null ? problem(result.ok ? "gagal" : result.reason) : "Tidak ada laporan yang menunggu."}</Empty></div> : (
        <ul className={styles.stack} style={{ listStyle: "none", padding: 0 }}>
          {rows.map((r) => (
            <li key={r.case_id} className={styles.card}>
              <div className={styles.row}>
                <h2>{caseCode(r.case_reference)}</h2>
                <span className={styles.actions}>
                  {r.needs_immediate_help && <Badge tone="danger">Butuh bantuan segera</Badge>}
                  {r.involves_school_staff && <Badge tone="warn">Melibatkan staf sekolah</Badge>}
                  <Badge>{label(caseStatuses, r.status)}</Badge>
                </span>
              </div>
              <p className={styles.meta}>{label(reportCategories, r.category)} · {formatDate(r.created_at)} · jalur saat ini: {r.route === "school" ? "sekolah" : "independen"}</p>
              <p className={styles.body}>{r.description}</p>
              <details className={styles.details} open={r.status === "submitted"}>
                <summary>Tentukan jalur</summary>
                <form action={reviewIntake} className={styles.form}>
                  <input type="hidden" name="area" value="penerimaan" /><input type="hidden" name="id" value={r.case_id} />
                  <label htmlFor={`rt-${r.case_id}`}>Jalur penanganan</label>
                  <select id={`rt-${r.case_id}`} name="route" className={styles.select} defaultValue={r.involves_school_staff ? "independent" : r.route}>
                    {!r.involves_school_staff && <option value="school">Sekolah</option>}
                    <option value="independent">Independen</option>
                  </select>
                  <label htmlFor={`ra-${r.case_id}`}>Alasan (minimal 5 karakter, hanya internal)</label>
                  <textarea id={`ra-${r.case_id}`} name="reason" className={styles.textarea} required maxLength={1000} rows={2} />
                  <div className={styles.actions}><button type="submit" className={styles.btn}>Simpan jalur</button></div>
                </form>
              </details>
              {r.status !== "submitted" && (
                <details className={styles.details}>
                  <summary>Tugaskan petugas</summary>
                  <form action={assignCase} className={styles.form}>
                    <input type="hidden" name="area" value="penerimaan" /><input type="hidden" name="id" value={r.case_id} />
                    <OfficerPicker id={r.case_id} options={pickers.get(r.case_id) ?? null} current />
                    <p className={styles.hint}>Sistem hanya menampilkan petugas yang lolos pemeriksaan afiliasi dan konflik kepentingan.</p>
                    <div className={styles.actions}><button type="submit" className={styles.btn}>Tugaskan</button></div>
                  </form>
                </details>
              )}
              <details className={styles.details}>
                <summary>Penilaian risiko</summary>
                <form action={setRisk} className={styles.form}>
                  <input type="hidden" name="area" value="penerimaan" /><input type="hidden" name="id" value={r.case_id} />
                  <label htmlFor={`rk-${r.case_id}`}>Tingkat risiko</label>
                  <select id={`rk-${r.case_id}`} name="risk" className={styles.select} required defaultValue="">
                    <option value="" disabled>Pilih tingkat</option>
                    {["low", "medium", "high", "critical"].map((k) => <option key={k} value={k}>{label(riskLevels, k)}</option>)}
                  </select>
                  <label htmlFor={`rd-${r.case_id}`}>Dasar penilaian</label>
                  <textarea id={`rd-${r.case_id}`} name="reason" className={styles.textarea} required maxLength={1000} rows={2} />
                  <div className={styles.actions}><button type="submit" className={styles.btnQuiet}>Simpan penilaian</button></div>
                </form>
              </details>
              <details className={styles.details}>
                <summary>Catatan internal</summary>
                <form action={addNote} className={styles.form}>
                  <input type="hidden" name="area" value="penerimaan" /><input type="hidden" name="id" value={r.case_id} />
                  <label htmlFor={`nt-${r.case_id}`}>Catatan</label>
                  <textarea id={`nt-${r.case_id}`} name="note" className={styles.textarea} required maxLength={2000} rows={3} />
                  <div className={styles.actions}><button type="submit" className={styles.btnQuiet}>Simpan catatan</button></div>
                </form>
              </details>
            </li>
          ))}
        </ul>
      )}
    </Frame>
  );
}
