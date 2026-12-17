'use server';

import { redirect } from 'next/navigation';
import { createSupabaseClient } from '@/lib/supabase/server';
import { safeReturn } from './return-path';

const text = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === 'string' ? value.trim() : '';
};

// Verifies a 6-digit TOTP code for a factor of the signed-in user. Success upgrades this session to
// aal2 (Supabase Auth writes the new session cookies). Used both to finish enrolment and to sign in.
export async function verifyFactor(form: FormData) {
  const back = safeReturn(text(form, 'kembali'));
  const page = `/keamanan?kembali=${encodeURIComponent(back)}`;
  const factorId = text(form, 'faktor');
  const code = text(form, 'kode').replace(/\s/g, '');
  const client = await createSupabaseClient();
  const user = client ? (await client.auth.getUser()).data.user : null;
  if (!client || !user) redirect('/portal');
  if (!/^[0-9a-f-]{36}$/.test(factorId) || !/^[0-9]{6}$/.test(code)) redirect(`${page}&galat=kode`);
  // Supabase Auth rate-limits MFA verification per user and address.
  const { error } = await client.auth.mfa.challengeAndVerify({ factorId, code });
  if (error) redirect(`${page}&galat=kode`);
  redirect(back);
}

// Removes an unfinished enrolment so the user can start again.
export async function restartEnrolment(form: FormData) {
  const back = safeReturn(text(form, 'kembali'));
  const client = await createSupabaseClient();
  if (!client) redirect('/portal');
  const { data } = await client.auth.mfa.listFactors();
  for (const factor of data?.all ?? []) {
    if (factor.factor_type === 'totp' && factor.status !== 'verified') await client.auth.mfa.unenroll({ factorId: factor.id });
  }
  redirect(`/keamanan?kembali=${encodeURIComponent(back)}&daftar=1`);
}
