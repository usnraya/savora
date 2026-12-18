import { notFound, redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

// Old module links (cases, referrals, triage and former placeholders) now open the overview,
// including old case detail links such as /pemerintah/kasus/<id>.
const moved = new Set(['kasus', 'triase', 'monitoring', 'koordinasi', 'sekolah', 'lembaga', 'analitik', 'pemetaan', 'program', 'laporan', 'tim', 'audit', 'keamanan', 'pengaturan']);

export default async function Section({ params }: { params: Promise<{ section: string[] }> }) {
  const [first] = (await params).section;
  if (moved.has(first)) redirect('/pemerintah/dashboard');
  notFound();
}
