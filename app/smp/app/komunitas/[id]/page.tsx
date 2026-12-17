import { StudyPostView } from '@/components/student-app/views/study-post';

export const dynamic = 'force-dynamic';

export default function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ pesan?: string; topik?: string; cerita?: string }> }) {
  return <StudyPostView type="smp" params={params} searchParams={searchParams} />;
}
