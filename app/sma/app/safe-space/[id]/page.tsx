import { StoryView } from '@/components/student-app/views/story';

export const dynamic = 'force-dynamic';

export default function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ pesan?: string; topik?: string; cerita?: string }> }) {
  return <StoryView type="sma" params={params} searchParams={searchParams} />;
}
