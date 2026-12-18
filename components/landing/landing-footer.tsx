import Link from "next/link";
import { experiences } from "@/lib/landing/content";
import { Logo } from "./brand";
import styles from "./landing.module.css";

export function LandingFooter() {
  return (
    <footer className={styles.footer}>
      <div className={`${styles.wrap} ${styles.footerGrid}`}>
        <div>
          <Logo light />
          <p className={styles.footerLine}>Safe to Learn. Brave to Speak. Ready to Rise.</p>
          <p className={styles.footerMuted}>Empowering Students. Protecting Childhood. Shaping the Future.</p>
        </div>
        <nav aria-label="Pengalaman SAVORA">
          <h2>Pengalaman</h2>
          <ul>{experiences.map((item) => <li key={item.slug}><Link href={`/jelajah/${item.slug}`}>{item.name}</Link></li>)}</ul>
        </nav>
        <nav aria-label="Informasi">
          <h2>Informasi</h2>
          <ul>
            <li><Link href="/beranda#tentang">Tentang</Link></li>
            <li><Link href="/persiapan">Yang perlu disiapkan</Link></li>
            <li><Link href="/orang-tua">Untuk orang tua</Link></li>
            <li><Link href="/privasi">Privasi</Link></li>
            <li><Link href="/ketentuan">Ketentuan dan pedoman</Link></li>
            <li><Link href="/bantuan">Bantuan</Link></li>
          </ul>
        </nav>
      </div>
      <p className={`${styles.wrap} ${styles.footerFine}`}>Prototipe pengembangan dengan data fiktif. Bukan layanan darurat atau layanan penanganan kasus nyata, dan tidak berafiliasi dengan lembaga resmi mana pun.</p>
    </footer>
  );
}
