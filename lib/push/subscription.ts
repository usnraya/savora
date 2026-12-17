import { z } from 'zod';

// A browser PushSubscription as sent by the Profil switch. Checked here and again in the database.
const base64url = /^[A-Za-z0-9_-]+=*$/;
export const subscriptionSchema = z.object({
  endpoint: z.string().max(1000).url().refine((v) => v.startsWith('https://'), 'https only'),
  keys: z.object({
    p256dh: z.string().min(40).max(200).regex(base64url),
    auth: z.string().min(10).max(100).regex(base64url),
  }),
});
export type SubscriptionInput = z.infer<typeof subscriptionSchema>;

// Every notification is the same short, generic text: no story, report, topic or name, because it can
// appear on a locked or shared screen. Tapping it opens Kabar, which needs the student's own session.
export const pushMessage = {
  title: 'SAVORA',
  body: 'Ada kabar baru untukmu. Buka SAVORA untuk melihatnya.',
  url: '/app/kabar',
  tag: 'savora-kabar',
} as const;

export const pushCookie = 'savora_push';
