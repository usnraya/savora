import { notFound } from 'next/navigation';
import { LessonQuiz } from '@/components/student-app/lesson-quiz';
import { OtherGrade } from '@/components/student-app/other-grade';
import { submitSdPractice } from '@/app/sd/progres/actions';
import type { QuizId } from '@/lib/learning/content';
import { sdLessons, specialOrder, subjectOrder } from '@/lib/learning/sd-lessons';
import { loadPlan, loadProgress } from '@/lib/learning/server';
import { authedClient } from '@/lib/protection/rpc';

// Same practice screen as SMP and SMA (one question at a time, instant feedback, result card).
export default async function LessonQuizPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!Object.hasOwn(sdLessons, id)) notFound();
  const lesson = sdLessons[id as QuizId];
  const [progress, plan] = await Promise.all([authedClient(false).then(loadProgress), loadPlan()]);
  if (!plan.quizzes.includes(lesson.id)) return <OtherGrade />;
  const done = new Set(progress?.completed_quizzes ?? []);
  const order = [...subjectOrder, ...specialOrder].filter((q) => plan.quizzes.includes(q));
  const at = order.indexOf(lesson.id);
  const following = [...order.slice(at + 1), ...order.slice(0, at)].find((q) => !done.has(q));
  return (
    <LessonQuiz app="SD" lesson={lesson} intro={lesson.quizIntro} title={lesson.subject}
      next={following ? { id: following, title: sdLessons[following].subject } : null}
      base="/sd/app/belajar" submit={submitSdPractice} rewards />
  );
}
