import { redirect } from 'next/navigation';
import { ProtectCases } from '@/components/government/protect-cases';

export const dynamic = 'force-dynamic';
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export default async function Cases({ searchParams }: { searchParams: Promise<{ tab?: string; ref?: string; pesan?: string }> }) {
  const { tab, ref, pesan } = await searchParams;
  // Older links: the detail used to be ?ref=, and triage a tab of this page.
  if (ref && uuid.test(ref)) redirect(`/pemerintah/kasus/${ref}`);
  if (tab === 'unassigned') redirect('/pemerintah/triase');
  return <ProtectCases tab={tab} pesan={pesan} />;
}
