import { notFound } from 'next/navigation';
import { LessonQuiz } from '@/components/student-app/lesson-quiz';
import { LessonView } from '@/components/student-app/lesson-view';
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
      <LessonView app="Rise" back="/sma/app/belajar" lesson={lesson} done={done.has(lesson.id)} rewards={false} />
      <LessonQuiz lesson={lesson} next={following ? { id: following.id, title: following.subject } : null} base="/sma/app/belajar" submit={submitSmaQuiz} rewards={false} />
    </>
  );
}
