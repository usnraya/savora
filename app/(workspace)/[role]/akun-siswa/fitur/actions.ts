'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createSupabaseClient } from '@/lib/supabase/server';

// Program sekolah, tugas kelas, and BK for staff. Every function re-checks role and MFA in the database.
const page = '/sekolah/akun-siswa/fitur';
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const date = /^\d{4}-\d{2}-\d{2}$/;
const text = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === 'string' ? value.trim() : '';
};

async function run(form: FormData, fn: string, args: Record<string, unknown>, info: string): Promise<never> {
  const school = text(form, 'sekolah');
  if (!uuid.test(school)) redirect(`${page}?galat=invalid`);
  const client = await createSupabaseClient(true);
  const result = client ? await client.rpc(fn, { p_school: school, ...args }) : null;
  const data = (result && !result.error ? result.data : null) as { ok?: boolean; reason?: string } | null;
  revalidatePath(page);
  const reason = data?.reason === 'forbidden' ? 'ditolak' : data?.reason ?? 'gagal';
  redirect(`${page}?sekolah=${school}&${data?.ok ? `info=${info}` : `galat=${encodeURIComponent(reason)}`}`);
}

export async function saveProgram(form: FormData) {
  const level = text(form, 'jenjang');
  const starts = text(form, 'mulai');
  const ends = text(form, 'selesai');
  return run(form, 'staff_save_program', {
    p_title: text(form, 'judul'), p_body: text(form, 'isi'), p_level: ['sd', 'smp', 'sma'].includes(level) ? level : null,
    p_starts: date.test(starts) ? starts : null, p_ends: date.test(ends) ? ends : null,
  }, 'program-terbit');
}

export async function archiveProgram(form: FormData) {
  return run(form, 'staff_archive_program', { p_id: text(form, 'id') }, 'program-diarsipkan');
}

export async function saveTask(form: FormData) {
  const klass = text(form, 'kelas');
  const due = text(form, 'batas');
  return run(form, 'staff_save_task', {
    p_class: uuid.test(klass) ? klass : null, p_title: text(form, 'judul'), p_body: text(form, 'isi'), p_due: date.test(due) ? due : null,
  }, 'tugas-terbit');
}

export async function archiveTask(form: FormData) {
  return run(form, 'staff_archive_task', { p_id: text(form, 'id') }, 'tugas-diarsipkan');
}

export async function updateBk(form: FormData) {
  const status = text(form, 'status');
  const when = text(form, 'waktu');
  // The form's local date-time is school time (WIB, UTC+7).
  const scheduled = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(when) ? `${when}:00+07:00` : null;
  return run(form, 'staff_update_bk', {
    p_id: text(form, 'id'), p_status: status, p_scheduled_at: status === 'dijadwalkan' ? scheduled : null,
    p_place: status === 'dijadwalkan' ? text(form, 'tempat') : null,
  }, 'bk-diperbarui');
}
