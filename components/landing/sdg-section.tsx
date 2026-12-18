import styles from "./landing.module.css";

const goals = [
  { n: "3", name: "Good Health and Well-being", primary: true, text: "Mendukung kesejahteraan mental dan digital pelajar lewat edukasi, komunitas positif, ruang bercerita yang dimoderasi, dan akses ke bantuan. Prestasi akademik tidak boleh mengorbankan kesejahteraan diri.", color: "#DDF5E8" },
  { n: "4", name: "Quality Education", primary: false, text: "Pengalaman belajar yang interaktif, inklusif, dan sesuai perkembangan usia: materi per kelas, latihan soal, permainan edukatif, dan pengembangan potensi.", color: "#FFE5A0" },
  { n: "16", name: "Peace, Justice and Strong Institutions", primary: false, text: "Mencegah perundungan dan kekerasan terhadap anak lewat edukasi, jalur pelaporan, dan koordinasi yang akuntabel antara sekolah dan lembaga perlindungan anak.", color: "#DCEBFD" },
];

export function SdgSection() {
  return (
    <section id="sdg" className={`${styles.wrap} ${styles.section}`} aria-labelledby="judul-sdg">
      <div className={styles.headLeft}>
        <p className={styles.label}>SMART LIFESTYLE &amp; DIGITAL WELLBEING</p>
        <h2 id="judul-sdg" className={styles.h2}>Small steps. Meaningful impact.</h2>
        <p className={styles.lede}>SAVORA memakai teknologi untuk kehidupan digital pelajar yang lebih cerdas, sehat, aman, dan bermakna. Keberhasilannya tidak diukur dari lamanya anak berada di aplikasi, tetapi dari seberapa banyak ia terbantu untuk belajar, berkembang, dan menemukan dukungan. SDG 3 menjadi fokus utama, didukung SDG 4 dan SDG 16. Ini tujuan yang ingin didukung, bukan dampak yang sudah terukur.</p>
      </div>
      <div className={styles.goals}>
        {goals.map((goal) => (
          <article key={goal.n} className={goal.primary ? styles.goalPrimary : styles.goal} style={{ background: goal.color }}>
            <span className={styles.goalNumber} aria-hidden="true">{goal.n}</span>
            <div>
              <p className={styles.goalKicker}>{goal.primary ? "Kontribusi utama" : "Kontribusi pendukung"}</p>
              <h3>SDG {goal.n} — {goal.name}</h3>
              <p>{goal.text}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
