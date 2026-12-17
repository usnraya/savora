import styles from "./landing.module.css";

const goals = [
  { n: "3", name: "Good Health and Well-being", primary: true, text: "Menurunkan rasa takut dan isolasi lewat edukasi empati, ruang cerita yang dimoderasi, dan jalur bantuan yang jelas bagi kesejahteraan pelajar.", color: "#DDF5E8" },
  { n: "4", name: "Quality Education", primary: false, text: "Latihan interaktif yang mendukung pemahaman materi dan literasi keamanan digital.", color: "#FFE5A0" },
  { n: "16", name: "Peace, Justice and Strong Institutions", primary: false, text: "Mendukung alur penanganan yang tertib, akuntabel, dan melindungi anak dari kekerasan.", color: "#DCEBFD" },
];

export function SdgSection() {
  return (
    <section id="sdg" className={`${styles.wrap} ${styles.section}`} aria-labelledby="judul-sdg">
      <div className={styles.headLeft}>
        <p className={styles.label}>SUSTAINABLE DEVELOPMENT</p>
        <h2 id="judul-sdg" className={styles.h2}>Small steps. Meaningful impact.</h2>
        <p className={styles.lede}>SAVORA ingin berkontribusi pada tiga tujuan berikut, dengan SDG 3 sebagai yang utama. Ini tujuan yang ingin didukung, bukan dampak yang sudah terukur.</p>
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
