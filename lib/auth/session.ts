import 'server-only';

import { createSupabaseClient } from '../supabase/server';
import { roles as knownRoles } from './authorize';
import { destinationFor, parseStudentState, type StudentState } from './destination';

export type SessionView =
  | { signedIn: false }
  | { signedIn: true; roles: string[]; state: StudentState; destination: string };

// Reads the caller's own session, roles and student status. Fails closed to "signed out".
export async function readSession(): Promise<SessionView> {
  try {
    const client = await createSupabaseClient(false);
    if (!client) return { signedIn: false };
    const { data, error } = await client.auth.getUser();
    if (error || !data.user) return { signedIn: false };
    const [roleResult, statusResult] = await Promise.all([
      client.rpc('my_experience_roles'),
      client.rpc('my_student_status'),
    ]);
    const roles = !roleResult.error && Array.isArray(roleResult.data)
      ? roleResult.data.filter((role: unknown): role is string => typeof role === 'string' && (knownRoles as readonly string[]).includes(role))
      : [];
    // A classroom session that is over counts as signed out; the proxy clears its cookies.
    if (!statusResult.error && (statusResult.data as { state?: unknown } | null)?.state === 'session_expired') return { signedIn: false };
    // Before migration 11 is applied my_student_status does not exist: treat as a legacy account.
    const state = statusResult.error ? 'legacy' : parseStudentState(statusResult.data);
    return { signedIn: true, roles, state, destination: destinationFor(roles, state) };
  } catch {
    return { signedIn: false };
  }
}
