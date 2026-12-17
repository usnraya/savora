'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { underSignupLimit } from '@/lib/auth/signup-limit';
import { clearActivation, readActivation, startStudentSession } from '@/lib/auth/student-session';
import { cities } from '@/lib/regions';
import { createAdminClient } from '@/lib/supabase/admin';

const reasons = new Set(['identity_already_linked', 'email_unverified', 'invalid_grade', 'invalid_city', 'terlalu-sering']);
const grades = { smp: ['7', '8', '9'], sma: ['10', '11', '12'] } as const;
const city = z.enum(cities.map((c) => c.code) as [string, ...string[]]);

// SMP and SMA self sign-up. Only a Google identity verified by our server in the last 15 minutes
// (signed activation cookie) can register; grade and city are the only other inputs. No school code.
async function register(level: 'smp' | 'sma', formData: FormData) {
  const page = `/daftar/${level}`;
  function fail(reason: string): never {
    redirect(`${page}?galat=${reasons.has(reason) ? reason : 'gagal'}`);
  }
  const activation = await readActivation();
  if (!activation) redirect(page);
  const parsed = z.object({ grade: z.enum(grades[level]), city, setuju: z.literal('on') })
    .safeParse({ grade: formData.get('grade'), city: formData.get('city'), setuju: formData.get('setuju') });
  if (!parsed.success) redirect(`${page}?galat=isian`);
  const admin = createAdminClient();
  if (!admin) fail('gagal');
  if (!(await underSignupLimit())) fail('terlalu-sering');

  const { data, error } = await admin.rpc('svc_self_register', {
    p_level: level, p_issuer: activation.issuer, p_subject: activation.subject, p_google_kind: activation.kind,
    p_email: activation.email, p_email_verified: activation.emailVerified, p_hosted_domain: activation.hostedDomain,
    p_grade: Number(parsed.data.grade), p_city: parsed.data.city,
  });
  const result = (data ?? {}) as { ok?: boolean; reason?: string; account_id?: string };
  if (error || !result.ok || !result.account_id) fail(error ? 'gagal' : result.reason ?? 'gagal');
  await clearActivation();
  if (!(await startStudentSession(result.account_id))) redirect('/masuk?galat=masuk-ulang');
  // Optional next step: link a school now or later.
  redirect('/hubungkan-sekolah?baru=1');
}

export async function registerSmp(formData: FormData) { return register('smp', formData); }
export async function registerSma(formData: FormData) { return register('sma', formData); }
