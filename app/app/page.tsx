import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { LevelPicker } from '@/components/auth/level-picker';
import { errors, infos } from '@/components/auth/login-screen';
import { readSession } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'SAVORA App', description: 'Aplikasi SAVORA untuk siswa SD, SMP, dan SMA. Pilih jenjangmu, lalu masuk.' };

// SAVORA App (installed PWA start screen): students only. A valid session goes straight to its home
// (staff accounts land in their Portal dashboard); everyone else picks a school level first.
export default async function StudentApp({ searchParams }: { searchParams: Promise<{ galat?: string; keluar?: string; info?: string }> }) {
  const session = await readSession();
  if (session.signedIn) redirect(session.destination);
  const { galat, keluar, info } = await searchParams;
  const message = galat ? errors[galat] ?? errors.masuk : null;
  const notice = keluar === '1' ? 'Kamu sudah keluar. Sampai jumpa lagi.' : info ? infos[info] ?? null : null;
  return <LevelPicker message={message} notice={notice} />;
}
