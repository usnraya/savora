import { requireStudent } from '@/lib/auth/student-gate';
import { StudentShell } from '@/components/student-app/student-shell';

export const dynamic = 'force-dynamic';

export default async function SmaAppLayout({ children }: { children: React.ReactNode }) {
  await requireStudent('sma');
  return <StudentShell type="sma">{children}</StudentShell>;
}
