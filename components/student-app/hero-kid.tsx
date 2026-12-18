import Image from 'next/image';
import styles from './app.module.css';

type Level = 'sd' | 'smp' | 'sma';
type Who = 'putra' | 'putri';

// The only characters in the student apps: the two students from each level's home hero,
// cut out one by one (public/maskot, made from public/hero/siswa-*.webp).
const size: Record<`${Level}-${Who}`, [number, number]> = {
  'sd-putra': [435, 620], 'sd-putri': [448, 585],
  'smp-putra': [432, 666], 'smp-putri': [397, 629],
  'sma-putra': [407, 683], 'sma-putri': [427, 636],
};

export function HeroKid({ level, who }: { level: Level; who: Who }) {
  const [width, height] = size[`${level}-${who}`];
  return (
    <span className={styles.heroKid}>
      <Image src={`/maskot/${level}-${who}.webp`} alt="" width={width} height={height} sizes="200px" />
    </span>
  );
}

// Round profile picture: the student's face from the same art.
export function HeroKidFace({ level, who }: { level: Level; who: Who }) {
  return <Image className={styles.heroKidFace} src={`/maskot/${level}-${who}.webp`} alt="" width={92} height={92} sizes="92px" />;
}
