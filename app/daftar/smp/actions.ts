'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { attemptKey } from '@/lib/auth/secrets';
import { clearActivation, readActivation, startStudentSession } from '@/lib/auth/student-session';
import { cities } from '@/lib/regions';
import { createAdminClient } from '@/lib/supabase/admin';

const page = '/daftar/smp';
const reasons = new Set(['identity_already_linked', 'email_unverified', 'invalid_grade', 'invalid_city', 'terlalu-sering']);
const schema = z.object({
  grade: z.enum(['7', '8', '9']),
  city: z.enum(cities.map((c) => c.code) as [string, ...string[]]),
  setuju: z.literal('on'),
});

function fail(reason: string): never {
  redirect(`${page}?galat=${reasons.has(reason) ? reason : 'gagal'}`);
}

// SMP self sign-up (migration 27). Only a Google identity verified by our server in the last 15 minutes
// (signed activation cookie) can register; grade and city are the only other inputs.
export async function registerSmp(formData: FormData) {
  const activation = await readActivation();
  if (!activation) redirect(page);
  const parsed = schema.safeParse({ grade: formData.get('grade'), city: formData.get('city'), setuju: formData.get('setuju') });
  if (!parsed.success) redirect(`${page}?galat=isian`);
  const admin = createAdminClient();
  if (!admin) fail('gagal');
  const source = (await headers()).get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  const limit = await admin.rpc('svc_note_attempt', { p_key_hash: attemptKey('signup-ip', source), p_kind: 'activation_code', p_window_seconds: 3600, p_max: 10 });
  if (limit.error || limit.data !== true) fail('terlalu-sering');

  const { data, error } = await admin.rpc('svc_self_register_smp', {
    p_issuer: activation.issuer, p_subject: activation.subject, p_google_kind: activation.kind,
    p_email: activation.email, p_email_verified: activation.emailVerified, p_hosted_domain: activation.hostedDomain,
    p_grade: Number(parsed.data.grade), p_city: parsed.data.city,
  });
  const result = (data ?? {}) as { ok?: boolean; reason?: string; account_id?: string };
  if (error || !result.ok || !result.account_id) fail(error ? 'gagal' : result.reason ?? 'gagal');
  await clearActivation();
  if (!(await startStudentSession(result.account_id))) redirect('/masuk?galat=masuk-ulang');
  redirect('/connect');
}
