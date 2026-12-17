import { notFound } from 'next/navigation';
import { LessonView } from '@/components/student-app/lesson-view';
import { smaLessonById } from '@/lib/learning/sma-content';
import { loadSmaDone } from '@/lib/learning/sma-server';
import { authedClient } from '@/lib/protection/rpc';

export const dynamic = 'force-dynamic';

// Material only. Practice has its own screen at ./latihan.
export default async function Lesson({ params }: { params: Promise<{ id: string }> }) {
  const lesson = smaLessonById((await params).id);
  if (!lesson) notFound();
  const done = await loadSmaDone(await authedClient(false));
  return <LessonView app="Rise" back="/sma/app/belajar" lesson={lesson} done={done.has(lesson.id)} rewards={false} />;
}
