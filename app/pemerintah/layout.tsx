import { redirect } from 'next/navigation';
import { requireRole } from '@/lib/auth/authorize';
import { readSession } from '@/lib/auth/session';
import { ProtectShell } from '@/components/government/protect-shell';

export const dynamic = 'force-dynamic';

export default async function GovernmentLayout({ children }: { children: React.ReactNode }) {
  if (!(await readSession()).signedIn) redirect('/portal');
  try { await requireRole('government'); }
  catch { redirect('/akses-ditolak'); }
  return <ProtectShell>{children}</ProtectShell>;
}
