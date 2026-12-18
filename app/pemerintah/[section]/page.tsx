import { notFound, redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

// The former placeholder modules had no data behind them. Old links open the page that does the job.
const moved: Record<string, string> = {
  monitoring: '/pemerintah/kasus', koordinasi: '/pemerintah/kasus', sekolah: '/pemerintah/kasus', lembaga: '/pemerintah/kasus',
  analitik: '/pemerintah/dashboard', pemetaan: '/pemerintah/dashboard', program: '/pemerintah/dashboard', laporan: '/pemerintah/dashboard',
  tim: '/pemerintah/dashboard', audit: '/pemerintah/dashboard', keamanan: '/pemerintah/dashboard', pengaturan: '/pemerintah/dashboard',
};

export default async function Section({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  if (Object.hasOwn(moved, section)) redirect(moved[section]);
  notFound();
}
