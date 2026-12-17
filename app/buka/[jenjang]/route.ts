import { redirect } from 'next/navigation';
import { appHome, getApp } from '@/lib/landing/apps';
import { createSupabaseClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

// Launch point for an installed app. Guests go to login; signed-in users go to their app, whose layout
// verifies the trusted role (a user without the right role is sent to /akses-ditolak, never shown data).
export async function GET(_request: Request, { params }: { params: Promise<{ jenjang: string }> }) {
  const app = getApp((await params).jenjang);
  if (!app) return new Response('Not found', { status: 404 });
  let signedIn = false;
  try {
    const supabase = await createSupabaseClient(false);
    const { data, error } = supabase ? await supabase.auth.getUser() : { data: null, error: new Error('unconfigured') };
    signedIn = !error && Boolean(data?.user);
  } catch {
    signedIn = false;
  }
  redirect(signedIn ? appHome[app.id] : `/masuk?next=${encodeURIComponent(`/buka/${app.id}`)}`);
}
