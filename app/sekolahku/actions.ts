'use server';

import { redirect } from 'next/navigation';
import { authedClient, call } from '@/lib/protection/rpc';

// "Sekolahku" actions for linked students. The database checks the school link and class again.
const pages = new Set(['/sd/app/sekolah', '/smp/app/sekolah', '/sma/app/sekolah']);
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const failures: Record<string, string> = { already_open: 'bk-terbuka', no_counselor: 'bk-belum-ada', not_linked: 'belum-terhubung' };

function pageOf(form: FormData) {
  const value = form.get('halaman');
  return typeof value === 'string' && pages.has(value) ? value : '/app';
}

async function run(form: FormData, fn: string, args: Record<string, unknown>, success: string): Promise<never> {
  const page = pageOf(form);
  const client = await authedClient(true);
  const result = await call<{ ok?: boolean; reason?: string }>(client, fn, args);
  const code = !result.ok ? result.reason : result.data?.ok ? success : failures[result.data?.reason ?? ''] ?? 'gagal';
  redirect(`${page}?pesan=${code}`);
}

export async function toggleTask(form: FormData) {
  const task = form.get('tugas');
  const done = form.get('selesai') === 'ya';
  if (typeof task !== 'string' || !uuid.test(task)) redirect(`${pageOf(form)}?pesan=tidak-valid`);
  return run(form, 'set_task_done', { p_task: task, p_done: done }, done ? 'tugas-selesai' : 'tugas-dibuka');
}

export async function askBk(form: FormData) {
  return run(form, 'request_bk', { p_topic: form.get('topik'), p_preferred: form.get('waktu') }, 'bk-terkirim');
}

export async function cancelBk(form: FormData) {
  const id = form.get('permintaan');
  if (typeof id !== 'string' || !uuid.test(id)) redirect(`${pageOf(form)}?pesan=tidak-valid`);
  return run(form, 'cancel_bk', { p_id: id }, 'bk-dibatalkan');
}
