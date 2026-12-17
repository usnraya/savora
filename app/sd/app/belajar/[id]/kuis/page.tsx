import { notFound } from 'next/navigation';
import { AppHeader } from '@/components/student-app/ui';
import { SdQuiz } from '@/components/student-app/sd-quiz';
import type { QuizId } from '@/lib/learning/content';
import { sdLessons } from '@/lib/learning/sd-lessons';
import { loadPlan } from '@/lib/learning/server';
import styles from '@/components/student-app/app.module.css';
import { OtherGrade } from '@/components/student-app/other-grade';

export default async function LessonQuiz({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!Object.hasOwn(sdLessons, id)) notFound();
  const lesson = sdLessons[id as QuizId];
  if (!(await loadPlan()).quizzes.includes(lesson.id)) return <OtherGrade />;
  return (
    <>
      <AppHeader title={`Kuis ${lesson.subject}`} back={`/sd/app/belajar/${lesson.id}`} />
      {lesson.quizIntro && (
        <section className={styles.quizIntro} aria-label="Bacaan untuk kuis">
          <strong>{lesson.quizIntro.title}</strong>
          <p>{lesson.quizIntro.text}</p>
        </section>
      )}
      <SdQuiz questions={lesson.questions} saveAs={lesson.id} backHref="/sd/app/belajar" backLabel="Pilih pelajaran lain" />
    </>
  );
}
