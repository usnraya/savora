import { redirect } from 'next/navigation';
import { requireRole } from '@/lib/auth/authorize';

export const dynamic = 'force-dynamic';

// Home for this level. The role is re-checked here and on every page and action behind it.
export default async function Page() {
  try {
    await requireRole('student_sma');
  } catch {
    redirect('/status');
  }
  redirect('/sma/app');
}
