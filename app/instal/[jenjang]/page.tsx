import { notFound, redirect } from 'next/navigation';
import { getApp } from '@/lib/landing/apps';

// Old per-level install pages. SAVORA is now one app for SD, SMP and SMA (/pasang).
// Shortcuts already installed from here keep working through /buka/[jenjang].
export default async function InstallRedirect({ params }: { params: Promise<{ jenjang: string }> }) {
  if (!getApp((await params).jenjang)) notFound();
  redirect('/pasang');
}
