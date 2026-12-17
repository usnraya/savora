import Link from "next/link";
import { HeartHandshake } from "lucide-react";
import { MascotCard } from "./art";
import styles from "./landing.module.css";

export function HelpSection() {
  return (
    <section id="bantuan" className={`${styles.wrap} ${styles.section}`} aria-labelledby="judul-bantuan">
      <div className={styles.help}>
        <div className={styles.helpArt} aria-hidden="true"><MascotCard pose="support" label="Asha memberi dukungan" /></div>
        <div>
          <p className={styles.label}>KAMU TIDAK SENDIRIAN</p>
          <h2 id="judul-bantuan" className={styles.h2}>Kalau hari ini terasa berat, cari seseorang yang kamu percaya.</h2>
          <p className={styles.lede}>Orang tua, wali, guru, atau orang dewasa yang membuatmu merasa aman bisa mendengarkanmu. Jika ada bahaya sekarang, segera hubungi layanan darurat setempat. SAVORA bukan layanan darurat.</p>
          <Link href="/bantuan" className={styles.btnPrimaryLg}><HeartHandshake size={18} aria-hidden="true" /> Lihat panduan bantuan</Link>
        </div>
      </div>
    </section>
  );
}
