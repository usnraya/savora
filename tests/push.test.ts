import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { pushMessage, subscriptionSchema } from '../lib/push/subscription';

const migration = readFileSync('supabase/migrations/20261217000031_push_notifications.sql', 'utf8');
const worker = readFileSync('public/sw.js', 'utf8');
const valid = {
  endpoint: 'https://fcm.googleapis.com/fcm/send/abc123',
  keys: { p256dh: 'B'.repeat(87), auth: 'a1B2c3D4e5F6g7H8i9J0kw' },
};

describe('push subscription input', () => {
  it('accepts a browser subscription', () => {
    expect(subscriptionSchema.safeParse(valid).success).toBe(true);
  });
  it('refuses http endpoints, odd keys and missing parts', () => {
    expect(subscriptionSchema.safeParse({ ...valid, endpoint: 'http://push.example/x' }).success).toBe(false);
    expect(subscriptionSchema.safeParse({ ...valid, endpoint: 'javascript:alert(1)' }).success).toBe(false);
    expect(subscriptionSchema.safeParse({ ...valid, keys: { ...valid.keys, auth: 'short' } }).success).toBe(false);
    expect(subscriptionSchema.safeParse({ ...valid, keys: { ...valid.keys, p256dh: `${'B'.repeat(60)}<script>` } }).success).toBe(false);
    expect(subscriptionSchema.safeParse({ endpoint: valid.endpoint }).success).toBe(false);
  });
});

describe('push message', () => {
  it('is generic and opens Kabar inside the app', () => {
    expect(pushMessage.url).toBe('/app/kabar');
    expect(pushMessage.body).not.toMatch(/cerita|laporan|jawaban|\{|\$/i);
    expect(pushMessage.title).toBe('SAVORA');
  });
});

describe('migration 31', () => {
  it('queues from the same sources as Kabar', () => {
    for (const table of ['public.stories', 'private.story_supports', 'private.story_responses', 'private.study_posts', 'private.study_replies', 'private.case_student_updates']) {
      expect(migration).toMatch(new RegExp(`create trigger \\w+ after [\\w ,]+ on ${table.replace('.', '\\.')}`));
    }
  });
  it('never reads story, report or reply text for a notification', () => {
    expect(migration).not.toMatch(/\.body\b|description|detail/);
  });
  it('lets only the service role take the queue, and students manage only their own devices', () => {
    expect(migration).toMatch(/grant execute on function public\.svc_take_push_batch\(integer\), public\.svc_drop_push_subscription\(text\) to service_role;/);
    expect(migration).not.toMatch(/svc_take_push_batch\(integer\)[^;]*to authenticated/);
    expect(migration).toMatch(/where s\.user_id = v_uid and \(p_all or s\.endpoint = p_endpoint or s\.id = p_id\)/);
    expect(migration).toMatch(/save_push_subscription[\s\S]*?private\.require_role\('student'\)/);
    expect(migration).toMatch(/revoke all on private\.push_subscriptions from public, anon, authenticated;/);
  });
});

describe('service worker', () => {
  it('shows a notification and only opens same-site paths', () => {
    expect(worker).toMatch(/addEventListener\('push'/);
    expect(worker).toMatch(/addEventListener\('notificationclick'/);
    expect(worker).toMatch(/data\.url\.startsWith\('\/'\) && !data\.url\.startsWith\('\/\/'\)/);
  });
});

describe('notification target', () => {
  const page = readFileSync('app/app/kabar/page.tsx', 'utf8');
  it('opens the own Kabar for SD, SMP and SMA students', () => {
    for (const level of ['sd', 'smp', 'sma']) expect(page).toContain(`redirect('/${level}/app/kabar')`);
  });
  it('lets SD Kabar show only report and school news', () => {
    expect(readFileSync('app/sd/app/kabar/page.tsx', 'utf8')).toMatch(/events\.filter\(\(e\) => e\.area === 'lapor' \|\| e\.area === 'sekolah'\)/);
  });
});
