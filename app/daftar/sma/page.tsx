import { redirect } from 'next/navigation';

// Older link: sign-up is one screen for every level now.
export default async function Page({ searchParams }: { searchParams: Promise<{ galat?: string }> }) {
  const { galat } = await searchParams;
  redirect(galat ? `/daftar?jenjang=sma&galat=${encodeURIComponent(galat)}` : '/daftar?jenjang=sma');
}
