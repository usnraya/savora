import Link from "next/link";
import { ArrowRight, Check, Clock } from "lucide-react";
import { experiences, type Experience } from "@/lib/landing/content";
import { JourneySd, JourneySma, JourneySmp } from "./art";
import styles from "./landing.module.css";

const art = { play: <JourneySd />, connect: <JourneySmp />, rise: <JourneySma /> } as const;

function JourneyCard({ item, index }: { item: Experience; index: number }) {
  return (
    <article className={`${styles.journey} ${index === 1 ? styles.journeyRaised : ""}`} style={{ background: item.tone }}>
      <div className={styles.journeyArt}>{art[item.slug as keyof typeof art]}</div>
      <div className={styles.journeyBody}>
        <p className={styles.levelPill}>{item.short}</p>
        <h3>{item.name}</h3>
        <p className={styles.journeyHeadline}>{item.headline}</p>
        <p className={styles.muted}>{item.summary}</p>
        <ul className={styles.ticks}>
          {item.features.map((feature) => (
            <li key={feature.text} className={feature.status === "rencana" ? styles.soon : undefined}>
              {feature.status === "tersedia" ? <Check size={16} aria-label="Tersedia di prototipe" /> : <Clock size={16} aria-label="Dalam rencana" />}
              <span>{feature.text}</span>
            </li>
          ))}
        </ul>
        <Link href={`/jelajah/${item.slug}`} className={styles.cardLink}>Jelajahi {item.name} <ArrowRight size={16} aria-hidden="true" /></Link>
      </div>
    </article>
  );
}

export function EducationalJourney() {
  const students = experiences.slice(0, 3);
  return (
    <section id="eksplorasi" className={`${styles.wrap} ${styles.section}`} aria-labelledby="judul-jenjang">
      <div className={styles.split}>
        <div>
          <p className={styles.label}>PERJALANANMU, CARAMU</p>
          <h2 id="judul-jenjang" className={styles.h2}>Ada ruang untuk setiap perjalanan.</h2>
        </div>
        <div>
          <p className={styles.lede}>Pilih ruang yang terasa paling dekat dengan perjalananmu.</p>
          <p className={styles.legend}>Beberapa fitur sudah bisa dicoba di demo; lainnya sedang kami rancang.</p>
        </div>
      </div>
      <div className={styles.journeys}>
        {students.map((item, index) => <JourneyCard key={item.slug} item={item} index={index} />)}
      </div>
    </section>
  );
}
