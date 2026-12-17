import { NextResponse } from 'next/server';
import { createSupabaseClient } from '@/lib/supabase/server';
import { noUnread, parseUnread } from '@/lib/student/inbox';

export const dynamic = 'force-dynamic';

// Badge numbers for the signed-in student, as plain JSON. A GET request can be cancelled cleanly
// by the browser when the student moves on, unlike a streamed server action. Identity comes from
// the session cookie only; nothing is read from the request.
export async function GET() {
  const headers = { 'Cache-Control': 'private, no-store' };
  try {
    const client = await createSupabaseClient(false);
    if (!client) return NextResponse.json(noUnread, { headers });
    const { data, error } = await client.rpc('my_unread');
    return NextResponse.json(error ? noUnread : parseUnread(data), { headers });
  } catch {
    return NextResponse.json(noUnread, { headers });
  }
}
