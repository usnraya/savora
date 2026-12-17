'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { act, authedClient, call } from '@/lib/protection/rpc';
import { goalCategories, statements, type GoalCategory } from '@/lib/growth/content';

const base = '/sma/app/eksplorasi';
const id = z.string().uuid();
const field = (formData: FormData, key: string) => { const value = formData.get(key); return typeof value === 'string' ? value : ''; };

// The score is computed by the database from the answers; the browser never sends a result.
export async function saveInterests(formData: FormData) {
  const answers = statements.map((_, index) => Number(field(formData, `a${index}`)));
  const parsed = z.array(z.number().int().min(1).max(4)).length(statements.length).safeParse(answers);
  if (!parsed.success) redirect(`${base}/minat?pesan=tidak-valid`);
  const supabase = await authedClient(true);
  const result = await call<unknown>(supabase, 'save_interest_profile', { p_answers: parsed.data });
  redirect(`${base}/minat?pesan=${result.ok ? 'tersimpan' : result.reason}`);
}

export async function addGoal(formData: FormData) {
  const month = field(formData, 'bulan');
  const parsed = z.object({
    title: z.string().trim().min(1).max(120),
    category: z.enum(Object.keys(goalCategories) as [GoalCategory]),
    month: z.string().regex(/^\d{4}-\d{2}$/).or(z.literal('')),
  }).safeParse({ title: field(formData, 'title'), category: field(formData, 'category'), month });
  if (!parsed.success) redirect(`${base}/rencana?pesan=tidak-valid`);
  await act(`${base}/rencana`, 'add_goal', { p_title: parsed.data.title, p_category: parsed.data.category, p_target_month: parsed.data.month ? `${parsed.data.month}-01` : null }, 'tersimpan');
}

export async function toggleGoal(formData: FormData) {
  const parsed = z.object({ id, done: z.enum(['ya', 'tidak']) }).safeParse({ id: field(formData, 'id'), done: field(formData, 'done') });
  if (!parsed.success) redirect(`${base}/rencana?pesan=tidak-valid`);
  await act(`${base}/rencana`, 'set_goal_status', { p_goal_id: parsed.data.id, p_done: parsed.data.done === 'ya' }, 'tersimpan');
}

export async function removeGoal(formData: FormData) {
  const parsed = id.safeParse(field(formData, 'id'));
  if (!parsed.success) redirect(`${base}/rencana?pesan=tidak-valid`);
  await act(`${base}/rencana`, 'delete_goal', { p_goal_id: parsed.data }, 'tersimpan');
}

export async function writeReflection(formData: FormData) {
  const mood = field(formData, 'mood');
  const parsed = z.object({ note: z.string().trim().min(1).max(1000), mood: z.enum(['', '1', '2', '3', '4', '5']) }).safeParse({ note: field(formData, 'note'), mood });
  if (!parsed.success) redirect(`${base}/refleksi?pesan=tidak-valid`);
  await act(`${base}/refleksi`, 'add_reflection', { p_note: parsed.data.note, p_mood: parsed.data.mood ? Number(parsed.data.mood) : null }, 'tersimpan');
}

export async function removeReflection(formData: FormData) {
  const parsed = id.safeParse(field(formData, 'id'));
  if (!parsed.success) redirect(`${base}/refleksi?pesan=tidak-valid`);
  await act(`${base}/refleksi`, 'delete_reflection', { p_id: parsed.data }, 'tersimpan');
}
