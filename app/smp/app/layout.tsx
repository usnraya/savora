import { requireStudent } from '@/lib/auth/student-gate';
import { StudentShell } from '@/components/student-app/student-shell';

export const dynamic = 'force-dynamic';

export default async function SmpAppLayout({ children }: { children: React.ReactNode }) {
  await requireStudent('smp');
  return <StudentShell type="smp">{children}</StudentShell>;
}
