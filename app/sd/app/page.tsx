import Link from 'next/link';
import { ArrowRight, Award, BookOpen, ChevronRight, Info, Play } from 'lucide-react';
import { HomeScene } from '@/components/student-app/kids';
import { SdIcon, type SdIconName } from '@/components/student-app/sd-icon';
import { AppHeader } from '@/components/student-app/ui';
import { UnreadDot } from '@/components/student-app/unread';

import styles from '@/components/student-app/app.module.css';
import { challenges, levelTitle, quizzes, type ChallengeId } from '@/lib/learning/content';
import { sdLessons, specialOrder, subjectOrder } from '@/lib/learning/sd-lessons';
import { bandInfo } from '@/lib/learning/band';
import { loadPlan, loadProgress } from '@/lib/learning/server';
import { authedClient } from '@/lib/protection/rpc';

// Kelas 1–2 get four big tiles; the others also get Berteman and Misi Hari Ini.
const tiles: { href: string; label: string; icon: SdIconName; tone: string; young: boolean }[] = [
  { href: '/sd/app/belajar', label: 'Belajar', icon: 'belajar', tone: 'sky', young: true },
  { href: '/sd/app/bermain', label: 'Bermain', icon: 'bermain', tone: 'lilac', young: true },
  { href: '/sd/app/prestasi', label: 'Prestasi', icon: 'prestasi', tone: 'sun', young: true },
  { href: '/sd/app/belajar/pertemanan', label: 'Berteman', icon: 'berteman', tone: 'rose', young: false },
  { href: '/sd/app/bantuan', label: 'Bantuan', icon: 'bantuan', tone: 'mint', young: true },
  { href: '/sd/app/bermain?tab=tantangan', label: 'Misi Hari Ini', icon: 'misi', tone: 'peach', young: false },
];

export default async function Home() {
  const [progress, plan] = await Promise.all([authedClient(false).then(loadProgress), loadPlan()]);
  const info = bandInfo[plan.band];
  const young = plan.band === 'awal';
  // First reward that can be claimed, otherwise the first one still to do (only this grade's challenges).
  const order = (Object.keys(challenges) as ChallengeId[]).filter((id) => plan.challenges.includes(id));
  const claimable = progress?.claimable_challenges.find((id): id is ChallengeId => order.includes(id as ChallengeId));
  const next = claimable ?? order.find((id) => !progress?.claimed_challenges.includes(id)) ?? null;
  const lessonId = [...subjectOrder, ...specialOrder].find((id) => plan.quizzes.includes(id) && !progress?.completed_quizzes.includes(id));
  const lesson = lessonId ? sdLessons[lessonId] : null;
  const span = progress ? (progress.next_level_xp ?? progress.total_xp) - progress.level_min_xp || 1 : 1;
  const done = progress ? progress.total_xp - progress.level_min_xp : 0;

  return (
    <>
      <AppHeader title="SAVORA Play" home />
      <section className={styles.banner} aria-labelledby="sapa" style={{ background: 'linear-gradient(135deg, #cfe4ff, #e6f1ff)', boxShadow: '0 6px 0 #8bbcf0' }}>
        <div>
          <p className={styles.heroKicker}>HALO, SAHABAT SAVORA!</p>
          <h1 id="sapa" className={styles.bannerLead}>{info.greeting}</h1>
          <p style={{ color: '#1d466f' }}>{young ? info.lead : 'Yuk, lanjutkan belajar, mainkan tantangan seru, dan kumpulkan prestasimu bersama Asha!'}</p>
        </div>
        <div className={styles.bannerArt}><HomeScene /></div>
      </section>

      {progress ? (
        <section className={styles.homeXp} aria-label="Level dan XP">
          <span className={styles.homeLevel}>
            <SdIcon name="level" size={64} />
            <span><small>Lv</small>{progress.level}</span>
          </span>
          <div className={styles.homeXpBody}>
            <strong>{levelTitle(progress.level)}</strong>
            <div className={styles.homeBar} role="progressbar" aria-label="Menuju level berikutnya" aria-valuemin={0} aria-valuemax={span} aria-valuenow={Math.min(done, span)}>
              <span style={{ width: `${progress.next_level_xp === null ? 100 : Math.min(100, Math.round((done / span) * 100))}%` }} />
            </div>
          </div>
          <p className={styles.homeXpNum}>{progress.next_level_xp === null ? `${progress.total_xp} XP · level tertinggi` : `${progress.total_xp} / ${progress.next_level_xp} XP`}</p>
          <details className={styles.homeAbout}>
            <summary><Info size={18} aria-hidden="true" /> Tentang XP</summary>
            <p>Kamu dapat 10 XP saat semua jawaban satu latihan benar (sekali per latihan), dan XP tambahan dari hadiah misi. XP menaikkan levelmu.</p>
          </details>
        </section>
      ) : <p className={styles.notice} role="status">Progres belum dapat dimuat. Latihan tetap bisa dikerjakan.</p>}

      <ul className={young ? `${styles.homeTiles} ${styles.homeTilesFour}` : styles.homeTiles} aria-label="Menu cepat">
        {tiles.filter((t) => !young || t.young).map(({ href, label, icon, tone }) => (
          <li key={label}>
            <Link href={href} className={`${styles.homeTile} ${styles['ht_' + tone]}`}>
              <SdIcon name={icon} size={84} className={styles.homeTileIcon} />
              <span>{label}</span>
              {icon === 'misi' && claimable && <span className={styles.dot} role="img" aria-label="Ada hadiah yang bisa diambil" />}
              {icon === 'bantuan' && <UnreadDot area="lapor" label="Ada kabar tentang laporanmu" />}
            </Link>
          </li>
        ))}
      </ul>

      <div className={styles.homePair}>
        {lesson && (
          <section className={styles.homeCard} aria-labelledby="lanjut">
            <div className={styles.homeCardHead}>
              <h2 id="lanjut"><BookOpen size={22} aria-hidden="true" /> Lanjut Belajar</h2>
              <Link href="/sd/app/belajar" className={styles.homeMore}>Lihat Semua <ChevronRight size={18} aria-hidden="true" /></Link>
            </div>
            <div className={styles.homeLesson}>
              <span className={styles.homeThumb}><SdIcon name="lanjut-belajar" size={76} /></span>
              <div>
                <span className={styles.homeTag}>{lesson.subject}</span>
                <strong>{lesson.title}</strong>
                <small>{lesson.questions.length} soal · Estimasi {lesson.questions.length + 2} menit</small>
              </div>
              <Link href={quizzes[lesson.id].href} className={styles.homeGo} aria-label={`Lanjutkan ${lesson.title}`}><Play size={16} aria-hidden="true" /> Lanjutkan</Link>
            </div>
          </section>
        )}

        <section className={`${styles.homeCard} ${styles.homeCardMint}`} aria-labelledby="akademik">
          <div className={styles.homeAcademic}>
            <div>
              <h2 id="akademik"><Award size={22} aria-hidden="true" /> Tantangan Akademik</h2>
              <p>Uji pemahamanmu dengan kuis singkat hari ini!</p>
              <Link href="/sd/app/bermain/kuis-kilat" className={styles.homeGhost}>Mulai Tantangan <ArrowRight size={18} aria-hidden="true" /></Link>
            </div>
            <SdIcon name="akademik" size={112} className={styles.homeAcademicArt} />
          </div>
        </section>
      </div>

      {next && (
        <section className={styles.homeMission} aria-labelledby="misi">
          <SdIcon name="misi" size={64} className={styles.homeMissionIcon} />
          <div className={styles.homeMissionText}>
            <h2 id="misi">Misi Untukmu</h2>
            <p><strong>{challenges[next].title}.</strong> {challenges[next].text} Dapatkan {challenges[next].xp} XP!</p>
          </div>
          <SdIcon name="hadiah" size={92} className={styles.homeGift} />
          <Link href="/sd/app/bermain?tab=tantangan" className={styles.homeGhost}>{claimable ? 'Ambil Hadiah' : 'Lihat Misi'} <ArrowRight size={18} aria-hidden="true" /></Link>
        </section>
      )}
      <p className={styles.notice}>Ini prototipe dengan akun fiktif. Jangan tulis nama asli, alamat, atau cerita nyata.</p>
    </>
  );
}
