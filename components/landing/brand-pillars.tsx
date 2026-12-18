import { Megaphone, ShieldCheck, Sprout } from "lucide-react";
import styles from "./landing.module.css";

const pillars = [
  { Icon: ShieldCheck, word: "Safe.", text: "Aman untuk bertumbuh, di sekolah dan di ruang digital.", color: "#DDF5E8" },
  { Icon: Megaphone, word: "Voice.", text: "Berani bersuara lewat jalur yang menjaga privasi.", color: "#DCEBFD" },
  { Icon: Sprout, word: "Rise.", text: "Bangkit dan meraih masa depan dengan caramu.", color: "#FFE5A0" },
];

export function BrandPillars() {
  return (
    <section id="tentang" className={styles.wrap} aria-labelledby="pilar">
      <h2 id="pilar" className={styles.srOnly}>Filosofi SAVORA: Safe, Voice, Rise</h2>
      <ul className={styles.pillars}>
        {pillars.map(({ Icon, word, text, color }) => (
          <li key={word}>
            <span className={styles.pillarIcon} style={{ background: color }}><Icon size={22} aria-hidden="true" /></span>
            <span><strong>{word}</strong><small>{text}</small></span>
          </li>
        ))}
      </ul>
      <p className={styles.mission}><strong>SAVORA — Integrated Student Digital Wellbeing Ecosystem.</strong> One App, One Account, Multiple Experiences: satu akun untuk belajar dari SD sampai SMA, dengan tampilan, bahasa, dan fitur yang menyesuaikan usia. Prototipe ini belum menjadi layanan resmi.</p>
    </section>
  );
}
