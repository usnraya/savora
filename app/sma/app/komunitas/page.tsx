import { StudyView } from '@/components/student-app/views/study';

export const dynamic = 'force-dynamic';

export default function Page({ searchParams }: { searchParams: Promise<{ pesan?: string; topik?: string; cerita?: string }> }) {
  return <StudyView type="sma" searchParams={searchParams} />;
}
