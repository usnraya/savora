import Link from 'next/link';
import { ArrowRight, School } from 'lucide-react';
import { levels, loadRanking } from './protect-outreach';
import { authedClient, call } from '@/lib/protection/rpc';
import styles from './government.module.css';

// Overview for the government: per level, how many reports came in and which schools need outreach
// first. Aggregate counts only; reports and referrals never reach this space.
export async function ProtectDashboard() {
  const [rankings, verifier] = await Promise.all([
    Promise.all(levels.map((l) => loadRanking(l.id))),
    // Only accounts on the platform verifier list see the school verification entry; the page re-checks.
    authedClient(false).then((client) => call<boolean>(client, 'am_i_verifier')).then((r) => r.ok && r.data === true, () => false),
  ]);
  return (
    <div className={styles.page}>
      <p className={styles.eyebrow}>BERANDA</p>
      <h1 className={styles.pageTitle}>Sekolah yang perlu sosialisasi lebih dulu</h1>
      <p className={styles.pageIntro}>Tiga sekolah dengan laporan siswa terbanyak di setiap jenjang. Hanya jumlah, tanpa isi laporan atau identitas.</p>
      <ul className={styles.levelOverview}>
        {levels.map(({ id, title, Icon }, i) => {
          const rows = rankings[i];
          const top = rows?.filter((r) => r.total > 0) ?? [];
          const sum = top.reduce((n, r) => n + r.total, 0);
          return (
            <li key={id} className={`${styles.levelBox} ${styles[`tone_${id}`]}`}>
              <div className={styles.levelHead}>
                <span className={styles.levelIcon} aria-hidden="true"><Icon size={24} /></span>
                <h2>{title}</h2>
                {rows && <p className={styles.levelStat}><strong>{sum}</strong> laporan</p>}
              </div>
              {rows === null ? <p className={styles.empty}>Data belum dapat dimuat.</p> : top.length === 0 ? <p className={styles.levelNone}>Belum ada laporan.</p> : (
                <ol className={styles.topList} aria-label={`Prioritas sosialisasi ${title}`}>{top.slice(0, 3).map((r) => (
                  <li key={r.school_id}><span>{r.school_name}<small>{r.region_name ?? 'Wilayah belum diatur'}</small></span><strong>{r.total}</strong></li>
                ))}</ol>
              )}
              <Link className={styles.levelLink} href={`/pemerintah/sosialisasi?jenjang=${id}`}>Lihat semua sekolah {title} <ArrowRight size={17} aria-hidden="true" /></Link>
            </li>
          );
        })}
      </ul>
      {verifier && (
        <Link className={styles.verifyRow} href="/verifikasi-sekolah"><School size={20} aria-hidden="true" /><span><strong>Verifikasi sekolah</strong><small>Periksa pendaftaran sekolah baru.</small></span><ArrowRight size={18} aria-hidden="true" /></Link>
      )}
      <p className={styles.fairNote}>Jumlah laporan bukan bukti kesalahan sekolah. Pakai untuk merencanakan sosialisasi, bukan untuk menilai sekolah. Semua data fiktif.</p>
    </div>
  );
}
