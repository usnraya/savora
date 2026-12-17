import { notFound } from 'next/navigation';
import { ProtectSection } from '@/components/government/protect-section';
const sections = ['monitoring', 'koordinasi', 'sekolah', 'lembaga', 'analitik', 'pemetaan', 'program', 'laporan', 'tim', 'audit', 'keamanan', 'pengaturan'];
export const dynamic = 'force-dynamic';
export default async function Section({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  if (!sections.includes(section)) notFound();
  return <ProtectSection section={section} />;
}
