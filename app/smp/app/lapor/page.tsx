import { ReportView } from '@/components/student-app/views/report';

export const dynamic = 'force-dynamic';

export default function Page({ searchParams }: { searchParams: Promise<{ pesan?: string; topik?: string; cerita?: string }> }) {
  return <ReportView type="smp" searchParams={searchParams} />;
}
