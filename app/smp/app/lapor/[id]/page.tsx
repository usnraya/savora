import { ReportProgressView } from '@/components/student-app/views/report-progress';

export const dynamic = 'force-dynamic';

export default function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ pesan?: string; topik?: string; cerita?: string }> }) {
  return <ReportProgressView type="smp" params={params} searchParams={searchParams} />;
}
