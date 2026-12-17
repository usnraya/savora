'use server';

import { cookies } from 'next/headers';
import { z } from 'zod';
import { authedClient, call } from '@/lib/protection/rpc';
import { cookieBase } from '@/lib/auth/signed-cookie';
import { pushCookie, subscriptionSchema } from '@/lib/push/subscription';

// Turns notifications on for this device. The database checks that the caller is a student.
// The subscription id is kept in an httpOnly cookie so signing out can turn this device off again.
export async function savePush(input: unknown): Promise<{ ok: boolean }> {
  const parsed = subscriptionSchema.safeParse(input);
  if (!parsed.success) return { ok: false };
  const client = await authedClient(true);
  const result = await call<string>(client, 'save_push_subscription', {
    p_endpoint: parsed.data.endpoint, p_p256dh: parsed.data.keys.p256dh, p_auth: parsed.data.keys.auth,
  });
  if (!result.ok || typeof result.data !== 'string') return { ok: false };
  (await cookies()).set(pushCookie, result.data, { ...cookieBase, maxAge: 60 * 60 * 24 * 365 });
  return { ok: true };
}

// Turns notifications off for this device (own subscriptions only).
export async function removePush(endpoint: unknown): Promise<{ ok: boolean }> {
  const parsed = z.string().max(1000).safeParse(endpoint);
  if (!parsed.success) return { ok: false };
  const client = await authedClient(true);
  const result = await call<null>(client, 'delete_push_subscription', { p_endpoint: parsed.data });
  (await cookies()).set(pushCookie, '', { ...cookieBase, maxAge: 0 });
  return { ok: result.ok };
}
