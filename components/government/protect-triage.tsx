import { caseCode, caseStatuses, formatDate, label, reportCategories, riskLevels } from '@/lib/protection/labels';
import { flashFor } from '@/lib/protection/messages';
import { authedClient, call } from '@/lib/protection/rpc';
import { OfficerPicker, type OfficerOption } from '@/components/protection/officer-picker';
import { assignProtectOfficer } from './protect-actions';
import { byPriority, govData } from './protect-data';
import styles from './government.module.css';

// Supervisors give each new referral from a school to an officer. Only minimal metadata is shown
// here; officers with a conflict of interest are never offered (the database filters them).
export async function ProtectTriage({ pesan }: { pesan?: string }) {
  const { triage } = await govData();
  const flash = flashFor(pesan);
  const header = (
    <>
      <p className={styles.eyebrow}>TRIASE</p><h1 className={styles.title}>Rujukan menunggu petugas</h1>
      <p className={styles.intro}>Rujukan baru dari sekolah yang belum ditugaskan. Setelah ditugaskan, rujukan muncul di menu Rujukan milik petugas itu.</p>
      {flash && <p role={flash.tone === 'error' ? 'alert' : 'status'} className={`${styles.flash} ${flash.tone === 'ok' ? styles.flashOk : styles.flashError}`}>{flash.text}</p>}
    </>
  );
  if (!triage) return <>{header}<p className={styles.empty} role="alert">Triase hanya tersedia bagi supervisor.</p></>;
  const supabase = await authedClient(false);
  const rows = byPriority(triage);
  const pickers = new Map<string, OfficerOption[] | null>(await Promise.all(rows.map(async (item) => {
    const result = await call<OfficerOption[]>(supabase, 'gov_eligible_officers', { p_referral_id: item.referral_id });
    return [item.referral_id, result.ok ? result.data : null] as const;
  })));
  return (
    <>
      {header}
      <section className={styles.panel} style={{ marginTop: 16 }} aria-labelledby="triase-title">
        <div className={styles.panelHead}><h2 id="triase-title">Belum ditugaskan</h2><span className={styles.badge}>Supervisor saja</span></div>
        <p className={styles.panelNote}>Daftar sengaja tidak memuat isi laporan, nama pelapor, sekolah, atau institusi. Petugas yang berkonflik tidak ditawarkan.</p>
        {rows.length === 0 ? <p className={styles.empty}>Tidak ada rujukan yang menunggu penugasan.</p> : (
          <ul className={styles.list}>{rows.map((item) => (
            <li key={item.referral_id} className={styles.triageItem}>
              <strong>{caseCode(item.case_reference)}</strong>
              <span className={styles.badgeRow}>{item.needs_immediate_help && <span className={`${styles.badge} ${styles.danger}`}>Butuh bantuan segera</span>}</span>
              <small>{label(reportCategories, item.category)} · risiko {label(riskLevels, item.risk_level)} · {label(caseStatuses, item.status)} · dirujuk {formatDate(item.referred_at)}</small>
              <form action={assignProtectOfficer} className={styles.form}>
                <input type="hidden" name="id" value={item.referral_id} />
                <OfficerPicker id={item.referral_id} options={pickers.get(item.referral_id) ?? null} />
                <button type="submit" className={styles.button} disabled={!pickers.get(item.referral_id)?.length}>Tugaskan petugas</button>
              </form>
            </li>
          ))}</ul>
        )}
      </section>
    </>
  );
}
