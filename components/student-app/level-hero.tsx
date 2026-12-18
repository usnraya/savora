import Image from 'next/image';
import type { ReactNode } from 'react';
import styles from './level-hero.module.css';

type Level = 'sd' | 'smp' | 'sma';

const levels: Record<Level, { space: string; alt: string; width: number; height: number }> = {
  sd: { space: 'SAVORA Play · SD', alt: 'Dua pelajar SD berseragam merah putih melambai dengan ceria', width: 900, height: 629 },
  smp: { space: 'SAVORA Connect · SMP', alt: 'Dua pelajar SMP berseragam biru putih melambai dengan ceria', width: 900, height: 676 },
  sma: { space: 'SAVORA Rise · SMA', alt: 'Dua pelajar SMA berseragam abu-abu putih tersenyum dan melambai', width: 900, height: 693 },
};

// Home greeting for every level: the same layout and background, only the students change.
export function LevelHero({ level, title, lead }: { level: Level; title: ReactNode; lead: string }) {
  const item = levels[level];
  return (
    <section className={styles.hero} data-level={level} aria-labelledby="halo">
      <div className={styles.copy}>
        <p className={styles.space}>{item.space}</p>
        <h1 id="halo">{title}</h1>
        <p className={styles.lead}>{lead}</p>
      </div>
      <div className={styles.art}>
        <div className={styles.frame}>
          <Image src={`/hero/siswa-${level}.webp`} alt={item.alt} fill priority sizes="(min-width: 700px) 340px, 55vw" />
        </div>
      </div>
    </section>
  );
}
