'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { act, authedClient, call } from '@/lib/protection/rpc';
import { contactPreferences, reportCategories, storyCategories, supports } from '@/lib/protection/labels';
import { studyTopics, type StudyTopic } from '@/lib/learning/study-content';
import { textProblem } from '@/lib/protection/word-filter';

// Shared by the SMP and SMA apps. The grade band comes from a fixed allowlist, never a free redirect;
// authorization is still decided by the database functions (grade, age and demo mode checked there).
const grade = z.enum(['smp', 'sma']);
const id = z.string().uuid();
const text = (max: number) => z.string().trim().min(1).max(max);
const field = (formData: FormData, key: string) => { const value = formData.get(key); return typeof value === 'string' ? value : ''; };
// Community text (posts, answers, replies to stories): stop insults and private contact before the moderator queue.
const checkWords = (path: string, body: string) => { const problem = textProblem(body); if (problem) redirect(`${path}?pesan=${problem}`); };
const home = (formData: FormData) => { const parsed = grade.safeParse(field(formData, 'dari')); return parsed.success ? `/${parsed.data}/app` : '/akun'; };

const storyCategory = z.enum(Object.keys(storyCategories) as [keyof typeof storyCategories]);
const support = z.enum(Object.keys(supports) as [keyof typeof supports]);
const topic = z.enum(Object.keys(studyTopics) as [StudyTopic]);

export async function writeStory(formData: FormData) {
  const base = `${home(formData)}/safe-space`;
  const parsed = z.object({ category: storyCategory, body: text(3000) }).safeParse({ category: field(formData, 'category'), body: field(formData, 'body') });
  if (!parsed.success) redirect(`${base}?pesan=tidak-valid`);
  await act(base, 'submit_story', { p_category: parsed.data.category, p_body: parsed.data.body }, 'cerita-terkirim');
}

export async function reviseStory(formData: FormData) {
  const base = `${home(formData)}/safe-space`;
  const parsed = z.object({ id, body: text(3000) }).safeParse({ id: field(formData, 'id'), body: field(formData, 'body') });
  if (!parsed.success) redirect(`${base}?pesan=tidak-valid`);
  await act(base, 'resubmit_story', { p_story_id: parsed.data.id, p_body: parsed.data.body }, 'cerita-terkirim');
}

export async function chooseSupport(formData: FormData) {
  const base = `${home(formData)}/safe-space`;
  const parsed = z.object({ id, support }).safeParse({ id: field(formData, 'id'), support: field(formData, 'support') });
  if (!parsed.success) redirect(`${base}?pesan=tidak-valid`);
  // From the list the student stays on the list; from a story page, on that page.
  const back = field(formData, 'kembali') === 'daftar' ? base : `${base}/${parsed.data.id}`;
  await act(back, 'add_story_support', { p_story_id: parsed.data.id, p_support: parsed.data.support }, 'dukungan');
}

export async function writeResponse(formData: FormData) {
  const base = `${home(formData)}/safe-space`;
  const parsed = z.object({ id, body: text(1000) }).safeParse({ id: field(formData, 'id'), body: field(formData, 'body') });
  if (!parsed.success) redirect(`${base}?pesan=tidak-valid`);
  checkWords(`${base}/${parsed.data.id}`, parsed.data.body);
  await act(`${base}/${parsed.data.id}`, 'submit_response', { p_story_id: parsed.data.id, p_body: parsed.data.body }, 'tanggapan-terkirim');
}

const report = z.object({
  category: z.enum(Object.keys(reportCategories) as [keyof typeof reportCategories]),
  description: text(3000),
  help: z.enum(['ya', 'tidak']),
  contact: z.enum(Object.keys(contactPreferences) as [keyof typeof contactPreferences]),
  staff: z.boolean(), story: id.nullable(), confirm: z.boolean(),
});

export async function sendReport(formData: FormData) {
  const base = `${home(formData)}/lapor`;
  const parsed = report.safeParse({
    category: field(formData, 'category'), description: field(formData, 'description'), help: field(formData, 'help'), contact: field(formData, 'contact'),
    staff: formData.get('staff') === 'on', story: field(formData, 'story') || null, confirm: formData.get('confirm') === 'on',
  });
  if (!parsed.success) redirect(`${base}?pesan=tidak-valid`);
  const v = parsed.data;
  if (v.story && !v.confirm) redirect(`${base}?pesan=konfirmasi`);
  const supabase = await authedClient(true);
  const result = await call<{ report_id: string }[]>(supabase, 'submit_report', {
    p_category: v.category, p_description: v.description, p_needs_immediate_help: v.help === 'ya', p_contact_preference: v.contact,
    p_involves_school_staff: v.staff, p_story_id: v.story, p_confirm_story_transfer: v.confirm,
  });
  if (!result.ok) redirect(`${base}?pesan=${result.reason}`);
  const reportId = result.data?.[0]?.report_id;
  redirect(reportId && id.safeParse(reportId).success ? `${base}/${reportId}?pesan=terkirim` : `${base}?pesan=terkirim`);
}

export async function writePost(formData: FormData) {
  const base = `${home(formData)}/komunitas`;
  const parsed = z.object({ topic, body: text(2000) }).safeParse({ topic: field(formData, 'topic'), body: field(formData, 'body') });
  if (!parsed.success) redirect(`${base}?pesan=tidak-valid`);
  checkWords(base, parsed.data.body);
  await act(base, 'submit_study_post', { p_topic: parsed.data.topic, p_body: parsed.data.body }, 'pertanyaan-terkirim');
}

export async function revisePost(formData: FormData) {
  const base = `${home(formData)}/komunitas`;
  const parsed = z.object({ id, body: text(2000) }).safeParse({ id: field(formData, 'id'), body: field(formData, 'body') });
  if (!parsed.success) redirect(`${base}?pesan=tidak-valid`);
  checkWords(base, parsed.data.body);
  await act(base, 'resubmit_study_post', { p_post_id: parsed.data.id, p_body: parsed.data.body }, 'pertanyaan-terkirim');
}

export async function replyPost(formData: FormData) {
  const base = `${home(formData)}/komunitas`;
  const parsed = z.object({ id, body: text(1000) }).safeParse({ id: field(formData, 'id'), body: field(formData, 'body') });
  if (!parsed.success) redirect(`${base}?pesan=tidak-valid`);
  checkWords(`${base}/${parsed.data.id}`, parsed.data.body);
  await act(`${base}/${parsed.data.id}`, 'submit_study_reply', { p_post_id: parsed.data.id, p_body: parsed.data.body }, 'jawaban-terkirim');
}

// Only the asker can do this; the database checks ownership, status and that the answer is someone else's.
export async function markBest(formData: FormData) {
  const base = `${home(formData)}/komunitas`;
  const reply = field(formData, 'reply');
  const parsed = z.object({ id, reply: z.union([id, z.literal('hapus')]) }).safeParse({ id: field(formData, 'id'), reply });
  if (!parsed.success) redirect(`${base}?pesan=tidak-valid`);
  const clear = parsed.data.reply === 'hapus';
  await act(`${base}/${parsed.data.id}`, 'mark_best_reply', { p_post_id: parsed.data.id, p_reply_id: clear ? null : parsed.data.reply }, clear ? 'terbaik-dihapus' : 'terbaik');
}
