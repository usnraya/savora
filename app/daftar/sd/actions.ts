'use server';

import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { deviceLabel, ensureDeviceHash } from '@/lib/auth/device';
import { clearGuardian, newUsernameCookie, readGuardian } from '@/lib/auth/guardian';
import { hashPin, pinProblem } from '@/lib/auth/pin';
import { cookieBase } from '@/lib/auth/signed-cookie';
import { underSignupLimit } from '@/lib/auth/signup-limit';
import { startStudentSession } from '@/lib/auth/student-session';
import { cities } from '@/lib/regions';
import { createAdminClient } from '@/lib/supabase/admin';

const page = '/daftar/sd';
const reasons = new Set(['email_unverified', 'invalid_grade', 'invalid_city', 'guardian_is_student', 'device_in_use',
  'too_many_children', 'terlalu-sering', 'pin-lemah', 'pin-beda', 'isian']);
function fail(reason: string): never {
  redirect(`${page}?galat=${reasons.has(reason) ? reason : 'gagal'}`);
}
const schema = z.object({
  grade: z.enum(['1', '2', '3', '4', '5', '6']),
  city: z.enum(cities.map((c) => c.code) as [string, ...string[]]),
  setuju: z.literal('ya'),
});

// SD sign-up by a parent or guardian (signed-in with their own Google in the last 15 minutes).
// The child's username is generated (no real names); the PIN is set together; this device is the
// child's device. The guardian cookie ends here so the child's session never carries it.
export async function registerSd(formData: FormData) {
  const guardian = await readGuardian();
  if (!guardian) redirect(page);
  const parsed = schema.safeParse({ grade: formData.get('grade'), city: formData.get('city'), setuju: formData.get('pendamping') });
  if (!parsed.success) fail('isian');
  const pin = formData.get('pin');
  if (typeof pin !== 'string' || pinProblem(pin)) fail('pin-lemah');
  if (pin !== formData.get('pin2')) fail('pin-beda');
  const admin = createAdminClient();
  if (!admin) fail('gagal');
  if (!(await underSignupLimit())) fail('terlalu-sering');

  const { data, error } = await admin.rpc('svc_self_register_sd', {
    p_issuer: guardian.issuer, p_subject: guardian.subject, p_email: guardian.email, p_email_verified: guardian.emailVerified,
    p_grade: Number(parsed.data.grade), p_city: parsed.data.city, p_pin_hash: await hashPin(pin),
    p_device_hash: await ensureDeviceHash(), p_label: deviceLabel((await headers()).get('user-agent')),
  });
  const result = (data ?? {}) as { ok?: boolean; reason?: string; account_id?: string; username?: string };
  if (error || !result.ok || !result.account_id) {
    const reason = error ? 'gagal' : result.reason ?? 'gagal';
    // These Google accounts can never act as a guardian, so sign them out and offer the Google button again.
    if (reason === 'guardian_is_student' || reason === 'email_unverified') await clearGuardian();
    fail(reason);
  }
  await clearGuardian();
  if (!(await startStudentSession(result.account_id))) redirect('/masuk?jenjang=sd&info=aktif');
  // Shown once on the next screen so the parent can write it down.
  if (result.username) (await cookies()).set(newUsernameCookie, result.username, { ...cookieBase, maxAge: 600 });
  redirect('/hubungkan-sekolah?baru=1');
}

export async function leaveGuardian() {
  await clearGuardian();
  redirect(page);
}
