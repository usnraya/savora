import Link from "next/link";
import { ArrowRight, Globe, LayoutDashboard, Smartphone } from "lucide-react";
import landing from "./landing.module.css";
import styles from "./ecosystem-doors.module.css";

// One ecosystem, three doors. Same backend and database; each door only shows what its users need.
const doors = [
  { Icon: Globe, name: "SAVORA Website", who: "Untuk masyarakat dan orang tua", text: "Kenali SAVORA, cara kerjanya, dan cara mencari bantuan.", href: "/beranda#tentang", cta: "Kamu di sini", tone: "#e7f0fd" },
  { Icon: Smartphone, name: "SAVORA App", who: "Untuk siswa SD, SMP, dan SMA", text: "Aplikasi yang bisa dipasang di HP: belajar, bermain, dan minta bantuan dengan aman.", href: "/app", cta: "Buka App", tone: "#fff3cf" },
  { Icon: LayoutDashboard, name: "SAVORA Portal", who: "Untuk sekolah, pemerintah, dan peninjau", text: "Dashboard kerja untuk menangani laporan dan memantau program, sesuai penugasan.", href: "/portal", cta: "Masuk Portal", tone: "#e3f6ee" },
];

export function EcosystemDoors() {
  return (
    <section className={`${landing.wrap} ${styles.section}`} aria-labelledby="tiga-pintu">
      <p className={styles.eyebrow}>Satu ekosistem</p>
      <h2 id="tiga-pintu" className={styles.title}>Tiga pintu, masing-masing untuk penggunanya</h2>
      <ul className={styles.grid}>
        {doors.map(({ Icon, name, who, text, href, cta, tone }) => (
          <li key={name} className={styles.card}>
            <span className={styles.icon} style={{ background: tone }}><Icon size={24} aria-hidden="true" /></span>
            <h3>{name}</h3>
            <p className={styles.who}>{who}</p>
            <p className={styles.text}>{text}</p>
            <Link href={href} className={styles.link} aria-label={`${cta}: ${name}`}>{cta} <ArrowRight size={16} aria-hidden="true" /></Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
