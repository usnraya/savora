import Image from 'next/image';
import type { ReactNode } from 'react';
import styles from './level-hero.module.css';

type Level = 'sd' | 'smp' | 'sma';

const alt: Record<Level, string> = {
  sd: 'Dua pelajar SD berseragam merah putih bersama Asha, maskot SAVORA',
  smp: 'Dua pelajar SMP berseragam biru putih bersama Asha, maskot SAVORA',
  sma: 'Dua pelajar SMA berseragam abu-abu putih bersama Asha, maskot SAVORA',
};

// Home greeting for every level: same layout, only the students in the picture change.
export function LevelHero({ level, title, lead }: { level: Level; title: ReactNode; lead: string }) {
  return (
    <section className={styles.hero} data-level={level} aria-labelledby="halo">
      <div className={styles.copy}>
        <h1 id="halo">{title}</h1>
        <p>{lead}</p>
      </div>
      <div className={styles.art}>
        <Image src={`/hero/${level}.webp`} alt={alt[level]} fill priority sizes="(min-width: 700px) 340px, 50vw" />
      </div>
    </section>
  );
}
