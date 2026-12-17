import { notFound } from 'next/navigation';
import { LessonQuiz } from '@/components/student-app/lesson-quiz';
import { submitSmpQuiz } from '@/app/smp/app/progres/actions';
import { loadSmpProgress } from '@/lib/learning/smp-server';
import { smpLessonById, smpLessons } from '@/lib/learning/smp-content';
import { lessonViews } from '@/lib/learning/lesson-steps';
import { authedClient } from '@/lib/protection/rpc';

export const dynamic = 'force-dynamic';

export default async function Practice({ params }: { params: Promise<{ id: string }> }) {
  const lesson = smpLessonById((await params).id);
  if (!lesson) notFound();
  const progress = await loadSmpProgress(await authedClient(false));
  const done = new Set(progress?.completed_quizzes ?? []);
  // Suggest the next unfinished lesson after this one (wrapping around).
  const at = smpLessons.findIndex((l) => l.id === lesson.id);
  const following = [...smpLessons.slice(at + 1), ...smpLessons.slice(0, at)].find((l) => !done.has(l.id)) ?? null;
  const view = lessonViews[lesson.id];
  return (
    <LessonQuiz app="Connect" lesson={lesson} title={view?.short ?? lesson.subject} display={view?.quiz}
      next={following ? { id: following.id, title: following.subject } : null} base="/smp/app/belajar" submit={submitSmpQuiz} rewards />
  );
}
