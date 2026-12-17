import { notFound } from 'next/navigation';
import { Check } from 'lucide-react';
import { LessonQuiz } from '@/components/student-app/lesson-quiz';
import { StudentTitle } from '@/components/student-app/student-ui';
import { LessonIcon, minutesFor } from '@/components/student-app/lesson-meta';
import styles from '@/components/student-app/teen.module.css';
import { smaLessonById, smaLessons } from '@/lib/learning/sma-content';
import { loadSmaDone } from '@/lib/learning/sma-server';
import { authedClient } from '@/lib/protection/rpc';
import { submitSmaQuiz } from '../actions';

export const dynamic = 'force-dynamic';

export default async function Lesson({ params }: { params: Promise<{ id: string }> }) {
  const lesson = smaLessonById((await params).id);
  if (!lesson) notFound();
  const done = await loadSmaDone(await authedClient(false));
  // Suggest the next unfinished lesson after this one (wrapping around).
  const at = smaLessons.findIndex((l) => l.id === lesson.id);
  const following = [...smaLessons.slice(at + 1), ...smaLessons.slice(0, at)].find((l) => !done.has(l.id)) ?? null;
  return (
    <>
      <StudentTitle title={lesson.subject} back="/sma/app/belajar" />
      <section className={styles.lessonHero} aria-labelledby="judul">
        <LessonIcon id={lesson.id} large />
        <div>
          <h2 id="judul" style={{ margin: 0, fontSize: 17 }}>{lesson.title}</h2>
          <p>{lesson.summary}</p>
          <div className={styles.meta}>
            {done.has(lesson.id) && <span className={styles.done}><Check size={12} aria-hidden="true" /> Selesai</span>}
            <span className={styles.time}>{lesson.questions.length} soal · ±{minutesFor(lesson.questions.length)} menit</span>
          </div>
        </div>
      </section>
      <section className={styles.section} aria-labelledby="materi">
        <h2 id="materi">Materi</h2>
        <ol className={styles.points}>{lesson.material.map((paragraph) => <li key={paragraph}>{paragraph}</li>)}</ol>
      </section>
      <LessonQuiz lesson={lesson} next={following ? { id: following.id, title: following.subject } : null} base="/sma/app/belajar" submit={submitSmaQuiz} rewards={false} />
    </>
  );
}
