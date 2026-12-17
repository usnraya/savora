import 'server-only';

import { sendNotification, WebPushError } from 'web-push';
import { createAdminClient } from '@/lib/supabase/admin';
import { pushMessage } from './subscription';

type Device = { user_id: string; endpoint: string; p256dh: string; auth: string };

export function pushConfig() {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim();
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim();
  const subject = process.env.VAPID_SUBJECT?.trim() || 'mailto:demo@savora.invalid';
  if (!publicKey || !privateKey) return null;
  return { publicKey, privateKey, subject };
}

// Sends one generic notification to every device of the students waiting in the outbox.
// Called after actions that can create Kabar events. Never throws: a failed push must not break the action.
export async function flushPush(): Promise<number> {
  const config = pushConfig();
  const admin = createAdminClient();
  if (!config || !admin) return 0;
  let sent = 0;
  try {
    for (let round = 0; round < 4; round += 1) {
      const { data, error } = await admin.rpc('svc_take_push_batch', { p_limit: 50 });
      const devices = (error ? [] : (data ?? [])) as Device[];
      if (devices.length === 0) break;
      const payload = JSON.stringify(pushMessage);
      await Promise.all(devices.map(async (d) => {
        try {
          await sendNotification({ endpoint: d.endpoint, keys: { p256dh: d.p256dh, auth: d.auth } }, payload, {
            vapidDetails: config, TTL: 60 * 60 * 24, urgency: 'normal', topic: pushMessage.tag, timeout: 10_000,
          });
          sent += 1;
        } catch (e) {
          // 404/410: the browser removed this subscription (app uninstalled or permission withdrawn).
          if (e instanceof WebPushError && (e.statusCode === 404 || e.statusCode === 410)) {
            await admin.rpc('svc_drop_push_subscription', { p_endpoint: d.endpoint });
          }
        }
      }));
    }
  } catch {
    // Ignored on purpose; the next action flushes again.
  }
  return sent;
}
