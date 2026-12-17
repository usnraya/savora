import 'server-only';

import type { SupabaseClient } from '@supabase/supabase-js';
import type { InboxArea } from './inbox';

// Opening an area marks its news as seen. Failures are ignored: badges are a convenience,
// never a reason to block the page.
export async function markSeen(supabase: SupabaseClient, area: InboxArea): Promise<void> {
  try { await supabase.rpc('mark_seen', { p_area: area }); } catch { /* ignore */ }
}
