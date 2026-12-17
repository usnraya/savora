'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { act } from '@/lib/protection/rpc';

const id = z.string().uuid();
const field = (data: FormData, key: string) => { const value = data.get(key); return typeof value === 'string' ? value : ''; };
const base = '/pemerintah/kasus';

export async function updateProtectCase(data: FormData) {
  const parsed = z.object({ id, status: z.string().min(1).max(40), reason: z.string().trim().max(1000), student: z.string().trim().max(500) }).safeParse({ id: field(data, 'id'), status: field(data, 'status'), reason: field(data, 'reason'), student: field(data, 'student') });
  if (!parsed.success) redirect(`${base}?pesan=tidak-valid`);
  await act(base, 'gov_update_case', { p_referral_id: parsed.data.id, p_status: parsed.data.status, p_internal_reason: parsed.data.reason, p_student_update: parsed.data.student || null }, 'tersimpan');
}

export async function requestProtectInfo(data: FormData) {
  const parsed = z.object({ id, message: z.string().trim().min(1).max(500) }).safeParse({ id: field(data, 'id'), message: field(data, 'message') });
  if (!parsed.success) redirect(`${base}?pesan=tidak-valid`);
  await act(base, 'gov_request_info', { p_referral_id: parsed.data.id, p_message: parsed.data.message }, 'tersimpan');
}
