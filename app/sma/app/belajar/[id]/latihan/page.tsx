import { notFound } from 'next/navigation';
import { LessonQuiz } from '@/components/student-app/lesson-quiz';
import { smaLessonById, smaLessons } from '@/lib/learning/sma-content';
import { loadSmaDone } from '@/lib/learning/sma-server';
import { lessonViews } from '@/lib/learning/lesson-steps';
import { authedClient } from '@/lib/protection/rpc';
import { submitSmaQuiz } from '../../actions';

export const dynamic = 'force-dynamic';

export default async function Practice({ params }: { params: Promise<{ id: string }> }) {
  const lesson = smaLessonById((await params).id);
  if (!lesson) notFound();
  const done = await loadSmaDone(await authedClient(false));
  // Suggest the next unfinished lesson after this one (wrapping around).
  const at = smaLessons.findIndex((l) => l.id === lesson.id);
  const following = [...smaLessons.slice(at + 1), ...smaLessons.slice(0, at)].find((l) => !done.has(l.id)) ?? null;
  const view = lessonViews[lesson.id];
  return (
    <LessonQuiz app="Rise" lesson={lesson} title={view?.short ?? lesson.subject} display={view?.quiz}
      next={following ? { id: following.id, title: following.subject } : null} base="/sma/app/belajar" submit={submitSmaQuiz} rewards={false} />
  );
}
