import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Welcome } from '@/components/auth/login-screen';
import { readSession } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'SAVORA App', description: 'Teman belajar yang seru, ruang tumbuh yang aman. Satu akun untuk SD, SMP, dan SMA.' };

// SAVORA App (installed PWA start screen): students only. A valid session goes straight to its home
// (staff accounts land in their Portal dashboard); everyone else sees the welcome screen.
export default async function StudentApp({ searchParams }: { searchParams: Promise<{ galat?: string; keluar?: string; info?: string }> }) {
  const session = await readSession();
  if (session.signedIn) redirect(session.destination);
  const { galat, keluar, info } = await searchParams;
  return <Welcome error={galat} info={keluar === '1' ? 'keluar' : info} />;
}
