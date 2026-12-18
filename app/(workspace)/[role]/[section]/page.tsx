import { notFound, redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

// Older school menus now open the real page that does the job. Follow-up and referral are tabs of
// Laporan kasus; the sample-data menus were removed.
const moved: Record<string, string> = {
  'tindak-lanjut': '/sekolah/kasus?tab=aktif',
  rujukan: '/sekolah/kasus?tab=rujukan',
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
  notFound();
}
