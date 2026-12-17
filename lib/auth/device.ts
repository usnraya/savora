import 'server-only';

import { randomBytes } from 'node:crypto';
import { cookies } from 'next/headers';
import { cookieBase } from './signed-cookie';
import { sha256Hex } from './secrets';

// Registered-device proof: a random token in an HttpOnly cookie, stored server-side only as a
// hash and bound to specific accounts. Not localStorage, not readable by page scripts.
export const deviceCookie = 'savora_perangkat';
const maxAge = 400 * 24 * 60 * 60;
const tokenPattern = /^[A-Za-z0-9_-]{43}$/;

export async function currentDeviceHash(): Promise<string | null> {
  const token = (await cookies()).get(deviceCookie)?.value;
  return token && tokenPattern.test(token) ? sha256Hex(token) : null;
}

// Reuses this browser's token (siblings on one family phone share it) or creates a new one.
export async function ensureDeviceHash(): Promise<string> {
  const jar = await cookies();
  let token = jar.get(deviceCookie)?.value;
  if (!token || !tokenPattern.test(token)) token = randomBytes(32).toString('base64url');
  jar.set(deviceCookie, token, { ...cookieBase, maxAge });
  return sha256Hex(token);
}

export function deviceLabel(userAgent: string | null) {
  const ua = userAgent ?? '';
  const os = /android/i.test(ua) ? 'Android' : /iphone|ipad/i.test(ua) ? 'iPhone/iPad' : /windows/i.test(ua) ? 'Windows'
    : /mac os/i.test(ua) ? 'Mac' : /cros/i.test(ua) ? 'Chromebook' : /linux/i.test(ua) ? 'Linux' : 'Perangkat';
  const browser = /edg\//i.test(ua) ? 'Edge' : /chrome\//i.test(ua) ? 'Chrome' : /firefox\//i.test(ua) ? 'Firefox'
    : /safari\//i.test(ua) ? 'Safari' : 'peramban';
  return `${os} · ${browser}`;
}
