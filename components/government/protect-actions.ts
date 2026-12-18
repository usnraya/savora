'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { act } from '@/lib/protection/rpc';

const id = z.string().uuid();
const field = (data: FormData, key: string) => { const value = data.get(key); return typeof value === 'string' ? value : ''; };
// Results always land on the referral's own page (a fixed path built from a validated id).
const page = (referral: string) => `/pemerintah/kasus/${referral}`;

function read<T extends z.ZodRawShape>(data: FormData, shape: T) {
  const referral = field(data, 'id');
  const parsed = z.object({ id, ...shape }).safeParse(Object.fromEntries(['id', ...Object.keys(shape)].map((key) => [key, field(data, key)])));
  if (!parsed.success) redirect(id.safeParse(referral).success ? `${page(referral)}?pesan=tidak-valid` : '/pemerintah/kasus?pesan=tidak-valid');
  return parsed.data as z.infer<z.ZodObject<T & { id: typeof id }>>;
}

export async function updateProtectCase(data: FormData) {
  const v = read(data, { status: z.string().min(1).max(40), reason: z.string().trim().max(1000), student: z.string().trim().max(500) });
  await act(page(v.id), 'gov_update_case', { p_referral_id: v.id, p_status: v.status, p_internal_reason: v.reason, p_student_update: v.student || null }, 'tersimpan');
}

export async function requestProtectInfo(data: FormData) {
  const v = read(data, { message: z.string().trim().min(1).max(500) });
  await act(page(v.id), 'gov_request_info', { p_referral_id: v.id, p_message: v.message }, 'tersimpan');
}

export async function setProtectRisk(data: FormData) {
  const v = read(data, { kasus: id, risk: z.enum(['low', 'medium', 'high', 'critical']), reason: z.string().trim().min(5).max(1000) });
  await act(page(v.id), 'set_case_risk', { p_case_id: v.kasus, p_risk: v.risk, p_reason: v.reason }, 'tersimpan');
}

export async function addProtectNote(data: FormData) {
  const v = read(data, { kasus: id, note: z.string().trim().min(1).max(2000) });
  await act(page(v.id), 'add_case_internal_note', { p_case_id: v.kasus, p_note: v.note }, 'tersimpan');
}

export async function assignProtectOfficer(data: FormData) {
  const parsed = z.object({ id, officer: id }).safeParse({ id: field(data, 'id'), officer: field(data, 'officer') });
  if (!parsed.success) redirect('/pemerintah/triase?pesan=tidak-valid');
  await act('/pemerintah/triase', 'government_assign_officer', { p_referral_id: parsed.data.id, p_officer: parsed.data.officer }, 'tersimpan');
}
