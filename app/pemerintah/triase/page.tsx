import { ProtectTriage } from '@/components/government/protect-triage';

export const dynamic = 'force-dynamic';

export default async function Triage({ searchParams }: { searchParams: Promise<{ pesan?: string }> }) {
  return <ProtectTriage pesan={(await searchParams).pesan} />;
}
