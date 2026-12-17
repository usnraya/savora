import { ProtectCases } from '@/components/government/protect-cases';
export const dynamic = 'force-dynamic';
export default async function Cases({ searchParams }: { searchParams: Promise<{ tab?: string; ref?: string }> }) { return <ProtectCases searchParams={searchParams} />; }
