import { BookOpen, ShieldCheck, Sprout, Users } from "lucide-react";
import styles from "./landing.module.css";

const pillars = [
  { Icon: BookOpen, word: "Belajar.", text: "Satu langkah kecil tetap berarti.", color: "#FFE5A0" },
  { Icon: Users, word: "Terhubung.", text: "Kamu tidak harus sendiri.", color: "#DCEBFD" },
  { Icon: ShieldCheck, word: "Terlindungi.", text: "Dukungan dengan privasi dan perhatian.", color: "#DDF5E8" },
  { Icon: Sprout, word: "Bertumbuh.", text: "Dengan caramu dan waktumu.", color: "#F1EDFF" },
];

export function BrandPillars() {
  return (
    <section id="tentang" className={styles.wrap} aria-labelledby="pilar">
      <h2 id="pilar" className={styles.srOnly}>Empat pilar SAVORA</h2>
      <ul className={styles.pillars}>
        {pillars.map(({ Icon, word, text, color }) => (
          <li key={word}>
            <span className={styles.pillarIcon} style={{ background: color }}><Icon size={22} aria-hidden="true" /></span>
            <span><strong>{word}</strong><small>{text}</small></span>
          </li>
        ))}
      </ul>
      <p className={styles.mission}><strong>SAVORA — A Safer Generation.</strong> Menemani pelajar merasa lebih aman saat belajar dan bertumbuh. Prototipe ini belum menjadi layanan resmi.</p>
    </section>
  );
}
