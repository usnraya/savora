import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { caseStatuses, formatDate, label, riskLevels, caseCode } from '@/lib/protection/labels';
import { summarize } from '@/lib/protection/summary';
import { schoolCases } from './school-data';
import styles from './school.module.css';

export async function SchoolDashboard() {
  const cases = await schoolCases();
  const summary = cases && summarize(cases.map((item) => ({ reference: item.case_reference, status: item.status, risk: item.risk_level, urgent: item.needs_immediate_help, date: item.updated_at })));
  const attention = summary?.attention ?? [];
  const metrics = summary ? [
    ['Kasus aktif ditugaskan', summary.active],
    ['Butuh bantuan segera', summary.urgent],
    ['Perlu tindakan atau informasi', summary.needsAction],
    ['Risiko tinggi atau kritis', summary.highRisk],
  ] as const : [];
  return (
    <>
      <p className={styles.eyebrow}>BERANDA</p>
      <h1 className={styles.title}>Selamat datang di SAVORA School.</h1>
      <p className={styles.intro}>Pantau kasus yang ditugaskan kepadamu dan tindak lanjutnya. Identitas pelapor tidak ditampilkan.</p>
      <p className={styles.notice}><strong>Simulasi / demo.</strong> Gunakan data fiktif. Tidak ada sekolah, petugas, atau lembaga nyata yang menerima laporan. Angka di bawah hanya untuk kasus yang ditugaskan kepadamu, bukan seluruh sekolah.</p>
      {summary ? <ul className={styles.cards}>{metrics.map(([name, value]) => <li className={styles.metric} key={name}><strong>{value}</strong><span>{name}</span></li>)}</ul> : <p className={styles.empty} role="alert">Ringkasan kasus tidak dapat dimuat. Coba lagi nanti.</p>}
      <div className={styles.grid}>
        <section className={`${styles.panel} ${styles.span12}`} aria-labelledby="perhatian">
          <div className={styles.panelHead}><h2 id="perhatian">Perlu perhatian</h2><Link className={styles.panelLink} href="/sekolah/kasus">Lihat laporan <ArrowRight size={16} aria-hidden="true" /></Link></div>
          <p>Urutan membantu membaca: kebutuhan segera, lalu risiko yang ditetapkan petugas, kemudian pembaruan terlama. Urutan ini bukan penilaian risiko otomatis.</p>
          {!summary ? <p className={styles.empty}>Data kasus belum dapat dimuat.</p> : attention.length === 0 ? <p className={styles.empty}>Tidak ada kasus aktif yang ditugaskan.</p> : (
            <ul className={styles.list}>{attention.map((line) => {
              const item = cases?.find((entry) => entry.case_reference === line.reference);
              return <li key={line.reference}><strong>{caseCode(line.reference)}</strong> {line.urgent && <span className={`${styles.badge} ${styles.badgeWarn}`}>Butuh bantuan segera</span>}<small>{label(caseStatuses, line.status)} · risiko {label(riskLevels, line.risk)} · diperbarui {formatDate(line.date)}</small>{item && <Link className={styles.panelLink} href={`/sekolah/kasus/${item.case_id}`}>Buka kasus</Link>}</li>;
            })}</ul>
          )}
        </section>
      </div>
      <p className={styles.safetyLine}>Hanya kasus jalur sekolah yang ditugaskan kepadamu yang tampil; laporan yang melibatkan staf sekolah lewat jalur independen. Prototipe ini bukan layanan darurat.</p>
    </>
  );
}
