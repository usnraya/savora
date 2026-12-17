import { timingSafeEqual } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { cookies } from 'next/headers';
import { appOrigin, exchangeCode, googleConfig, verifyIdToken } from '@/lib/auth/google';
import { authSecret, cookieBase, unseal } from '@/lib/auth/signed-cookie';
import { writeGuardian } from '@/lib/auth/guardian';
import { startStudentSession, writeActivation } from '@/lib/auth/student-session';
import { isReverified, reverifyCookie, reverifyTtl, reverifyValue } from '@/lib/auth/reverify';
import { createAdminClient } from '@/lib/supabase/admin';
import { createSupabaseClient } from '@/lib/supabase/server';
import { randomUUID } from 'node:crypto';
import type { GoogleIdentity } from '@/lib/auth/google';

export const dynamic = 'force-dynamic';

function same(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

function go(request: NextRequest, path: string) {
  const response = NextResponse.redirect(new URL(path, request.url), 303);
  response.cookies.set('savora_oidc', '', { ...cookieBase, maxAge: 0 });
  response.headers.set('Cache-Control', 'no-store');
  return response;
}

type Transaction = { state: string; nonce: string; verifier: string; purpose?: string; account?: string; level?: 'smp' | 'sma'; next?: 'daftar' | 'kelola' };
const linkReasons = new Set(['personal_google_not_allowed', 'domain_not_allowed', 'email_mismatch', 'method_not_allowed',
  'consent_pending', 'membership_unavailable', 'identity_already_linked']);

// Profile purposes: the browser must still be signed in as the account that started the round trip.
// Nothing here opens a new session.
async function profileStep(request: NextRequest, tx: Transaction, identity: GoogleIdentity) {
  const admin = createAdminClient();
  const client = await createSupabaseClient(false);
  const user = client ? (await client.auth.getUser()).data.user : null;
  if (!admin || !user || !tx.account || user.id !== tx.account) return go(request, '/profil/masuk?galat=verifikasi');

  if (tx.purpose === 'verifikasi') {
    const own = await admin.rpc('svc_google_belongs_to', { p_account: user.id, p_issuer: identity.issuer, p_subject: identity.subject });
    const value = own.data === true ? reverifyValue(user.id) : null;
    if (own.error || !value) return go(request, '/profil/masuk?galat=verifikasi');
    const response = go(request, '/profil/masuk?info=terverifikasi');
    response.cookies.set(reverifyCookie, value, { ...cookieBase, maxAge: reverifyTtl });
    return response;
  }

  if (!(await isReverified(user.id))) return go(request, '/profil/masuk?galat=verifikasi');
  const linked = await admin.rpc('svc_link_google', {
    p_account: user.id, p_issuer: identity.issuer, p_subject: identity.subject, p_google_kind: identity.kind,
    p_email: identity.email, p_email_verified: identity.emailVerified, p_hosted_domain: identity.hostedDomain,
  });
  const result = (linked.data ?? {}) as { ok?: boolean; reason?: string };
  if (linked.error || !result.ok) {
    const reason = result.reason && linkReasons.has(result.reason) ? result.reason : 'gagal';
    return go(request, `/profil/masuk?galat=${reason}`);
  }
  return go(request, '/profil/masuk?info=tertaut');
}

export async function GET(request: NextRequest) {
  const config = googleConfig();
  const secret = authSecret();
  const admin = createAdminClient();
  if (!config || !secret || !admin) return go(request, '/masuk?galat=google-belum-aktif');

  const params = request.nextUrl.searchParams;
  const tx = unseal<Transaction>((await cookies()).get('savora_oidc')?.value, secret);
  const fromProfile = tx?.purpose === 'tautkan' || tx?.purpose === 'verifikasi';
  const level = tx?.level === 'smp' || tx?.level === 'sma' ? tx.level : null;
  const guardianNext = tx?.purpose === 'wali' ? (tx.next === 'kelola' ? '/wali' : '/daftar/sd') : null;
  const back = guardianNext ? `${guardianNext}?` : fromProfile ? '/profil/masuk?' : level ? `/masuk?jenjang=${level}&` : '/masuk?';
  if (params.get('error')) return go(request, `${back}galat=google-batal`);
  const state = params.get('state');
  const code = params.get('code');
  // Missing or mismatched transaction: expired, replayed, or started elsewhere.
  if (!tx || !state || !code || !same(state, tx.state)) return go(request, `${back}galat=sesi-habis`);

  let identity;
  try {
    const redirectUri = `${appOrigin(request.nextUrl.origin)}/auth/google/callback`;
    const idToken = await exchangeCode(config, redirectUri, code, tx.verifier);
    identity = await verifyIdToken(idToken, { clientId: config.clientId, nonce: tx.nonce });
  } catch {
    return go(request, `${back}galat=google-gagal`);
  }
  if (fromProfile) return profileStep(request, tx, identity);
  // Parent or guardian: a short guardian cookie only. Never a student session, never an activation.
  if (guardianNext) {
    if (!identity.emailVerified) return go(request, `${back}galat=email_unverified`);
    return go(request, (await writeGuardian(identity)) ? guardianNext : `${back}galat=gagal`);
  }
  const backTo = (galat: string) => go(request, `${back}galat=${galat}`);

  const resolved = await admin.rpc('svc_resolve_google_identity', { p_issuer: identity.issuer, p_subject: identity.subject });
  if (resolved.error || !resolved.data) return backTo('google-gagal');
  const result = resolved.data as { linked?: boolean; account_id?: string | null; status?: { state?: string } };

  if (result.linked) {
    // Linked identity: never ask for a first-time code again. Access is decided by status.
    if (!result.account_id || result.status?.state === 'suspended') return backTo('akun-nonaktif');
    return go(request, (await startStudentSession(result.account_id)) ? '/app' : `${back}galat=google-gagal`);
  }

  // Not linked: only a short activation session. No account is created here.
  await writeActivation({ ...identity, id: randomUUID() });
  // From the SMP or SMA page: straight to the short self sign-up (grade and city), no code screen.
  return go(request, level ? `/daftar/${level}` : '/aktivasi/google');
}
