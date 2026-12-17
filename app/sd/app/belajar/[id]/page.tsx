import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Lightbulb, Play } from 'lucide-react';
import { LessonIcon } from '@/components/student-app/lesson-icon';
import { AppHeader } from '@/components/student-app/ui';
import { OtherGrade } from '@/components/student-app/other-grade';
import styles from '@/components/student-app/app.module.css';
import type { QuizId } from '@/lib/learning/content';
import { sdLessons } from '@/lib/learning/sd-lessons';
import { loadPlan, loadProgress } from '@/lib/learning/server';
import { authedClient } from '@/lib/protection/rpc';

export default async function Lesson({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!Object.hasOwn(sdLessons, id)) notFound();
  const lesson = sdLessons[id as QuizId];
  const [progress, plan] = await Promise.all([authedClient(false).then(loadProgress), loadPlan()]);
  if (!plan.quizzes.includes(lesson.id)) return <OtherGrade />;
  const done = progress?.completed_quizzes.includes(lesson.id) ?? false;

  return (
    <>
      <AppHeader title={lesson.subject} back="/sd/app/belajar" />
      <section className={`${styles.lessonHero} ${styles[lesson.tone]}`} aria-labelledby="judul">
        <span className={styles.bubble}><LessonIcon lesson={lesson} size={58} /></span>
        <div>
          <p className={styles.heroKicker}>{plan.grade ? `MATERI KELAS ${plan.grade}` : 'MATERI BELAJAR'}</p>
          <h2 id="judul">{lesson.title}</h2>
          <p>{lesson.lead}</p>
          <span className={done ? `${styles.pill} ${styles.pillDone}` : styles.pill}>{done ? 'Selesai · 10 XP sudah didapat' : `${lesson.questions.length} soal · 10 XP`}</span>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="pelajari">
        <h2 id="pelajari">Yuk, pelajari dulu</h2>
        <ol className={styles.steps}>
          {lesson.cards.map((card, i) => (
            <li key={card.title}>
              <span className={styles.stepNo} aria-hidden="true">{i + 1}</span>
              <span><strong>{card.title}</strong>{card.text}</span>
            </li>
          ))}
        </ol>
        {lesson.example && (
          <div className={styles.example}>
            <strong>{lesson.example.title}</strong>
            <p>{lesson.example.text}</p>
          </div>
        )}
        <p className={styles.remember}><Lightbulb size={22} aria-hidden="true" /><span><strong>Ingat ya!</strong> {lesson.remember}</span></p>
      </section>

      <div className={styles.startBar}>
        <Link href={`/sd/app/belajar/${lesson.id}/kuis`} className={`${styles.btn} ${styles.btnBlock}`}><Play size={20} aria-hidden="true" /> {done ? 'Main kuis lagi' : 'Mulai kuis'}</Link>
      </div>
      <p className={styles.notice}>Semua contoh di sini fiktif. XP diberikan sekali per latihan jika semua jawaban benar.</p>
    </>
  );
}

