import Link from "next/link";
import { ArrowRight, BadgeCheck, EyeOff, ShieldCheck } from "lucide-react";
import { SafeSpacePreview } from "./safe-space-preview";
import styles from "./landing.module.css";

const principles = [
  { Icon: BadgeCheck, title: "Untuk SMP dan SMA", text: "Usia 13 tahun ke atas, dengan jenjang yang dicek server." },
  { Icon: EyeOff, title: "Nama publik disamarkan", text: "Tidak ada pesan langsung. Tetap hindari detail yang bisa mengenalimu." },
  { Icon: ShieldCheck, title: "Ditinjau manusia", text: "Cerita dan tanggapan diperiksa moderator sebelum terbit." },
];

export function SafeSpaceSection() {
  return (
    <section id="safe-space" className={`${styles.wrap} ${styles.section}`} aria-labelledby="judul-safe-space">
      <div className={styles.navy}>
        <div className={styles.navyCopy}>
          <p className={styles.labelLight}>RUANG UNTUK DIDENGARKAN</p>
          <h2 id="judul-safe-space" className={styles.h2Light}>Kamu boleh bercerita.<span>Kamu tetap berhak merasa aman.</span></h2>
          <p className={styles.ledeLight}>Safe Space adalah ruang berbagi untuk pelajar SMP dan SMA. Cerita dibaca moderator sebelum terbit. Jika kamu belum siap bercerita di sini, orang dewasa tepercaya juga bisa mendengarkan.</p>
          <ul className={styles.principles}>
            {principles.map(({ Icon, title, text }) => (
              <li key={title}><span><Icon size={20} aria-hidden="true" /></span><div><strong>{title}</strong><small>{text}</small></div></li>
            ))}
          </ul>
          <Link href="/jelajah/connect" className={styles.btnLight}>Kenali ruang ini <ArrowRight size={18} aria-hidden="true" /></Link>
          <p className={styles.fine}>Bukan jaminan anonimitas mutlak. Isi cerita dapat membuat seseorang dikenali, dan pihak berwenang tertentu dapat mengakses data sesuai prosedur. Tersedia untuk siswa SMP dan SMA.</p>
        </div>
        <div className={styles.navyArt}><SafeSpacePreview /></div>
      </div>
    </section>
  );
}
