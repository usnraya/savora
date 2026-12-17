import { nextStatuses, caseStatuses } from '@/lib/protection/labels';
import type { GovReferral } from './protect-data';
import { requestProtectInfo, updateProtectCase } from './protect-actions';
import styles from './government.module.css';

export function GovUpdateForm({ referral }: { referral: GovReferral }) {
  const next = nextStatuses(referral.status).filter((status) => !['submitted', 'received', 'referred'].includes(status));
  return (
    <div className={styles.grid}>
      <section className={`${styles.panel} ${styles.span6}`} aria-labelledby="status-kasus">
        <h3 id="status-kasus">Perbarui penanganan</h3>
        {next.length === 0 ? <p className={styles.empty}>Tidak ada perubahan status yang tersedia dari status saat ini.</p> : (
          <form action={updateProtectCase} className={styles.form}>
            <input type="hidden" name="id" value={referral.referral_id} />
            <label htmlFor={`status-${referral.referral_id}`}>Status baru</label>
            <select id={`status-${referral.referral_id}`} name="status" className={styles.select} required defaultValue=""><option value="" disabled>Pilih status</option>{next.map((status) => <option key={status} value={status}>{caseStatuses[status]}</option>)}</select>
            <label htmlFor={`reason-${referral.referral_id}`}>Alasan internal (wajib saat menutup atau membuka kembali)</label>
            <textarea id={`reason-${referral.referral_id}`} name="reason" className={styles.textarea} maxLength={1000} rows={2} />
            <label htmlFor={`student-${referral.referral_id}`}>Pembaruan untuk pelapor (opsional)</label>
            <textarea id={`student-${referral.referral_id}`} name="student" className={styles.textarea} maxLength={500} rows={2} />
            <p className={styles.smallNote}>Pesan ini terlihat oleh pelapor. Jangan tulis catatan internal di sini.</p>
            <button type="submit" className={styles.button}>Simpan pembaruan</button>
          </form>
        )}
      </section>
      <section className={`${styles.panel} ${styles.span6}`} aria-labelledby="minta-info">
        <h3 id="minta-info">Minta informasi tambahan</h3>
        <p className={styles.smallNote}>Pesan netral akan muncul sebagai pembaruan untuk pelapor.</p>
        <form action={requestProtectInfo} className={styles.form}>
          <input type="hidden" name="id" value={referral.referral_id} />
          <label htmlFor={`request-${referral.referral_id}`}>Pesan untuk pelapor</label>
          <textarea id={`request-${referral.referral_id}`} name="message" className={styles.textarea} required maxLength={500} rows={3} />
          <button type="submit" className={styles.buttonQuiet}>Kirim permintaan</button>
        </form>
      </section>
    </div>
  );
}
