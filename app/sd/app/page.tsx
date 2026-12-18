import Link from 'next/link';
import { ArrowRight, BookOpen, ChevronRight, Clock3, Gamepad2, HandHeart, LifeBuoy, Star, Target, Trophy } from 'lucide-react';
import { HomeScene } from '@/components/student-app/kids';
import { LessonIcon } from '@/components/student-app/lesson-icon';
import { minutesFor } from '@/components/student-app/lesson-meta';
import { StudentNotice } from '@/components/student-app/student-ui';
import { UnreadDot } from '@/components/student-app/unread';
import styles from '@/components/student-app/app.module.css';
import teen from '@/components/student-app/teen.module.css';
import { challenges, levelTitle, type ChallengeId } from '@/lib/learning/content';
import { sdLessons, specialOrder, subjectOrder } from '@/lib/learning/sd-lessons';
import { bandInfo } from '@/lib/learning/band';
import { loadPlan, loadProgress } from '@/lib/learning/server';
import { authedClient } from '@/lib/protection/rpc';

// Kelas 1–2 get four tiles; the others also get Berteman and Misi Hari Ini.
const tiles = [
  { href: '/sd/app/belajar', title: 'Belajar', text: 'Materi singkat dan latihan.', Icon: BookOpen, young: true },
  { href: '/sd/app/bermain', title: 'Bermain', text: 'Kuis kilat dan permainan aman.', Icon: Gamepad2, young: true },
  { href: '/sd/app/prestasi', title: 'Prestasi', text: 'Level, XP, dan lencanamu.', Icon: Trophy, young: true },
  { href: '/sd/app/belajar/pertemanan', title: 'Berteman', text: 'Berteman tanpa perundungan.', Icon: HandHeart, young: false },
  { href: '/sd/app/bantuan', title: 'Bantuan', text: 'Cerita ke orang dewasa tepercaya.', Icon: LifeBuoy, young: true },
  { href: '/sd/app/bermain?tab=tantangan', title: 'Misi Hari Ini', text: 'Selesaikan misi, dapat XP.', Icon: Target, young: false },
] as const;

export default async function Home() {
  const [progress, plan] = await Promise.all([authedClient(false).then(loadProgress), loadPlan()]);
  const info = bandInfo[plan.band];
  const young = plan.band === 'awal';
  // First reward that can be claimed, otherwise the first one still to do (only this grade's challenges).
  const order = (Object.keys(challenges) as ChallengeId[]).filter((id) => plan.challenges.includes(id));
  const claimable = progress?.claimable_challenges.find((id): id is ChallengeId => order.includes(id as ChallengeId));
  const mission = claimable ?? order.find((id) => !progress?.claimed_challenges.includes(id)) ?? null;
  const lessonId = [...subjectOrder, ...specialOrder].find((id) => plan.quizzes.includes(id) && !progress?.completed_quizzes.includes(id));
  const lesson = lessonId ? sdLessons[lessonId] : null;
  const span = progress ? (progress.next_level_xp ?? progress.total_xp) - progress.level_min_xp || 1 : 1;
  const pct = progress ? (progress.next_level_xp === null ? 100 : Math.max(0, Math.min(100, Math.round(((progress.total_xp - progress.level_min_xp) / span) * 100)))) : 0;

  return (
    <>
      <section className={styles.studentHero} aria-labelledby="halo">
        <div><h1 id="halo">{info.greeting}</h1><p>{young ? info.lead : 'Belajar, bermain, dan kumpulkan prestasimu bersama Asha.'}</p></div>
        <div className={styles.studentHeroArt}><HomeScene /></div>
      </section>

      {progress ? (
        <section className={styles.levelCard} aria-label="Level dan XP">
          <span className={styles.levelRing} style={{ '--pct': `${pct}%` } as React.CSSProperties} aria-hidden="true"><span>LV. {progress.level}</span></span>
          <div className={styles.levelBody}>
            <strong>Level {progress.level} · {levelTitle(progress.level)}</strong>
            <small>{progress.next_level_xp === null ? `${progress.total_xp} XP · level tertinggi` : `${progress.total_xp} / ${progress.next_level_xp} XP`}</small>
            <span className={styles.levelBar} role="progressbar" aria-label="Menuju level berikutnya" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${pct}%` }} /></span>
          </div>
          <Link href="/sd/app/prestasi" className={styles.levelLink}><Star size={16} aria-hidden="true" className={styles.levelStar} /> Detail <ChevronRight size={16} aria-hidden="true" /></Link>
        </section>
      ) : <StudentNotice>Progresmu belum bisa dibuka sekarang. Tenang, latihan tetap bisa kamu kerjakan.</StudentNotice>}
      <StudentNotice>Ini prototipe dengan akun fiktif. Jangan tulis nama asli, alamat, atau cerita nyata.</StudentNotice>

      <section className={styles.studentSection} aria-labelledby="jelajah"><h2 id="jelajah">Jelajahi ruangmu</h2>
        <ul className={`${styles.studentGrid} ${styles.featureGrid} ${styles.plainList}`} aria-label="Menu cepat">
          {tiles.filter((t) => !young || t.young).map(({ href, title, text, Icon }) => (
            <li key={title}>
              <Link href={href} className={styles.studentTile}>
                <span className={styles.studentTileIcon}><Icon size={22} aria-hidden="true" /></span>
                <span><strong>{title}</strong><br /><small>{text}</small></span>
                {title === 'Misi Hari Ini' && claimable && <span className={styles.dot} role="img" aria-label="Ada hadiah yang bisa diambil" />}
                {title === 'Bantuan' && <UnreadDot area="lapor" label="Ada kabar tentang laporanmu" />}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {lesson && (
        <section className={styles.studentSection} aria-labelledby="lanjut"><h2 id="lanjut">Lanjutkan belajar</h2>
          <div className={teen.spot}>
            <span className={`${teen.icon} ${teen.iconLg} ${teen.sdIcon}`} aria-hidden="true"><LessonIcon lesson={lesson} size={60} /></span>
            <div><small className={teen.spotSubject}>{lesson.subject}</small><strong>{lesson.title}</strong><span className={teen.meta}>{lesson.questions.length} soal · <Clock3 size={13} aria-hidden="true" className={teen.inlineIcon} /> ±{minutesFor(lesson.questions.length)} menit · +10 XP</span></div>
            <Link href={`/sd/app/belajar/${lesson.id}`} className={teen.go} aria-label={`Lanjutkan ${lesson.title}`}>Mulai <ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
        </section>
      )}

      {mission && (
        <Link href="/sd/app/bermain?tab=tantangan" className={`${styles.studentRow} ${styles.schoolRow}`}>
          <span className={styles.studentRowIcon}><Target size={22} aria-hidden="true" /></span>
          <span className={styles.studentRowBody}><strong>Misi: {challenges[mission].title}</strong><small>{challenges[mission].text} {claimable ? 'Hadiah siap diambil!' : `Dapatkan ${challenges[mission].xp} XP.`}</small></span>
          <ChevronRight size={20} aria-hidden="true" className={styles.studentRowArrow} />
        </Link>
      )}
    </>
  );
}
