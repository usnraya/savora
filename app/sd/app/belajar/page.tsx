import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { LearnScene } from '@/components/student-app/kids';
import { LessonIcon } from '@/components/student-app/lesson-icon';
import { AppHeader, Tabs, pick } from '@/components/student-app/ui';
import styles from '@/components/student-app/app.module.css';
import { quizzes, type QuizId } from '@/lib/learning/content';
import { sdLessons, specialOrder, subjectOrder } from '@/lib/learning/sd-lessons';
import { loadPlan, loadProgress } from '@/lib/learning/server';
import { authedClient } from '@/lib/protection/rpc';

const tabs = [{ id: 'mapel', label: 'Mata Pelajaran' }, { id: 'pilihan', label: 'Materi Pilihan' }];

export default async function Learn({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const tab = pick((await searchParams).tab, ['mapel', 'pilihan'] as const);
  const [progress, plan] = await Promise.all([authedClient(false).then(loadProgress), loadPlan()]);
  const done = new Set(progress?.completed_quizzes ?? []);
  // Only the lessons of the student's grade, as listed by the database.
  const ids: QuizId[] = (tab === 'mapel' ? subjectOrder : specialOrder).filter((id) => plan.quizzes.includes(id));
  const finished = ids.filter((id) => done.has(id)).length;

  return (
    <>
      <AppHeader title="Belajar" />
      <section className={styles.banner} aria-label="Belajar" style={{ background: 'linear-gradient(135deg, #cfe4ff, #e6f1ff)', boxShadow: '0 6px 0 #8bbcf0' }}>
        <div>
          <p className={styles.heroKicker}>{plan.grade ? `MATERI KELAS ${plan.grade}` : 'MATERI BELAJAR'}</p>
          <p className={styles.bannerLead}>Baca materinya, lalu main kuisnya!</p>
          <p style={{ color: '#1d466f' }}>{finished} dari {ids.length} selesai</p>
        </div>
        <div className={styles.bannerArt}><LearnScene /></div>
      </section>
      <Tabs base="/sd/app/belajar" current={tab} items={tabs} />
      {ids.length === 0 && <p className={styles.notice} role="status">Materi untuk kelasmu belum tersedia. Coba lagi nanti.</p>}
      <ul className={styles.list}>
        {ids.map((id) => {
          const lesson = sdLessons[id];
          const finishedOne = done.has(id);
          return (
            <li key={id}>
              <Link href={quizzes[id].href} className={styles.row}>
                <span className={`${styles.bubble} ${styles[lesson.tone]}`}><LessonIcon lesson={lesson} size={52} /></span>
                <span className={styles.rowBody}>
                  <strong>{lesson.subject}</strong>
                  <small>{lesson.title} · {lesson.questions.length} soal</small>
                  <span className={finishedOne ? `${styles.pill} ${styles.pillDone}` : styles.pill}>{finishedOne ? 'Selesai' : '10 XP'}</span>
                </span>
                <ChevronRight className={styles.rowEnd} size={22} aria-hidden="true" />
              </Link>
            </li>
          );
        })}
      </ul>
      <p className={styles.notice}>Jawab semua soal dengan benar untuk mendapat 10 XP. Boleh diulang kapan saja.</p>
    </>
  );
}
