'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { underSignupLimit } from '@/lib/auth/signup-limit';
import { clearActivation, readActivation, startStudentSession } from '@/lib/auth/student-session';
import { cities } from '@/lib/regions';
import { gradesFor, isLevel, type Level } from '@/lib/auth/levels';
import { createAdminClient } from '@/lib/supabase/admin';

const reasons = new Set(['identity_already_linked', 'email_unverified', 'invalid_grade', 'invalid_city', 'terlalu-sering']);
const city = z.enum(cities.map((c) => c.code) as [string, ...string[]]);

// Self sign-up for every level. Only a Google identity verified by our server in the last 15 minutes
// (signed activation cookie) can register; level, grade and city are the only other inputs. No school code.
async function register(level: Level, formData: FormData) {
  const rawGrade = formData.get('grade');
  const page = `/daftar?jenjang=${level}${typeof rawGrade === 'string' && gradesFor[level].includes(rawGrade) ? `&kelas=${rawGrade}` : ''}`;
  function fail(reason: string): never {
    redirect(`${page}&galat=${reasons.has(reason) ? reason : 'gagal'}`);
  }
  const activation = await readActivation();
  if (!activation) redirect(page);
  const parsed = z.object({ grade: z.enum(gradesFor[level] as [string, ...string[]]), city, setuju: z.literal('on') })
    .safeParse({ grade: formData.get('grade'), city: formData.get('city'), setuju: formData.get('setuju') });
  if (!parsed.success) redirect(`${page}&galat=isian`);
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
  // Step 3: the account is ready. Linking a school is offered there and can wait.
  redirect('/daftar/siap');
}

export async function registerSelf(formData: FormData) {
  const level = formData.get('jenjang');
  if (!isLevel(level)) redirect('/daftar');
  return register(level, formData);
}
