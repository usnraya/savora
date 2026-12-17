import { notFound } from 'next/navigation';
import { LessonQuiz } from '@/components/student-app/lesson-quiz';
import { submitSmpQuiz } from '@/app/smp/app/progres/actions';
import { LessonView } from '@/components/student-app/lesson-view';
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
      <LessonView app="Connect" back="/smp/app/belajar" lesson={lesson} done={done.has(lesson.id)} rewards />
      <LessonQuiz lesson={lesson} next={following ? { id: following.id, title: following.subject } : null} base="/smp/app/belajar" submit={submitSmpQuiz} rewards />
    </>
  );
}
