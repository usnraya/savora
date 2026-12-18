import { notFound, redirect } from 'next/navigation';
import { SchoolSection, schoolSections } from '@/components/school/school-section';

export const dynamic = 'force-dynamic';

// Older menu entries that used to show sample data now open the real page that does the job.
const moved: Record<string, string> = {
  verifikasi: '/sekolah/akun-siswa',
  pelajar: '/sekolah/akun-siswa',
  edukasi: '/sekolah/akun-siswa/fitur',
  tim: '/sekolah/akun-siswa/staf',
  pengaturan: '/sekolah/akun-siswa/kebijakan',
  analitik: '/sekolah/dashboard',
  audit: '/sekolah/dashboard',
};

export default async function Section({ params }: { params: Promise<{ role: string; section: string }> }) {
  const { role, section } = await params;
  if (role !== 'sekolah') notFound();
  if (section in moved) redirect(moved[section]);
  if (!(schoolSections as readonly string[]).includes(section)) notFound();
  return <SchoolSection section={section} />;
}
