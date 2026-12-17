import { StudentShell } from '@/components/student-app/student-shell';
import { requireStudent } from '@/lib/auth/student-gate';
import { loadPlan } from '@/lib/learning/server';

export const dynamic = 'force-dynamic';

// Every request re-checks the trusted role; the data pages below also rely on database functions.
export default async function SdAppLayout({ children }: { children: React.ReactNode }) {
  await requireStudent('sd');
  // Text size and layout follow the grade band; the grade comes from the database.
  const { band } = await loadPlan();
  return <StudentShell type="sd" band={band}>{children}</StudentShell>;
}
