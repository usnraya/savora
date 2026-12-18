import { ProtectOutreach, type Level } from '@/components/government/protect-outreach';

export const dynamic = 'force-dynamic';

// The shared /pemerintah layout already authorizes the trusted government role; the database checks again.
export default async function Outreach({ searchParams }: { searchParams: Promise<{ jenjang?: string }> }) {
  const { jenjang } = await searchParams;
  const level: Level = jenjang === 'sd' || jenjang === 'sma' ? jenjang : 'smp';
  return <ProtectOutreach level={level} />;
}
