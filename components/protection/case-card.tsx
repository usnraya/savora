import { Badge } from "./frame";
import styles from "./protection.module.css";
import { addNote, setRisk, updateCase } from "@/app/kasus-actions";
import { caseStatuses, contactPreferences, formatDate, label, nextStatuses, reportCategories, riskLevels, caseCode } from "@/lib/protection/labels";

export type CaseView = {
  caseId: string;
  // Id used by the update function (the case id).
  updateId: string;
  reference: string;
  category: string;
  urgent: boolean;
  contact?: string;
  staff?: boolean;
  status: string;
  risk: string;
  description?: string;
  story?: string | null;
  date: string;
};

type Area = "sekolah" | "independen";

export function CaseCard({ area, view }: { area: Area; view: CaseView }) {
  const options = nextStatuses(view.status);
  const key = view.caseId;
  const hidden = <><input type="hidden" name="area" value={area} /></>;
  return (
    <li className={styles.card}>
      <div className={styles.row}>
        <h2>{caseCode(view.reference)}</h2>
        <span className={styles.actions}>
          {view.urgent && <Badge tone="danger">Butuh bantuan segera</Badge>}
          {view.staff && <Badge tone="warn">Melibatkan staf sekolah</Badge>}
          <Badge>{label(caseStatuses, view.status)}</Badge>
        </span>
      </div>
      <dl className={styles.dl}>
        <dt>Kategori</dt><dd>{label(reportCategories, view.category)}</dd>
        <dt>Risiko (penilaian petugas)</dt><dd>{label(riskLevels, view.risk)}</dd>
        {view.contact && <><dt>Preferensi kontak pelajar</dt><dd>{label(contactPreferences, view.contact)}</dd></>}
        <dt>Dikirim</dt><dd>{formatDate(view.date)}</dd>
      </dl>
      {view.description && <><h3 style={{ marginTop: 16 }}>Laporan</h3><p className={styles.body}>{view.description}</p></>}
      {view.story && <><h3 style={{ marginTop: 16 }}>Cerita yang disertakan pelajar atas persetujuannya</h3><p className={styles.body}>{view.story}</p></>}

      {options.length > 0 && (
        <details className={styles.details}>
          <summary>Ubah status</summary>
          <form action={updateCase} className={styles.form}>
            {hidden}<input type="hidden" name="id" value={view.updateId} />
            <label htmlFor={`st-${key}`}>Status baru</label>
            <select id={`st-${key}`} name="status" className={styles.select} required defaultValue="">
              <option value="" disabled>Pilih status</option>
              {options.map((s) => <option key={s} value={s}>{label(caseStatuses, s)}</option>)}
            </select>
            <label htmlFor={`rs-${key}`}>Alasan internal (wajib saat menutup atau membuka kembali)</label>
            <textarea id={`rs-${key}`} name="reason" className={styles.textarea} maxLength={1000} rows={2} />
            <label htmlFor={`su-${key}`}>Pesan untuk pelajar (opsional, terlihat pelajar)</label>
            <textarea id={`su-${key}`} name="student" className={styles.textarea} maxLength={500} rows={2} aria-describedby={`sh-${key}`} />
            <p id={`sh-${key}`} className={styles.hint}>Jangan menulis catatan internal, nama petugas, atau tuduhan di sini.</p>
            <div className={styles.actions}><button type="submit" className={styles.btn}>Simpan status</button></div>
          </form>
        </details>
      )}

      <details className={styles.details}>
        <summary>Penilaian risiko</summary>
        <form action={setRisk} className={styles.form}>
          {hidden}<input type="hidden" name="id" value={view.caseId} />
          <label htmlFor={`rk-${key}`}>Tingkat risiko</label>
          <select id={`rk-${key}`} name="risk" className={styles.select} required defaultValue="">
            <option value="" disabled>Pilih tingkat</option>
            {["low", "medium", "high", "critical"].map((r) => <option key={r} value={r}>{label(riskLevels, r)}</option>)}
          </select>
          <label htmlFor={`rr-${key}`}>Dasar penilaian (minimal 5 karakter)</label>
          <textarea id={`rr-${key}`} name="reason" className={styles.textarea} required maxLength={1000} rows={2} />
          <p className={styles.hint}>Risiko hanya ditetapkan oleh petugas, tidak dihitung otomatis.</p>
          <div className={styles.actions}><button type="submit" className={styles.btnQuiet}>Simpan penilaian</button></div>
        </form>
      </details>

      <details className={styles.details}>
        <summary>Catatan internal</summary>
        <form action={addNote} className={styles.form}>
          {hidden}<input type="hidden" name="id" value={view.caseId} />
          <label htmlFor={`nt-${key}`}>Catatan (tidak terlihat pelajar)</label>
          <textarea id={`nt-${key}`} name="note" className={styles.textarea} required maxLength={2000} rows={3} aria-describedby={`nh-${key}`} />
          <p id={`nh-${key}`} className={styles.hint}>Terlihat oleh petugas lain yang menangani kasus ini, tidak oleh pelapor.</p>
          <div className={styles.actions}><button type="submit" className={styles.btnQuiet}>Simpan catatan</button></div>
        </form>
      </details>


    </li>
  );
}
