'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { generateCode, sha256Hex } from '@/lib/auth/secrets';
import { createSupabaseClient } from '@/lib/supabase/server';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const page = '/sekolah/akun-siswa/staf';
const text = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === 'string' ? value : '';
};
type Rpc = { ok?: boolean; reason?: string; expires_at?: string };

async function call(fn: string, args: Record<string, unknown>): Promise<Rpc> {
  const client = await createSupabaseClient();
  if (!client) return { ok: false, reason: 'unavailable' };
  const { data, error } = await client.rpc(fn, args);
  return error || !data || typeof data !== 'object' ? { ok: false, reason: 'error' } : (data as Rpc);
}

export type StaffCodeState = { kind: 'idle' } | { kind: 'error'; message: string } | { kind: 'issued'; code: string; role: string; expires: string };

// The staff code is shown once to this admin and stored only as a hash.
export async function inviteStaff(_prev: StaffCodeState, form: FormData): Promise<StaffCodeState> {
  const school = text(form, 'sekolah');
  const role = text(form, 'peran');
  const klass = text(form, 'kelas');
  if (!uuid.test(school) || !['homeroom', 'recovery_officer', 'counselor'].includes(role)) return { kind: 'error', message: 'Permintaan tidak valid.' };
  if (role === 'homeroom' && !uuid.test(klass)) return { kind: 'error', message: 'Pilih kelas untuk wali kelas.' };
  const code = generateCode();
  const result = await call('admin_invite_staff', {
    p_school: school, p_role: role, p_class: role === 'homeroom' ? klass : null, p_code_hash: sha256Hex(code),
  });
  if (!result.ok) return { kind: 'error', message: result.reason === 'forbidden' ? 'Hanya admin sekolah ini yang bisa mengundang staf.' : 'Kode staf belum bisa dibuat.' };
  revalidatePath(page);
  return { kind: 'issued', code: code.match(/.{4}/g)!.join('-'), role, expires: String(result.expires_at) };
}

function back(school: string, result: Rpc, info: string): never {
  revalidatePath(page);
  redirect(`${page}?sekolah=${school}&${result.ok ? `info=${info}` : `galat=${result.reason === 'forbidden' ? 'ditolak' : encodeURIComponent(result.reason ?? 'gagal')}`}`);
}

export async function revokeStaffInvite(form: FormData) {
  const school = text(form, 'sekolah');
  back(school, await call('admin_revoke_staff_invite', { p_school: school, p_invite: text(form, 'id') }), 'undangan-dibatalkan');
}

export async function endStaff(form: FormData) {
  const school = text(form, 'sekolah');
  back(school, await call('admin_end_staff', { p_school: school, p_assignment: text(form, 'id') }), 'staf-berakhir');
}
