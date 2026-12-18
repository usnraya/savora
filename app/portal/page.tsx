import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { errors } from '@/components/auth/login-screen';
import { PortalEntry } from '@/components/portal/portal-entry';
import { readSession } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'SAVORA Portal', description: 'Portal SAVORA untuk sekolah, pemerintah daerah, dan peninjau independen.' };

const portalErrors: Record<string, string> = {
  ...errors,
  masuk: 'Belum berhasil masuk. Periksa email dan kata sandimu, lalu coba lagi.',
  'coba-nanti': 'Terlalu banyak percobaan masuk. Tunggu sekitar 15 menit, lalu coba lagi.',
};

// SAVORA Portal door. A valid session goes to its own workspace (a student account is sent to its
// App home); the workspace layouts re-check roles on the server.
export default async function PortalPage({ searchParams }: { searchParams: Promise<{ galat?: string; keluar?: string }> }) {
  const { galat, keluar } = await searchParams;
  const session = await readSession();
  // Staff go straight to their workspace. A student session stays on this page instead of being sent
  // back to the App, so a teacher sharing the device can sign out and use the Portal.
  const staff = session.signedIn && session.roles.some((role) => role === 'school' || role === 'government');
  if (staff && keluar !== '1') redirect(session.destination);
  const message = galat ? portalErrors[galat] ?? portalErrors.masuk : null;
  return <PortalEntry message={message} notice={keluar === '1' ? 'Kamu sudah keluar.' : null} studentSignedIn={session.signedIn && !staff} />;
}
