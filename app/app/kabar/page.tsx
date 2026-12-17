import { redirect } from 'next/navigation';
import { readSession } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';

// Target of a tapped notification. The notification never says whose it is, so the signed-in session
// decides: SD, SMP or SMA students go to their own Kabar; anyone else lands on their usual home or sign-in.
export default async function OpenKabar() {
  const session = await readSession();
  if (!session.signedIn) redirect('/app');
  if (session.state !== 'active' && session.state !== 'legacy') redirect(session.destination);
  if (session.roles.includes('student_sma')) redirect('/sma/app/kabar');
  if (session.roles.includes('student_smp')) redirect('/smp/app/kabar');
  if (session.roles.includes('student_sd')) redirect('/sd/app/kabar');
  redirect(session.destination);
}
