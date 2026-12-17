import { notFound } from 'next/navigation';
import { SchoolSection, schoolSections } from '@/components/school/school-section';

export const dynamic = 'force-dynamic';

export default async function Section({ params }: { params: Promise<{ role: string; section: string }> }) {
  const { role, section } = await params;
  if (role !== 'sekolah' || !(schoolSections as readonly string[]).includes(section)) notFound();
  return <SchoolSection section={section} />;
}
