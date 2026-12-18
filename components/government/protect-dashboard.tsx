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
    <>
      <p className={styles.eyebrow}>BERANDA</p>
      <h1 className={styles.title}>Dashboard SAVORA Protect</h1>
      <p className={styles.intro}>Jumlah laporan siswa per sekolah untuk SD, SMP, dan SMA. Pakai untuk menentukan sekolah mana yang perlu sosialisasi lebih dulu. Isi laporan dan identitas pelapor tidak pernah ditampilkan di sini.</p>
      <p className={styles.notice}><strong>Simulasi / demo.</strong> Semua sekolah dan laporan fiktif. Tidak ada lembaga pemerintah nyata yang terhubung.</p>
      <ul className={styles.levelOverview}>
        {levels.map(({ id, title, text, Icon }, i) => {
          const rows = rankings[i];
          const top = rows?.filter((r) => r.total > 0) ?? [];
          const sum = top.reduce((n, r) => n + r.total, 0);
          return (
            <li key={id} className={styles.panel}>
              <div className={styles.levelHead}>
                <span className={styles.levelIcon} aria-hidden="true"><Icon size={22} /></span>
                <span><h2>{title}</h2><small>{text}</small></span>
              </div>
              {rows === null ? <p className={styles.empty}>Data belum dapat dimuat.</p> : (
                <>
                  <p className={styles.levelStat}><strong>{sum}</strong> laporan dari <strong>{top.length}</strong> sekolah</p>
                  <h3 className={styles.levelSub}>Prioritas sosialisasi</h3>
                  {top.length === 0 ? <p className={styles.panelNote}>Belum ada laporan.</p> : (
                    <ol className={styles.topList}>{top.slice(0, 3).map((r) => (
                      <li key={r.school_id}><span>{r.school_name}<small>{r.region_name ?? 'Wilayah belum diatur'}</small></span><strong>{r.total}</strong></li>
                    ))}</ol>
                  )}
                </>
              )}
              <Link className={styles.link} href={`/pemerintah/sosialisasi?jenjang=${id}`}>Lihat urutan {title} <ArrowRight size={15} aria-hidden="true" /></Link>
            </li>
          );
        })}
      </ul>
      {verifier && (
        <section className={styles.panel} style={{ marginTop: 18 }} aria-labelledby="verifikasi">
          <div className={styles.panelHead}><h2 id="verifikasi"><School size={18} aria-hidden="true" style={{ display: 'inline', verticalAlign: -3 }} /> Verifikasi sekolah</h2><Link className={styles.link} href="/verifikasi-sekolah">Periksa pendaftaran <ArrowRight size={15} aria-hidden="true" /></Link></div>
          <p className={styles.panelNote}>Akunmu terdaftar sebagai verifikator. Sekolah yang baru mendaftar hanya bisa menyiapkan akun siswa setelah pendaftarannya kamu setujui.</p>
        </section>
      )}
      <p className={styles.scopeLine}>Jumlah laporan bukan bukti kesalahan sekolah. Gunakan untuk merencanakan sosialisasi, bukan untuk menilai atau mengumumkan sekolah.</p>
    </>
  );
}
