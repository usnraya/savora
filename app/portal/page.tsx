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

const nextPages = {
  'gabung-staf': 'Masuk dulu dengan akun institusimu, lalu masukkan kode staf dari admin sekolah.',
  'daftar-sekolah': 'Masuk dulu dengan akun institusimu, lalu isi pendaftaran sekolah.',
} as const;

// SAVORA Portal door. Staff go to their workspace; a page asked for with ?lanjut= opens after sign-in.
// A student session stays here (with a sign-out button) instead of being sent back to the App.
// The workspace layouts and pages re-check roles on the server.
export default async function PortalPage({ searchParams }: { searchParams: Promise<{ galat?: string; keluar?: string; lanjut?: string }> }) {
  const { galat, keluar, lanjut } = await searchParams;
  const next = lanjut && Object.hasOwn(nextPages, lanjut) ? (lanjut as keyof typeof nextPages) : null;
  const session = await readSession();
  const student = session.signedIn && session.roles.some((role) => role.startsWith('student_'));
  if (session.signedIn && !student && keluar !== '1') redirect(next ? `/${next}` : session.destination);
  const message = galat ? portalErrors[galat] ?? portalErrors.masuk : null;
  const notice = keluar === '1' ? 'Kamu sudah keluar.' : next ? nextPages[next] : null;
  return <PortalEntry message={message} notice={notice} next={next} studentSignedIn={student} />;
}
