import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { HeroScene } from "./art";
import { Star } from "./brand";
import styles from "./landing.module.css";

export function HeroSection() {
  return (
    <section id="beranda" className={styles.wrap} aria-labelledby="judul-utama">
      <div className={styles.hero}>
        <div className={styles.heroCopy}>
          <p className={styles.heroEyebrow}><Star size={16} /> SAFE TO LEARN. BRAVE TO SPEAK. READY TO RISE.</p>
          <h1 id="judul-utama" className={styles.h1}>
            <span className={styles.h1Navy}>Aman untuk belajar.</span>
            <span className={styles.h1Blue}>Berani bersuara.</span>
            <span className={styles.h1Navy}>Siap meraih masa depan.</span>
          </h1>
          <p className={styles.lead}>Membangun generasi Indonesia yang cerdas, berdaya, dan terlindungi. SAVORA menyatukan belajar, komunitas yang dimoderasi, kesejahteraan digital, dan jalur perlindungan anak dalam satu akun, dari SD sampai SMA.</p>
          <div className={styles.heroActions}>
            <Link href="/persiapan" className={styles.btnPrimaryLg}>Kenali ruangmu <ArrowRight size={18} aria-hidden="true" /></Link>
            <Link href="/beranda#eksplorasi" className={styles.btnGhostLg}>Lihat perjalanan</Link>
          </div>
          <p className={styles.trust}><ShieldCheck size={18} aria-hidden="true" /> Prototipe dengan data fiktif. Bersama Asha, sahabat perjalananmu.</p>
        </div>

        <div className={styles.heroArt}>
          <div className={styles.heroScene}><HeroScene /></div>
          <aside className={`${styles.float} ${styles.floatSpace}`} aria-label="Contoh tampilan Safe Space, fiktif">
            <div className={styles.floatHead}>
              <span className={styles.avatar} aria-hidden="true">B</span>
              <div><strong>Bintang Biru</strong><small>Safe Space · contoh fiktif</small></div>
            </div>
            <p>Hari ini aku berani bilang &ldquo;tidak&rdquo; saat diajak mengejek teman.</p>
            <span className={styles.chipMint}>Ditinjau moderator</span>
          </aside>
          <aside className={`${styles.float} ${styles.floatQuest}`} aria-label="Contoh tampilan Learning Quest, fiktif">
            <strong>Misi hari ini</strong>
            <small>Contoh tampilan</small>
            <div className={styles.bar} aria-hidden="true"><span style={{ width: "60%" }} /></div>
            <small>3 dari 5 soal</small>
          </aside>
        </div>
      </div>
    </section>
  );
}
