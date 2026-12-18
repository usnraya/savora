'use server';

import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { createAdminClient } from '@/lib/supabase/admin';
import { createSupabaseClient } from '@/lib/supabase/server';
import { cookieBase } from '@/lib/auth/signed-cookie';

// One-click sign-in for competition judges into fixed FICTIONAL demo accounts. Only works when
// JURI_TOKEN is set on the server and the link carries the same token; otherwise it is closed.
// ponytail: shared demo accounts, fine for judging; remove JURI_TOKEN after judging to close it.
const accounts = {
  sd: { id: 'f54f1cb2-7ecc-434e-b981-bdf65a18495b', home: '/sd/app' },
  smp: { id: '585ec181-5542-4a2f-828b-18c373de37fa', home: '/smp/app' },
  sma: { id: '3c7916a2-baea-4e09-afcc-06e768f87078', home: '/sma/app' },
  sekolah: { id: 'b0877741-dfaa-4495-929e-13879594a590', home: '/sekolah/dashboard' },
  pemerintah: { id: '58dddec1-b0ef-4f54-821c-a65daffe48a7', home: '/pemerintah/dashboard' },
} as const;
export type JudgeRole = keyof typeof accounts;

export async function validJudgeToken(token: unknown): Promise<boolean> {
  const expected = process.env.JURI_TOKEN ?? '';
  if (expected.length < 16 || typeof token !== 'string') return false;
  const a = Buffer.from(token);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

// RFC 6238 code (SHA-1, 6 digits, 30 s) for the demo Guru BK authenticator key.
function totp(secret: string, now = Date.now()): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = '';
  for (const c of secret.replace(/[\s=]/g, '').toUpperCase()) bits += alphabet.indexOf(c).toString(2).padStart(5, '0');
  const key = Buffer.from((bits.match(/.{8}/g) ?? []).map((b) => parseInt(b, 2)));
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(now / 30_000)));
  const h = createHmac('sha1', key).update(counter).digest();
  const o = h[h.length - 1] & 15;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1_000_000).padStart(6, '0');
}

export async function judgeSignIn(formData: FormData) {
  const token = formData.get('k');
  const role = String(formData.get('peran')) as JudgeRole;
  if (!(await validJudgeToken(token)) || !Object.hasOwn(accounts, role)) redirect('/akses-ditolak');
  const back = `/juri?k=${encodeURIComponent(String(token))}`;
  const admin = createAdminClient();
  const client = await createSupabaseClient();
  if (!admin || !client) redirect(`${back}&galat=1`);

  const user = await admin.auth.admin.getUserById(accounts[role].id);
  const email = user.data.user?.email;
  // One-time token generated and redeemed on the server; never sent anywhere.
  const link = email ? await admin.auth.admin.generateLink({ type: 'magiclink', email }) : null;
  const tokenHash = link?.data?.properties?.hashed_token;
  if (!tokenHash) redirect(`${back}&galat=1`);
  await client.auth.signOut({ scope: 'local' }).catch(() => undefined);
  (await cookies()).set('savora_kelas_habis', '', { ...cookieBase, maxAge: 0 });
  const verified = await client.auth.verifyOtp({ type: 'email', token_hash: tokenHash });
  if (verified.error || verified.data.session?.user.id !== accounts[role].id) redirect(`${back}&galat=1`);

  // Staff MFA: answer the challenge with the demo authenticator key so judges need no app.
  if (role === 'sekolah') {
    const secret = process.env.DEMO_GURU_BK_TOTP_SECRET ?? '';
    const factors = await client.auth.mfa.listFactors();
    const factor = factors.data?.totp?.find((f) => f.status === 'verified');
    const ok = secret && factor ? !(await client.auth.mfa.challengeAndVerify({ factorId: factor.id, code: totp(secret) })).error : false;
    if (!ok) redirect(`${back}&galat=mfa`);
  }
  redirect(accounts[role].home);
}
