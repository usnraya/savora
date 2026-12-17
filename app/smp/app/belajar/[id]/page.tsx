import { notFound } from 'next/navigation';
import { LessonView } from '@/components/student-app/lesson-view';
import { loadSmpProgress } from '@/lib/learning/smp-server';
import { smpLessonById } from '@/lib/learning/smp-content';
import { authedClient } from '@/lib/protection/rpc';

export const dynamic = 'force-dynamic';

// Material only. Practice has its own screen at ./latihan.
export default async function Lesson({ params }: { params: Promise<{ id: string }> }) {
  const lesson = smpLessonById((await params).id);
  if (!lesson) notFound();
  const progress = await loadSmpProgress(await authedClient(false));
  const done = new Set(progress?.completed_quizzes ?? []);
  return <LessonView app="Connect" back="/smp/app/belajar" lesson={lesson} done={done.has(lesson.id)} rewards />;
}
