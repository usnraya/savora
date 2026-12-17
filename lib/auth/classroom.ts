import 'server-only';

import { randomBytes } from 'node:crypto';
import { cookies, headers } from 'next/headers';
import { createAdminClient } from '../supabase/admin';
import { createSupabaseClient } from '../supabase/server';
import { deviceLabel } from './device';
import { sha256Hex } from './secrets';
import { authSecret, cookieBase, seal, unseal } from './signed-cookie';
import { startStudentSession } from './student-session';

// Shared classroom computer: the request is identified by an id plus a random secret kept in this
// browser's HttpOnly cookie (only its hash is stored), so another computer cannot claim it.
export const classroomRequestCookie = 'savora_kelas_minta';
// Expiry of an active classroom session, read by the proxy to sign out on time.
export const classroomExpiryCookie = 'savora_kelas_habis';

export async function requestClassroomSession(accountId: string): Promise<boolean> {
  const admin = createAdminClient();
  const secret = authSecret();
  if (!admin || !secret) return false;
  const token = randomBytes(32).toString('base64url');
  const label = deviceLabel((await headers()).get('user-agent'));
  const { data, error } = await admin.rpc('svc_request_classroom_session', { p_account: accountId, p_secret_hash: sha256Hex(token), p_label: label });
  const result = (data ?? {}) as { ok?: boolean; id?: string };
  if (error || !result.ok || !result.id) return false;
  (await cookies()).set(classroomRequestCookie, seal({ id: result.id, token }, 900, secret), { ...cookieBase, maxAge: 900 });
  return true;
}

export async function readClassroomRequest() {
  const secret = authSecret();
  if (!secret) return null;
  const data = unseal<{ id: string; token: string }>((await cookies()).get(classroomRequestCookie)?.value, secret);
  return data && /^[0-9a-f-]{36}$/.test(data.id) ? { id: data.id, secretHash: sha256Hex(data.token) } : null;
}

export async function classroomStatus(): Promise<{ status: string; pairing?: string } | null> {
  const request = await readClassroomRequest();
  const admin = createAdminClient();
  if (!request || !admin) return null;
  const { data, error } = await admin.rpc('svc_classroom_status', { p_request: request.id, p_secret_hash: request.secretHash });
  return error || !data ? null : (data as { status: string; pairing?: string });
}

// Reads the Supabase session id from the access token (signed by Supabase; we only need the claim).
function sessionIdOf(accessToken: string): string | null {
  try {
    const claims = JSON.parse(Buffer.from(accessToken.split('.')[1], 'base64url').toString('utf8')) as { session_id?: unknown };
    return typeof claims.session_id === 'string' && /^[0-9a-f-]{36}$/.test(claims.session_id) ? claims.session_id : null;
  } catch {
    return null;
  }
}

// Claims an approved request, opens the student session and binds it to the request. If binding
// fails the session is closed again, so an unbound (non-expiring) session never stays open.
export async function claimClassroomSession(): Promise<boolean> {
  const request = await readClassroomRequest();
  const admin = createAdminClient();
  if (!request || !admin) return false;
  const { data, error } = await admin.rpc('svc_claim_classroom_session', { p_request: request.id, p_secret_hash: request.secretHash });
  const claim = (data ?? {}) as { ok?: boolean; account_id?: string; expires_at?: string };
  if (error || !claim.ok || !claim.account_id || !claim.expires_at) return false;
  if (!(await startStudentSession(claim.account_id))) return false;
  const client = await createSupabaseClient();
  const token = client ? (await client.auth.getSession()).data.session?.access_token : undefined;
  const sessionId = token ? sessionIdOf(token) : null;
  const bound = sessionId
    ? await admin.rpc('svc_bind_classroom_session', { p_request: request.id, p_secret_hash: request.secretHash, p_session: sessionId })
    : null;
  const jar = await cookies();
  jar.set(classroomRequestCookie, '', { ...cookieBase, maxAge: 0 });
  if (!bound || bound.error || bound.data !== true) {
    await client?.auth.signOut({ scope: 'local' }).catch(() => undefined);
    return false;
  }
  const expires = new Date(claim.expires_at).getTime();
  jar.set(classroomExpiryCookie, String(expires), { ...cookieBase, maxAge: Math.max(60, Math.ceil((expires - Date.now()) / 1000) + 3600) });
  return true;
}
