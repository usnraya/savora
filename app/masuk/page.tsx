import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { LoginScreen } from '@/components/auth/login-screen';
import { readSession } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Masuk — SAVORA' };

const launchers = ['/buka/sd', '/buka/smp', '/buka/sma'];
const levels = ['sd', 'smp', 'sma'] as const;
// An installed app shortcut (/buka/<jenjang>) opens the matching level's sign-in.
const launcherLevel = (next?: string) => levels.find((l) => next === `/buka/${l}`) ?? null;

export default async function MasukPage({ searchParams }: {
  searchParams: Promise<{ galat?: string; keluar?: string; info?: string; next?: string; error?: string; untuk?: string; jenjang?: string }>;
}) {
  const { galat, keluar, next, error, info, untuk, jenjang } = await searchParams;
  // Schools, government and reviewers have their own door.
  if (untuk === 'staf') redirect(galat ? `/portal?galat=${encodeURIComponent(galat)}` : '/portal');
  const level = levels.find((l) => l === jenjang) ?? launcherLevel(next);
  // No level chosen: back to the App start screen, keeping any message.
  if (!level) {
    const query = new URLSearchParams();
    const problem = galat ?? (error ? 'masuk' : undefined);
    if (problem) query.set('galat', problem);
    if (info) query.set('info', info);
    if (keluar === '1') query.set('keluar', '1');
    const rest = query.toString();
    redirect(rest ? `/app?${rest}` : '/app');
  }
  const session = await readSession();
  if (session.signedIn) redirect(session.destination);
  return <LoginScreen error={galat ?? (error ? 'masuk' : undefined)} info={info}
    next={next && launchers.includes(next) ? next : null} level={level} />;
}
