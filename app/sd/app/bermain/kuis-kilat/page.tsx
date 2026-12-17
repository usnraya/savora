import { QuickQuiz } from '@/components/student-app/sd-games';
import { AppHeader } from '@/components/student-app/ui';
import { loadPlan } from '@/lib/learning/server';

export default async function QuickQuizPage() {
  const plan = await loadPlan();
  return (
    <>
      <AppHeader title="Kuis Kilat" back="/sd/app/bermain" />
      <QuickQuiz lessons={plan.quizzes} />
    </>
  );
}
