import { SafeSpaceView } from '@/components/student-app/views/safe-space';

export const dynamic = 'force-dynamic';

export default function Page({ searchParams }: { searchParams: Promise<{ pesan?: string; topik?: string; cerita?: string }> }) {
  return <SafeSpaceView type="sma" searchParams={searchParams} />;
}
