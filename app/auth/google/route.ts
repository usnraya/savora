import { NextResponse, type NextRequest } from 'next/server';
import { appOrigin, authorizeUrl, googleConfig, newTransaction } from '@/lib/auth/google';
import { authSecret, cookieBase, seal } from '@/lib/auth/signed-cookie';
import { isReverified } from '@/lib/auth/reverify';
import { activationCookie } from '@/lib/auth/student-session';
import { createSupabaseClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
const transactionCookie = 'savora_oidc';

// Purpose of a Google round trip. Only "masuk" can open a session; the profile purposes are bound
// to the signed-in account and are decided again in the callback. "wali" is a parent or guardian
// (SD sign-up or managing a child's device and PIN): it only ever yields a short guardian cookie.
type Purpose = 'masuk' | 'tautkan' | 'verifikasi' | 'wali';

async function purposeFor(request: NextRequest): Promise<{ purpose: Purpose; account?: string; level?: 'sd' | 'smp' | 'sma'; next?: 'daftar' | 'kelola' } | null> {
  const form = await request.formData().catch(() => null);
  const wanted = form?.get('tujuan');
  if (wanted === 'wali') return { purpose: 'wali', next: form?.get('lanjut') === 'kelola' ? 'kelola' : 'daftar' };
  if (wanted !== 'tautkan' && wanted !== 'verifikasi') {
    // The level page the student came from only picks the next screen; it grants nothing.
    const level = form?.get('jenjang');
    return level === 'sd' || level === 'smp' || level === 'sma' ? { purpose: 'masuk', level } : { purpose: 'masuk' };
  }
  const client = await createSupabaseClient(false);
  const user = client ? (await client.auth.getUser()).data.user : null;
  if (!user) return null;
  // Adding a Google account needs a fresh re-verification first.
  if (wanted === 'tautkan' && !(await isReverified(user.id))) return null;
  return { purpose: wanted, account: user.id };
}

// Starts Google sign-in. "Ganti akun" goes through here too and cancels any activation session.
export async function POST(request: NextRequest) {
  const config = googleConfig();
  const secret = authSecret();
  if (!config || !secret) return NextResponse.redirect(new URL('/masuk?galat=google-belum-aktif', request.url), 303);
  const origin = appOrigin(request.nextUrl.origin);
  // Basic cross-site protection for this state-changing POST.
  const from = request.headers.get('origin');
  if (from && from !== origin && from !== request.nextUrl.origin) return NextResponse.redirect(new URL('/masuk', request.url), 303);

  const intent = await purposeFor(request);
  if (!intent) return NextResponse.redirect(new URL('/profil/masuk?galat=verifikasi', request.url), 303);

  const tx = newTransaction();
  const response = NextResponse.redirect(authorizeUrl(config, `${origin}/auth/google/callback`, tx), 303);
  response.cookies.set(transactionCookie, seal({ state: tx.state, nonce: tx.nonce, verifier: tx.verifier, ...intent }, 600, secret), { ...cookieBase, maxAge: 600 });
  if (intent.purpose === 'masuk') response.cookies.set(activationCookie, '', { ...cookieBase, maxAge: 0 });
  response.headers.set('Cache-Control', 'no-store');
  return response;
}

export function GET(request: NextRequest) {
  return NextResponse.redirect(new URL('/masuk', request.url), 303);
}
