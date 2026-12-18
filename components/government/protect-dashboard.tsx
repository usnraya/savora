import Link from 'next/link';
import { AlertTriangle, ArrowRight, Inbox, School, ShieldCheck, UserCheck } from 'lucide-react';
import { levels } from './protect-outreach';
import { authedClient, call } from '@/lib/protection/rpc';
import { caseStatuses, formatDate, label, reportCategories, riskLevels, caseCode } from '@/lib/protection/labels';
import { byPriority, govData, needsAttention } from './protect-data';
import styles from './government.module.css';

// Today's work only: referrals from schools assigned to this officer, and (for supervisors) the
// referrals still waiting for an officer. Counts are this account's scope, never a regional statistic.
export async function ProtectDashboard() {
  const [{ mine, mineError, triage }, verifier] = await Promise.all([
    govData(),
    // Only accounts on the platform verifier list see the school verification entry; the page re-checks.
    authedClient(false).then((client) => call<boolean>(client, 'am_i_verifier')).then((r) => r.ok && r.data === true, () => false),
  ]);
  const open = (mine ?? []).filter((r) => r.status !== 'closed');
  const attention = byPriority((mine ?? []).filter(needsAttention)).slice(0, 6);
  const tiles = [
    { title: 'Rujukan aktif', value: mine ? open.length : null, Icon: Inbox, note: 'Ditugaskan kepadamu' },
    { title: 'Baru dari sekolah', value: mine ? open.filter((r) => r.status === 'referred').length : null, Icon: ShieldCheck, note: 'Belum mulai ditangani' },
    { title: 'Butuh bantuan segera', value: mine ? open.filter((r) => r.needs_immediate_help).length : null, Icon: AlertTriangle, note: 'Ditandai pelapor' },
    ...(triage ? [{ title: 'Menunggu penugasan', value: triage.length, Icon: UserCheck, note: 'Triase supervisor' }] : []),
  ];
  return (
    <>
      <p className={styles.eyebrow}>BERANDA</p>
      <h1 className={styles.title}>Dashboard SAVORA Protect</h1>
      <p className={styles.intro}>Rujukan dari sekolah yang ditugaskan kepadamu. Sekolah tetap melihat status kasus yang sama, sehingga setiap pembaruanmu langsung terlihat oleh petugas sekolah yang merujuk.</p>
      <p className={styles.notice}><strong>Simulasi / demo.</strong> Semua data fiktif. Tidak ada lembaga pemerintah nyata yang terhubung atau menerima rujukan.</p>
      {!mine && <p className={styles.empty} role="alert">Rujukan belum dapat dimuat ({mineError ?? 'coba lagi nanti'}).</p>}
      <ul className={styles.metrics}>{tiles.map(({ title, value, Icon, note }) => (
        <li className={styles.metric} key={title}>
          <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center', fontSize: 11, fontWeight: 800 }}><Icon size={16} aria-hidden="true" />{title}</span>
          <strong>{value ?? '—'}</strong><small>{note}</small>
        </li>
      ))}</ul>
      <section className={styles.panel} style={{ marginTop: 18 }} aria-labelledby="sosialisasi">
        <div className={styles.panelHead}><h2 id="sosialisasi">Sosialisasi tepat sasaran</h2><Link className={styles.link} href="/pemerintah/sosialisasi">Buka urutan sekolah <ArrowRight size={15} aria-hidden="true" /></Link></div>
        <p className={styles.panelNote}>Pilih jenjang untuk melihat sekolah dengan laporan siswa terbanyak, lalu dahulukan sosialisasi di sana.</p>
        <nav aria-label="Jenjang sosialisasi" className={styles.levelPick} style={{ marginTop: 12 }}>
          {levels.map(({ id, title, text, Icon }) => (
            <Link key={id} href={`/pemerintah/sosialisasi?jenjang=${id}`} className={styles.levelCard}>
              <span className={styles.levelIcon} aria-hidden="true"><Icon size={22} /></span>
              <span><strong>{title}</strong><small>{text}</small></span>
            </Link>
          ))}
        </nav>
      </section>
      <div className={styles.grid}>
        <section className={`${styles.panel} ${styles.span12}`} aria-labelledby="prioritas">
          <div className={styles.panelHead}><h2 id="prioritas">Perlu perhatian</h2><Link className={styles.link} href="/pemerintah/kasus">Semua rujukan <ArrowRight size={15} aria-hidden="true" /></Link></div>
          <p className={styles.panelNote}>Rujukan baru dan yang butuh bantuan segera, paling mendesak di atas. Urutan membantu membaca, bukan keputusan otomatis.</p>
          {!mine ? <p className={styles.empty}>Rujukan belum dapat dimuat.</p> : attention.length === 0 ? <p className={styles.empty}>Tidak ada rujukan yang menunggu tindakanmu.</p> : (
            <ul className={styles.list}>{attention.map((r) => (
              <li key={r.referral_id}>
                <strong>{caseCode(r.case_reference)}</strong>
                <span className={styles.badgeRow}>
                  {r.status === 'referred' && <span className={styles.badge}>Baru dari sekolah</span>}
                  {r.needs_immediate_help && <span className={`${styles.badge} ${styles.danger}`}>Butuh bantuan segera</span>}
                </span>
                <small>{label(reportCategories, r.category)} · {label(caseStatuses, r.status)} · risiko {label(riskLevels, r.risk_level)} · dirujuk {formatDate(r.referred_at)}</small>
                <Link className={styles.link} href={`/pemerintah/kasus/${r.referral_id}`}>Buka rujukan <ArrowRight size={15} aria-hidden="true" /></Link>
              </li>
            ))}</ul>
          )}
        </section>
        {triage && triage.length > 0 && (
          <section className={`${styles.panel} ${styles.span12}`} aria-labelledby="menunggu">
            <div className={styles.panelHead}><h2 id="menunggu">Menunggu penugasan</h2><Link className={styles.link} href="/pemerintah/triase">Buka triase <ArrowRight size={15} aria-hidden="true" /></Link></div>
            <p className={styles.panelNote}>{triage.length} rujukan dari sekolah belum punya petugas. Tugaskan agar sekolah tahu kasusnya sedang ditangani.</p>
          </section>
        )}
        {verifier && (
          <section className={`${styles.panel} ${styles.span12}`} aria-labelledby="verifikasi">
            <div className={styles.panelHead}><h2 id="verifikasi"><School size={18} aria-hidden="true" style={{ display: 'inline', verticalAlign: -3 }} /> Verifikasi sekolah</h2><Link className={styles.link} href="/verifikasi-sekolah">Periksa pendaftaran <ArrowRight size={15} aria-hidden="true" /></Link></div>
            <p className={styles.panelNote}>Akunmu terdaftar sebagai verifikator. Sekolah yang baru mendaftar hanya bisa menyiapkan akun siswa setelah pendaftarannya kamu setujui.</p>
          </section>
        )}
      </div>
      <p className={styles.scopeLine}>Angka di atas hanya rujukan dalam cakupan akunmu, bukan statistik wilayah. Identitas pelapor tidak pernah ditampilkan.</p>
    </>
  );
}
