import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { MascotCard } from "./art";
import { Star } from "./brand";
import styles from "./landing.module.css";

export function FinalCta() {
  return (
    <section className={`${styles.wrap} ${styles.section}`} aria-labelledby="judul-cta">
      <div className={styles.cta}>
        <div>
          <h2 id="judul-cta" className={styles.h2Light}>Kamu tidak perlu menjalani semuanya sendirian.</h2>
          <p className={styles.ledeLight}>Satu langkah kecil hari ini sudah cukup untuk memulai.</p>
          <div className={styles.heroActions}>
            <Link href="/persiapan" className={styles.btnLightLg}>Lihat ruang untukmu <ArrowRight size={18} aria-hidden="true" /></Link>
            <Link href="/bantuan" className={styles.btnOutlineLg}>Cari bantuan</Link>
          </div>
        </div>
        <div className={styles.ctaArt} aria-hidden="true">
          <MascotCard pose="celebrate" label="Asha merayakan" />
          <Star className={styles.ctaStarOne} size={28} />
          <Star className={styles.ctaStarTwo} size={18} color="#FFDCE8" />
        </div>
      </div>
    </section>
  );
}
