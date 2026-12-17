import type { Metadata } from 'next';
import { SelfSignup } from '@/components/auth/self-signup';
import { isLevel } from '@/lib/auth/levels';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Daftar — SAVORA' };

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ galat?: string; jenjang?: string; kelas?: string; ubah?: string }> }) {
  const { galat, jenjang, kelas, ubah } = await searchParams;
  return <SelfSignup level={isLevel(jenjang) ? jenjang : null} grade={typeof kelas === 'string' ? kelas : null} change={ubah === '1'} galat={galat} />;
}
