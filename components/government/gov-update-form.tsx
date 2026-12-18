import { nextStatuses, caseStatuses, riskLevels } from '@/lib/protection/labels';
import type { GovReferral } from './protect-data';
import { addProtectNote, requestProtectInfo, setProtectRisk, updateProtectCase } from './protect-actions';
import styles from './government.module.css';

// Every action the database allows the assigned officer. The status the school sees is the same
// case status, so a change here is what the referring school sees next.
export function GovUpdateForm({ referral }: { referral: GovReferral }) {
  const next = nextStatuses(referral.status).filter((status) => !['submitted', 'received', 'referred'].includes(status));
  const ids = <><input type="hidden" name="id" value={referral.referral_id} /><input type="hidden" name="kasus" value={referral.case_id} /></>;
  const key = referral.referral_id;
  return (
    <div className={styles.grid} style={{ marginTop: 14 }}>
      <section className={`${styles.panel} ${styles.span6}`} aria-labelledby="status-kasus">
        <h2 id="status-kasus">Perbarui status</h2>
        <p className={styles.smallNote}>Status ini juga terlihat oleh sekolah yang merujuk.</p>
        {next.length === 0 ? <p className={styles.empty}>Tidak ada perubahan status yang tersedia dari status saat ini.</p> : (
          <form action={updateProtectCase} className={styles.form}>
            {ids}
            <label htmlFor={`status-${key}`}>Status baru</label>
            <select id={`status-${key}`} name="status" className={styles.select} required defaultValue=""><option value="" disabled>Pilih status</option>{next.map((status) => <option key={status} value={status}>{caseStatuses[status]}</option>)}</select>
            <label htmlFor={`reason-${key}`}>Alasan internal (wajib saat menutup atau membuka kembali)</label>
            <textarea id={`reason-${key}`} name="reason" className={styles.textarea} maxLength={1000} rows={2} />
            <label htmlFor={`student-${key}`}>Pembaruan untuk pelapor (opsional)</label>
            <textarea id={`student-${key}`} name="student" className={styles.textarea} maxLength={500} rows={2} aria-describedby={`student-hint-${key}`} />
            <p id={`student-hint-${key}`} className={styles.smallNote}>Pesan ini terlihat oleh pelapor. Jangan tulis catatan internal, nama petugas, atau tuduhan.</p>
            <button type="submit" className={styles.button}>Simpan status</button>
          </form>
        )}
      </section>
      <section className={`${styles.panel} ${styles.span6}`} aria-labelledby="minta-info">
        <h2 id="minta-info">Minta informasi dari pelapor</h2>
        <p className={styles.smallNote}>Pesan netral muncul sebagai pembaruan untuk pelapor. Status berubah menjadi menunggu informasi jika memungkinkan.</p>
        <form action={requestProtectInfo} className={styles.form}>
          {ids}
          <label htmlFor={`request-${key}`}>Pesan untuk pelapor</label>
          <textarea id={`request-${key}`} name="message" className={styles.textarea} required maxLength={500} rows={3} />
          <button type="submit" className={styles.buttonQuiet}>Kirim permintaan</button>
        </form>
      </section>
      <section className={`${styles.panel} ${styles.span6}`} aria-labelledby="risiko">
        <h2 id="risiko">Penilaian risiko</h2>
        <p className={styles.smallNote}>Ditetapkan petugas, bukan otomatis. Tercatat di riwayat kasus.</p>
        <form action={setProtectRisk} className={styles.form}>
          {ids}
          <label htmlFor={`risk-${key}`}>Tingkat risiko</label>
          <select id={`risk-${key}`} name="risk" className={styles.select} required defaultValue=""><option value="" disabled>Pilih tingkat</option>{(['low', 'medium', 'high', 'critical'] as const).map((r) => <option key={r} value={r}>{riskLevels[r]}</option>)}</select>
          <label htmlFor={`risk-reason-${key}`}>Dasar penilaian (minimal 5 karakter)</label>
          <textarea id={`risk-reason-${key}`} name="reason" className={styles.textarea} required minLength={5} maxLength={1000} rows={2} />
          <button type="submit" className={styles.buttonQuiet}>Simpan penilaian</button>
        </form>
      </section>
      <section className={`${styles.panel} ${styles.span6}`} aria-labelledby="catatan">
        <h2 id="catatan">Catatan internal</h2>
        <p className={styles.smallNote}>Tidak terlihat oleh pelapor. Terlihat oleh sekolah yang merujuk di Riwayat koordinasi.</p>
        <form action={addProtectNote} className={styles.form}>
          {ids}
          <label htmlFor={`note-${key}`}>Catatan</label>
          <textarea id={`note-${key}`} name="note" className={styles.textarea} required maxLength={2000} rows={3} />
          <button type="submit" className={styles.buttonQuiet}>Simpan catatan</button>
        </form>
      </section>
    </div>
  );
}
