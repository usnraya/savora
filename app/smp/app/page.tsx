import Link from 'next/link';
import { ArrowRight, BookOpen, ChevronRight, Clock3, HeartHandshake, LifeBuoy, School, Star, UsersRound, Zap } from 'lucide-react';
import { loadSmpProgress } from '@/lib/learning/smp-server';
import { smpLessons, smpLevels, smpLevelTitle } from '@/lib/learning/smp-content';
import { LessonIcon, minutesFor } from '@/components/student-app/lesson-meta';
import teen from '@/components/student-app/teen.module.css';
import { authedClient } from '@/lib/protection/rpc';
import { TeenScene } from '@/components/student-app/teen-art';
import { StudentNotice } from '@/components/student-app/student-ui';
import { Activity } from '@/components/student-app/activity';
import styles from '@/components/student-app/app.module.css';

const features = [
  { href: '/smp/app/safe-space', title: 'Safe Space', text: 'Cerita tanpa nama dan saling mendukung.', Icon: HeartHandshake },
  { href: '/smp/app/komunitas', title: 'Study Circle', text: 'Tanya PR dan bantu teman menjawab.', Icon: UsersRound },
  { href: '/smp/app/belajar', title: 'Belajar', text: 'Materi singkat, latihan, dan XP.', Icon: BookOpen },
  { href: '/smp/app/bantuan', title: 'Butuh bantuan?', text: 'Lapor kejadian atau cari orang tepercaya.', Icon: LifeBuoy },
];

// Share of the way from this level's XP to the next one (100 at the top level).
function levelProgress(xp: number, level: number) {
  const here = smpLevels.find((l) => l.level === level) ?? smpLevels[0];
  const next = smpLevels.find((l) => l.level === level + 1);
  if (!next) return 100;
  return Math.max(0, Math.min(100, Math.round(((xp - here.minXp) / (next.minXp - here.minXp)) * 100)));
}

export default async function Home() {
  const progress = await loadSmpProgress(await authedClient(false));
  const done = new Set(progress?.completed_quizzes ?? []);
  const next = smpLessons.find((l) => !done.has(l.id)) ?? null;
  const pct = progress ? levelProgress(progress.total_xp, progress.level) : 0;
  return (
    <>
      <section className={styles.studentHero} aria-labelledby="halo">
        <div><h1 id="halo">Halo, Sahabat Savora! <span aria-hidden="true">👋</span></h1><p>Ruang untuk belajar, terhubung, dan bertumbuh bersama.</p></div>
        <div className={styles.studentHeroArt}><TeenScene /></div>
      </section>
      {progress && (
        <section className={styles.levelCard} aria-label="Level dan XP">
          <span className={styles.levelRing} style={{ '--pct': `${pct}%` } as React.CSSProperties} aria-hidden="true"><span>LV. {progress.level}</span></span>
          <div className={styles.levelBody}>
            <strong>Level {progress.level} · {smpLevelTitle(progress.level)}</strong>
            <small>{progress.total_xp} XP · Lihat progres dan tantangan</small>
            <span className={styles.levelBar} role="progressbar" aria-label="Menuju level berikutnya" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${pct}%` }} /></span>
          </div>
          <Link href="/smp/app/progres" className={styles.levelLink}><Star size={16} aria-hidden="true" className={styles.levelStar} /> Detail <ChevronRight size={16} aria-hidden="true" /></Link>
        </section>
      )}
      <StudentNotice>Ini prototipe dengan akun contoh. Jangan tulis nama asli, data pribadi, atau kejadian nyata di sini, ya.</StudentNotice>
      <section className={styles.studentSection} aria-labelledby="jelajah"><h2 id="jelajah">Jelajahi ruangmu</h2>
        <div className={`${styles.studentGrid} ${styles.featureGrid}`}>
          {features.map(({ href, title, text, Icon }) => <Link key={href} href={href} className={styles.studentTile}><span className={styles.studentTileIcon}><Icon size={22} aria-hidden="true" /></span><span><strong>{title}</strong><br /><small>{text}</small></span></Link>)}
        </div>
        <Link href="/smp/app/sekolah" className={`${styles.studentRow} ${styles.schoolRow}`}><span className={styles.studentRowIcon}><School size={22} aria-hidden="true" /></span><span className={styles.studentRowBody}><strong>Sekolahku</strong><small>Tugas guru, program sekolah, dan layanan BK</small></span><ChevronRight size={20} aria-hidden="true" className={styles.studentRowArrow} /></Link>
      </section>
      <Activity type="smp" />
      {next && (
        <section className={styles.studentSection} aria-labelledby="lanjut"><h2 id="lanjut">{done.size === 0 ? 'Mulai dari sini' : 'Lanjutkan belajar'}</h2>
          <div className={teen.spot}>
            <LessonIcon id={next.id} large solid />
            <div><small className={teen.spotSubject}>{next.subject}</small><strong>{next.title}</strong><span className={teen.meta}>{next.questions.length} soal · <Clock3 size={13} aria-hidden="true" className={teen.inlineIcon} /> ±{minutesFor(next.questions.length)} menit · <Zap size={13} aria-hidden="true" className={teen.inlineIcon} /> +10 XP</span></div>
            <Link href={`/smp/app/belajar/${next.id}`} className={teen.go} aria-label={`Mulai ${next.title}`}>Mulai <ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
        </section>
      )}
    </>
  );
}
