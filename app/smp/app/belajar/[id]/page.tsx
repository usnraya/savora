import { notFound } from 'next/navigation';
import { Check } from 'lucide-react';
import { LessonQuiz } from '@/components/student-app/lesson-quiz';
import { submitSmpQuiz } from '@/app/smp/app/progres/actions';
import { StudentTitle } from '@/components/student-app/student-ui';
import { LessonIcon, minutesFor } from '@/components/student-app/lesson-meta';
import styles from '@/components/student-app/teen.module.css';
import { loadSmpProgress } from '@/lib/learning/smp-server';
import { smpLessonById, smpLessons } from '@/lib/learning/smp-content';
import { authedClient } from '@/lib/protection/rpc';

export const dynamic = 'force-dynamic';

export default async function Lesson({ params }: { params: Promise<{ id: string }> }) {
  const lesson = smpLessonById((await params).id);
  if (!lesson) notFound();
  const progress = await loadSmpProgress(await authedClient(false));
  const done = new Set(progress?.completed_quizzes ?? []);
  // Suggest the next unfinished lesson after this one (wrapping around).
  const at = smpLessons.findIndex((l) => l.id === lesson.id);
  const following = [...smpLessons.slice(at + 1), ...smpLessons.slice(0, at)].find((l) => !done.has(l.id)) ?? null;
  return (
    <>
      <StudentTitle title={lesson.subject} back="/smp/app/belajar" />
      <section className={styles.lessonHero} aria-labelledby="judul">
        <LessonIcon id={lesson.id} large />
        <div>
          <h2 id="judul" style={{ margin: 0, fontSize: 17 }}>{lesson.title}</h2>
          <p>{lesson.summary}</p>
          <div className={styles.meta}>
            {done.has(lesson.id) ? <span className={styles.done}><Check size={12} aria-hidden="true" /> Selesai</span> : <span className={styles.xp}>+10 XP jika semua benar</span>}
            <span className={styles.time}>{lesson.questions.length} soal · ±{minutesFor(lesson.questions.length)} menit</span>
          </div>
        </div>
      </section>
      <section className={styles.section} aria-labelledby="materi">
        <h2 id="materi">Materi</h2>
        <ol className={styles.points}>{lesson.material.map((paragraph) => <li key={paragraph}>{paragraph}</li>)}</ol>
      </section>
      <LessonQuiz lesson={lesson} next={following ? { id: following.id, title: following.subject } : null} base="/smp/app/belajar" submit={submitSmpQuiz} rewards />
    </>
  );
}
