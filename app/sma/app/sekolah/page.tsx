import { SchoolHub } from '@/components/student-app/school-hub';
import { authedClient } from '@/lib/protection/rpc';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Sekolahku — SAVORA' };

export default async function SchoolPage({ searchParams }: { searchParams: Promise<{ pesan?: string }> }) {
  const { pesan } = await searchParams;
  return <SchoolHub client={await authedClient(false)} level="sma" pesan={pesan} />;
}
