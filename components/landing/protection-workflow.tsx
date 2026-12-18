import { BookOpen, ClipboardCheck, ShieldCheck } from "lucide-react";
import styles from "./landing.module.css";

const stages = [
  { n: "01", Icon: BookOpen, title: "Prevention", id: "Pencegahan", text: "Pembelajaran interaktif, empati, edukasi anti-perundungan, dan kewargaan digital.", color: "#FFE5A0" },
  { n: "02", Icon: ShieldCheck, title: "Protection", id: "Perlindungan", text: "Safe Space yang dimoderasi, panduan bantuan, dan pelaporan rahasia.", color: "#DDF5E8" },
  { n: "03", Icon: ClipboardCheck, title: "Intervention", id: "Intervensi", text: "Penilaian oleh guru BK atau peninjau, tindak lanjut, dan sosialisasi tepat sasaran.", color: "#F1EDFF" },
];

export function ProtectionWorkflow() {
  return (
    <section id="cara-kerja" className={`${styles.wrap} ${styles.section}`} aria-labelledby="judul-alur">
      <div className={styles.headLeft}>
        <p className={styles.label}>HOW IT WORKS</p>
        <h2 id="judul-alur" className={styles.h2}>Dari kepedulian menjadi tindakan.</h2>
      </div>
      <ol className={styles.flow}>
        {stages.map(({ n, Icon, title, id, text, color }) => (
          <li key={n}>
            <span className={styles.flowNumber}>{n}</span>
            <span className={styles.flowIcon} style={{ background: color }}><Icon size={26} aria-hidden="true" /></span>
            <h3>{title}<small>{id}</small></h3>
            <p>{text}</p>
          </li>
        ))}
      </ol>
      <p className={styles.noteBox}>SAVORA adalah prototipe. Penanganan kasus yang ditampilkan adalah simulasi dengan data fiktif, belum ada penanganan aktif oleh lembaga nyata, dan hasil tertentu tidak dijanjikan.</p>
    </section>
  );
}
