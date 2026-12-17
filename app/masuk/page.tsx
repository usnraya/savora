import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { LoginScreen } from '@/components/auth/login-screen';
import { readSession } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Masuk — SAVORA' };

const launchers = ['/buka/sd', '/buka/smp', '/buka/sma'];

// One sign-in for every level. Older links with ?jenjang= land here too; the level is chosen after.
export default async function MasukPage({ searchParams }: {
  searchParams: Promise<{ galat?: string; info?: string; next?: string; error?: string; untuk?: string }>;
}) {
  const { galat, next, error, info, untuk } = await searchParams;
  // Schools, government and reviewers have their own door.
  if (untuk === 'staf') redirect(galat ? `/portal?galat=${encodeURIComponent(galat)}` : '/portal');
  const session = await readSession();
  if (session.signedIn) redirect(session.destination);
  return <LoginScreen error={galat ?? (error ? 'masuk' : undefined)} info={info}
    next={next && launchers.includes(next) ? next : null} />;
}
