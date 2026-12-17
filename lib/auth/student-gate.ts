import { redirect } from 'next/navigation';
import { requireRole } from './authorize';
import { readSession } from './session';

type Level = 'sd' | 'smp' | 'sma';

// Student App gate. Signed out (for example opening a saved link or the installed app later):
// go to this level's sign-in page. Signed in with another role: access denied.
// The role is still re-checked by the database on every page and action.
export async function requireStudent(level: Level): Promise<void> {
  try {
    await requireRole(`student_${level}`);
    return;
  } catch {
    // fall through
  }
  const { signedIn } = await readSession();
  redirect(signedIn ? '/akses-ditolak' : `/masuk?jenjang=${level}`);
}
