import type { Metadata } from 'next';
import { SelfSignup } from '@/components/auth/self-signup';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Daftar siswa SMP — SAVORA' };

export default async function SmpSignupPage({ searchParams }: { searchParams: Promise<{ galat?: string }> }) {
  const { galat } = await searchParams;
  return <SelfSignup level="smp" galat={galat} />;
}
