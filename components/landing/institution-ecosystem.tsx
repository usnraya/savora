import Link from "next/link";
import { ArrowRight, Landmark, School } from "lucide-react";
import styles from "./landing.module.css";

function SchoolPreview() {
  const rows = [["DEMO-0001", "Sedang dinilai", "Sedang"], ["DEMO-0002", "Sedang ditangani", "Rendah"], ["DEMO-0003", "Tindak lanjut", "Tinggi"]];
  return (
    <div className={styles.dash} role="group" aria-label="Contoh dasbor sekolah, data fiktif">
      <p className={styles.demoNote}>Dasbor sekolah · data fiktif</p>
      <ul className={styles.miniStats}><li><strong>3</strong><small>Ditugaskan</small></li><li><strong>1</strong><small>Perlu tindakan</small></li><li><strong>1</strong><small>Bantuan segera</small></li></ul>
      <div className={styles.tableScroll}>
        <table className={styles.table}>
          <thead><tr><th scope="col">Kasus</th><th scope="col">Status</th><th scope="col">Risiko</th></tr></thead>
          <tbody>{rows.map(([id, status, risk]) => <tr key={id}><td>{id}</td><td>{status}</td><td>{risk}</td></tr>)}</tbody>
        </table>
      </div>
    </div>
  );
}

function GovernmentPreview() {
  const bars = [["SMP Contoh A", 100], ["SMP Contoh B", 64], ["SMP Contoh C", 36]] as const;
  return (
    <div className={styles.dash} role="group" aria-label="Contoh urutan sekolah untuk sosialisasi, data fiktif">
      <p className={styles.demoNote}>Urutan sosialisasi · data fiktif</p>
      {bars.map(([name, value]) => (
        <div key={name} className={styles.aggRow}><span>{name}</span><div className={styles.bar} aria-hidden="true"><span style={{ width: `${value}%` }} /></div></div>
      ))}
      <p className={styles.aggRow}><span>Isi laporan</span><em>Tidak ditampilkan, hanya jumlah</em></p>
    </div>
  );
}

export function InstitutionEcosystem() {
  return (
    <section id="institusi" className={`${styles.wrap} ${styles.section}`} aria-labelledby="judul-institusi">
      <div className={styles.headLeft}>
        <p className={styles.label}>CONNECTED PROTECTION</p>
        <h2 id="judul-institusi" className={styles.h2}>Perlindungan yang saling terhubung.</h2>
      </div>
      <div className={styles.twoCols}>
        <article className={`${styles.inst} ${styles.instSchool}`}>
          <span className={styles.instIcon}><School size={26} aria-hidden="true" /></span>
          <h3>SAVORA School</h3>
          <p className={styles.muted}>Untuk personel sekolah yang berwenang.</p>
          <ul className={styles.plain}>
            <li>Verifikasi pelajar <small>(rencana)</small></li>
            <li>Program edukasi <small>(rencana)</small></li>
            <li>Laporan yang ditugaskan</li>
            <li>Tindak lanjut kasus</li>
          </ul>
          <SchoolPreview />
          <Link href="/jelajah/school" className={styles.cardLink}>Lihat SAVORA School <ArrowRight size={16} aria-hidden="true" /></Link>
        </article>
        <article className={`${styles.inst} ${styles.instGov}`}>
          <span className={styles.instIcon}><Landmark size={26} aria-hidden="true" /></span>
          <h3>SAVORA Protect</h3>
          <p className={styles.muted}>Untuk pemerintah daerah yang merencanakan sosialisasi.</p>
          <ul className={styles.plain}>
            <li>Pilih jenjang SD, SMP, atau SMA</li>
            <li>Urutan sekolah dari laporan terbanyak</li>
            <li>Saran sekolah yang perlu sosialisasi segera</li>
            <li>Hanya jumlah, tanpa identitas</li>
          </ul>
          <GovernmentPreview />
          <Link href="/jelajah/protect" className={styles.cardLink}>Lihat SAVORA Protect <ArrowRight size={16} aria-hidden="true" /></Link>
        </article>
      </div>
      <p className={styles.noteBox}>Laporan tidak pernah diteruskan ke pemerintah; pemerintah hanya melihat jumlahnya. Bila sekolah terlibat atau pengungkapan tidak aman, laporan dapat diarahkan lewat jalur independen. Tidak ada kemitraan atau logo lembaga nyata; semua statistik di atas fiktif.</p>
    </section>
  );
}
