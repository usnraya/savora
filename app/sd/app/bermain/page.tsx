import Link from 'next/link';
import { Play } from 'lucide-react';
import { Sticker, type StickerName } from '@/components/student-app/kids';
import { HeroKid } from '@/components/student-app/hero-kid';
import { LessonIcon } from '@/components/student-app/lesson-icon';
import { SdIcon } from '@/components/student-app/sd-icon';
import { claimChallenge } from '@/app/sd/progres/actions';
import { AppHeader, Flash, Tabs, pick } from '@/components/student-app/ui';

import styles from '@/components/student-app/app.module.css';
import { challenges, quizzes, type ChallengeId, type QuizId } from '@/lib/learning/content';
import { sdLessons } from '@/lib/learning/sd-lessons';
import { loadPlan, loadProgress } from '@/lib/learning/server';
import { authedClient } from '@/lib/protection/rpc';

const tabs = [{ id: 'semua', label: 'Semua' }, { id: 'permainan', label: 'Permainan' }, { id: 'edukasi', label: 'Kuis' }, { id: 'tantangan', label: 'Tantangan' }];
const games = [
  { href: '/sd/app/bermain/kuis-kilat', title: 'Kuis Kilat', text: '5 soal acak dari pelajaranmu', sticker: 'target', tone: 'peach' },
  { href: '/sd/app/bermain/aman-atau-tidak', title: 'Aman atau Tidak?', text: 'Tebak kejadian mana yang aman', sticker: 'shield', tone: 'sky' },
] as const;

export default async function Play_({ searchParams }: { searchParams: Promise<{ tab?: string; pesan?: string }> }) {
  const sp = await searchParams;
  const tab = pick(sp.tab, ['semua', 'permainan', 'edukasi', 'tantangan'] as const);
  const [progress, plan] = await Promise.all([authedClient(false).then(loadProgress), loadPlan()]);
  const done = new Set(progress?.completed_quizzes ?? []);
  // Only this grade's quizzes and challenges, as listed by the database.
  const quizIds = (Object.keys(quizzes) as QuizId[]).filter((id) => plan.quizzes.includes(id));
  const challengeIds = (Object.keys(challenges) as ChallengeId[]).filter((id) => plan.challenges.includes(id));

  const quizList = (
    <ul className={styles.list}>
      {quizIds.map((id) => {
        return (
          <li key={id}>
            <Link href={`${quizzes[id].href}/kuis`} className={styles.row}>
              <span className={`${styles.bubble} ${styles[sdLessons[id].tone]}`}><LessonIcon lesson={sdLessons[id]} size={52} /></span>
              <span className={styles.rowBody}><strong>{quizzes[id].title}</strong><small>{sdLessons[id].subject} · {sdLessons[id].questions.length} soal</small><span className={done.has(id) ? `${styles.pill} ${styles.pillDone}` : styles.pill}>{done.has(id) ? 'Selesai' : '10 XP'}</span></span>
              <span className={styles.play} aria-hidden="true"><Play size={20} /></span>
            </Link>
          </li>
        );
      })}
    </ul>
  );

  const gameList = (
    <ul className={styles.list}>
      {games.map((game) => (
        <li key={game.href}>
          <Link href={game.href} className={styles.row}>
            <span className={`${styles.bubble} ${styles[game.tone]}`}>{game.sticker === 'target' ? <SdIcon name="akademik" size={52} /> : <Sticker name={game.sticker as StickerName} size={48} />}</span>
            <span className={styles.rowBody}><strong>{game.title}</strong><small>{game.text}</small><span className={styles.pill}>Latihan bebas</span></span>
            <span className={styles.play} aria-hidden="true"><Play size={20} /></span>
          </Link>
        </li>
      ))}
    </ul>
  );

  const challengeList = (
    <ul className={styles.list}>
      {challengeIds.map((id) => {
        const claimed = progress?.claimed_challenges.includes(id);
        const claimable = progress?.claimable_challenges.includes(id);
        return (
          <li key={id} className={styles.challenge}>
            <div className={styles.challengeHead}>
              <span className={`${styles.bubble} ${styles.sun}`}><SdIcon name="hadiah" size={52} /></span>
              <span className={styles.rowBody}>
                <strong>{challenges[id].title}</strong>
                <small>{challenges[id].text}</small>
                <span className={claimed ? `${styles.pill} ${styles.pillDone}` : claimable ? `${styles.pill} ${styles.pillSoon}` : styles.pill}>{claimed ? 'Sudah diambil' : claimable ? 'Hadiah siap diambil' : `${challenges[id].xp} XP · belum selesai`}</span>
              </span>
            </div>
            {claimable && !claimed && (
              <form action={claimChallenge}>
                <input type="hidden" name="challenge" value={id} />
                <input type="hidden" name="dari" value="app" />
                <button type="submit" className={`${styles.btn} ${styles.btnBlock}`}>Ambil {challenges[id].xp} XP</button>
              </form>
            )}
          </li>
        );
      })}
    </ul>
  );

  return (
    <>
      <AppHeader title="Bermain" />
      <section className={styles.banner} aria-labelledby="lq">
        <div><h2 id="lq">Learning Quest</h2><p>Belajar sambil bermain dan kumpulkan XP!</p></div>
        <div className={styles.bannerArt}><HeroKid level="sd" who="putra" /></div>
      </section>
      <Flash code={sp.pesan} />
      <Tabs base="/sd/app/bermain" current={tab} items={tabs} />
      {(tab === 'semua' || tab === 'permainan') && <section className={styles.section} aria-labelledby="game"><h2 id="game">Permainan</h2><p className={styles.muted}>Main sepuasnya. Permainan tidak memberi XP.</p>{gameList}</section>}
      {(tab === 'semua' || tab === 'edukasi') && <section className={styles.section} aria-labelledby="edu"><h2 id="edu">Kuis pelajaran</h2>{quizList}</section>}
      {(tab === 'semua' || tab === 'tantangan') && <section className={styles.section} aria-labelledby="tan"><h2 id="tan">Tantangan pilihan</h2><p className={styles.muted}>Boleh dicoba kapan saja. Tidak ada batas waktu.</p>{challengeList}</section>}
    </>
  );
}
