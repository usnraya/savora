import Link from 'next/link';
import { AlertTriangle, ArrowRight, ClipboardCheck, FileText, ShieldCheck } from 'lucide-react';
import { authedClient, call, guard } from '@/lib/protection/rpc';
import { summarize } from '@/lib/protection/summary';
import { caseStatuses, formatDate, label, riskLevels, caseCode } from '@/lib/protection/labels';
import type { GovReferral, GovTriage } from './protect-data';
import styles from './government.module.css';

export async function ProtectDashboard() {
  const supabase = await authedClient(false);
  const [mineResult, triageResult] = await Promise.all([
    call<GovReferral[]>(supabase, 'gov_referrals'),
    call<GovTriage[]>(supabase, 'gov_unassigned_referrals'),
  ]);
  const mine = guard(mineResult);
  const triage = triageResult.ok ? triageResult.data : null;
  const summary = mine ? summarize(mine.map((r) => ({ reference: r.case_reference, status: r.status, risk: r.risk_level, urgent: r.needs_immediate_help, date: r.referred_at }))) : null;
  const tiles = [
    { title: 'Rujukan ditugaskan kepadamu', value: summary?.total ?? null, Icon: FileText, note: 'Hanya cakupan aksesmu' },
    { title: 'Butuh bantuan segera', value: summary?.urgent ?? null, Icon: AlertTriangle, note: 'Dari rujukanmu' },
    { title: 'Risiko tinggi / kritis', value: summary?.highRisk ?? null, Icon: ShieldCheck, note: 'Penilaian petugas' },
    ...(triage ? [{ title: 'Belum ditugaskan (supervisor)', value: triage.length, Icon: ClipboardCheck, note: 'Triase metadata saja' }] : []),
  ];
  return (
    <>
      <p className={styles.eyebrow}>REGIONAL PROTECTION WORKSPACE</p>
      <h1 className={styles.title}>Dashboard SAVORA Protect</h1>
      <p className={styles.intro}>Ringkasan rujukan yang diizinkan untuk akun ini, bukan gambaran seluruh wilayah.</p>
      <p className={styles.notice}><strong>Simulasi / demo.</strong> Semua data fiktif. Tidak ada lembaga pemerintah nyata yang terhubung atau menerima rujukan. Kasus independen yang belum ditugaskan hanya menampilkan metadata ringkas kepada supervisor.</p>
      {!summary && <p className={styles.empty} role="alert">Rujukan belum dapat dimuat: {mineResult.ok ? 'coba lagi nanti' : mineResult.reason}.</p>}
      <ul className={styles.metrics}>{tiles.map(({ title, value, Icon, note }) => <li className={styles.metric} key={title}><span style={{ display: 'inline-flex', gap: 6, alignItems: 'center', fontSize: 11, fontWeight: 800 }}><Icon size={16} aria-hidden="true" />{title}</span><strong>{value ?? '—'}</strong><small>{note}</small></li>)}</ul>
      <div className={styles.grid}>
        <section className={`${styles.panel} ${styles.span7}`} aria-labelledby="prioritas">
          <div className={styles.panelHead}><h2 id="prioritas">Perlu perhatian</h2><Link className={styles.link} href="/pemerintah/kasus">Buka rujukan <ArrowRight size={15} aria-hidden="true" /></Link></div>
          <p className={styles.panelNote}>Hanya rujukan yang ditugaskan kepadamu. Urutan membantu membaca, bukan keputusan otomatis.</p>
          {!summary ? <p className={styles.empty}>Rujukan belum dapat dimuat.</p> : summary.attention.length === 0 ? <p className={styles.empty}>Belum ada rujukan yang ditugaskan.</p> : <ul className={styles.list}>{summary.attention.map((item) => {
            const referral = mine?.find((r) => r.case_reference === item.reference);
            return <li key={item.reference}><strong>{caseCode(item.reference)}</strong>{item.urgent && <> <span className={`${styles.badge} ${styles.danger}`}>Sinyal perlu bantuan segera</span></>}<small>{label(caseStatuses, item.status)} · klasifikasi {label(riskLevels, item.risk)} · {formatDate(item.date)}</small>{referral && <Link href={`/pemerintah/kasus?ref=${referral.referral_id}`} className={styles.link}>Buka rujukan</Link>}</li>;
          })}</ul>}
        </section>
        <section className={`${styles.panel} ${styles.span5}`} aria-labelledby="ruang-kerja">
          <div className={styles.panelHead}><h2 id="ruang-kerja">Ruang kerja</h2><ShieldCheck size={18} aria-hidden="true" /></div>
          <ul className={styles.list}>
            <li><Link href="/pemerintah/kasus" className={styles.rowLink}>Inbox dan rujukan ditugaskan <ArrowRight size={15} aria-hidden="true" /></Link></li>
            {triage && <li><Link href="/pemerintah/kasus?tab=unassigned" className={styles.rowLink}>Triase supervisor · {triage.length} belum ditugaskan <ArrowRight size={15} aria-hidden="true" /></Link></li>}
            <li><Link href="/pemerintah/monitoring" className={styles.rowLink}>Monitoring tindak lanjut rujukanmu <ArrowRight size={15} aria-hidden="true" /></Link></li>
            <li><Link href="/pemerintah/koordinasi" className={styles.rowLink}>Koordinasi lintas lembaga <ArrowRight size={15} aria-hidden="true" /></Link></li>
          </ul>
        </section>
        <section className={`${styles.panel} ${styles.span12}`} aria-labelledby="batas-analitik">
          <div className={styles.panelHead}><h2 id="batas-analitik">Analitik wilayah dan pemetaan</h2><ShieldCheck size={18} aria-hidden="true" /></div>
          <p className={styles.panelNote}>Dinonaktifkan sampai cakupan organisasi, risiko pengungkapan, dan potensi perbandingan statistik diuji. Tidak ada angka total wilayah pada dashboard ini.</p>
          <div className={styles.empty}>Belum tersedia untuk prototipe ini. Jumlah rujukan akunmu bukan statistik wilayah.</div>
        </section>
      </div>
    </>
  );
}
