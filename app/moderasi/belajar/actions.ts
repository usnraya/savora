'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { act } from '@/lib/protection/rpc';

const id = z.string().uuid();
const field = (formData: FormData, key: string) => { const value = formData.get(key); return typeof value === 'string' ? value : ''; };
const base = '/moderasi/belajar';

export async function decidePost(formData: FormData) {
  const parsed = z.object({ id, decision: z.enum(['publish', 'request_revision', 'reject']), message: z.string().trim().max(500) }).safeParse({ id: field(formData, 'id'), decision: field(formData, 'decision'), message: field(formData, 'message') });
  if (!parsed.success) redirect(`${base}?pesan=tidak-valid`);
  await act(base, 'moderate_study_post', { p_post_id: parsed.data.id, p_decision: parsed.data.decision, p_message: parsed.data.message || null }, 'tersimpan');
}

export async function decideReply(formData: FormData) {
  const parsed = z.object({ id, decision: z.enum(['approve', 'reject']) }).safeParse({ id: field(formData, 'id'), decision: field(formData, 'decision') });
  if (!parsed.success) redirect(`${base}?pesan=tidak-valid`);
  await act(base, 'moderate_study_reply', { p_reply_id: parsed.data.id, p_decision: parsed.data.decision }, 'tersimpan');
}
