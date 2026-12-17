import 'server-only';

import { createHmac, timingSafeEqual } from 'node:crypto';

// Small HMAC-signed, expiring payloads for short-lived auth cookies (OIDC transaction and
// activation session). They are HttpOnly and never grant access to student data.
export function authSecret(): string | null {
  const secret = process.env.SAVORA_AUTH_SECRET?.trim();
  return secret && secret.length >= 32 ? secret : null;
}

function mac(secret: string, body: string) {
  return createHmac('sha256', secret).update(body).digest('base64url');
}

export function seal(payload: Record<string, unknown>, ttlSeconds: number, secret: string, now = Date.now()) {
  const body = Buffer.from(JSON.stringify({ ...payload, exp: Math.floor(now / 1000) + ttlSeconds })).toString('base64url');
  return `${body}.${mac(secret, body)}`;
}

export function unseal<T extends Record<string, unknown>>(value: string | undefined, secret: string, now = Date.now()): (T & { exp: number }) | null {
  if (!value) return null;
  const [body, signature, extra] = value.split('.');
  if (!body || !signature || extra !== undefined) return null;
  const expected = Buffer.from(mac(secret, body));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const data = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!data || typeof data !== 'object' || typeof data.exp !== 'number' || data.exp <= Math.floor(now / 1000)) return null;
    return data;
  } catch {
    return null;
  }
}

export const cookieBase = {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
  path: '/',
};
