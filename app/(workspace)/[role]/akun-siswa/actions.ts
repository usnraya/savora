'use server';

import { randomBytes } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { appOrigin } from '@/lib/auth/google';
import { generateCode, sha256Hex } from '@/lib/auth/secrets';
import { parseStudentCsv } from '@/lib/school/csv';
import { createSupabaseClient } from '@/lib/supabase/server';
import QRCode from 'qrcode';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const text = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === 'string' ? value : '';
};
const base = '/sekolah/akun-siswa';
type Rpc = { ok?: boolean; reason?: string } & Record<string, unknown>;

// The school id comes from the form, but every RPC re-checks the caller's assignment for that
// school in the database. A tampered id is refused there and written to the audit log.
async function call(fn: string, args: Record<string, unknown>): Promise<Rpc> {
  const client = await createSupabaseClient();
  if (!client) return { ok: false, reason: 'unavailable' };
  const { data, error } = await client.rpc(fn, args);
  if (error || !data || typeof data !== 'object') return { ok: false, reason: 'error' };
  return data as Rpc;
}

// ---------------------------------------------------------------------------------------------
// Import
// ---------------------------------------------------------------------------------------------
export type ImportState =
  | { kind: 'idle' }
  | { kind: 'error'; message: string }
  | { kind: 'preview' | 'done'; counts: Record<string, number>; rows: { baris: number; kode: string; status: string; pesan: string }[] };

const importErrors: Record<string, string> = {
  forbidden: 'Akun ini bukan admin sekolah tersebut. Permintaan ditolak dan dicatat.',
  empty: 'Berkas tidak berisi siswa.',
  too_many: 'Maksimal 1000 siswa per berkas.',
  membership_overlap: 'Ada siswa yang masih aktif di sekolah lain. Impor ditahan untuk diperiksa petugas.',
};

async function runImport(form: FormData, commit: boolean): Promise<ImportState> {
  const school = text(form, 'sekolah');
  const csv = text(form, 'csv');
  if (!uuid.test(school)) return { kind: 'error', message: importErrors.forbidden };
  if (csv.length > 300_000) return { kind: 'error', message: 'Berkas terlalu besar (maksimal sekitar 300 KB).' };
  const parsed = parseStudentCsv(csv);
  if (!parsed.ok) return { kind: 'error', message: parsed.message };
  const result = await call('admin_import_students', {
    p_school: school, p_rows: parsed.rows, p_commit: commit, p_consent_done: form.get('persetujuan') === 'ya',
  });
  if (!result.ok) return { kind: 'error', message: importErrors[result.reason ?? ''] ?? 'Impor belum berhasil. Periksa berkas lalu coba lagi.' };
  if (commit) revalidatePath(base);
  return { kind: commit ? 'done' : 'preview', counts: result.counts as Record<string, number>, rows: result.rows as never };
}

export async function previewImport(_prev: ImportState, form: FormData) {
  return runImport(form, false);
}

export async function commitImport(_prev: ImportState, form: FormData) {
  const preview = await runImport(form, false);
  if (preview.kind !== 'preview') return preview;
  if ((preview.counts.gagal ?? 0) > 0) return { kind: 'error', message: 'Perbaiki baris yang gagal dulu, lalu pratinjau ulang.' } as ImportState;
  return runImport(form, true);
}

// ---------------------------------------------------------------------------------------------
// Individual codes (shown once, stored as hash)
// ---------------------------------------------------------------------------------------------
export type CodeState = { kind: 'idle' } | { kind: 'error'; message: string } | { kind: 'issued'; code: string; purpose: string; expires: string; qr?: string };
const purposes = { activation: 14, reset: 3, device: 3 } as const;
const codeErrors: Record<string, string> = {
  forbidden: 'Siswa ini bukan bagian dari sekolahmu. Permintaan ditolak dan dicatat.',
  already_active: 'Akun sudah aktif. Gunakan kode reset bila siswa lupa akses.',
  not_active: 'Akun belum aktif. Terbitkan kode aktivasi.',
  sd_only: 'Kode perangkat hanya untuk siswa SD.',
};

export async function issueCode(_prev: CodeState, form: FormData): Promise<CodeState> {
  const school = text(form, 'sekolah');
  const account = text(form, 'akun');
  const purpose = text(form, 'tujuan') as keyof typeof purposes;
  if (!uuid.test(school) || !uuid.test(account) || !(purpose in purposes)) return { kind: 'error', message: 'Permintaan tidak valid.' };
  const code = generateCode();
  const result = await call('admin_issue_code', { p_school: school, p_account: account, p_purpose: purpose, p_code_hash: sha256Hex(code), p_days: purposes[purpose] });
  if (!result.ok) return { kind: 'error', message: codeErrors[result.reason ?? ''] ?? 'Kode belum bisa diterbitkan.' };
  revalidatePath(base);
  const shown = code.match(/.{4}/g)!.join('-');
  // Activation codes also come as a QR: a link to "Hubungkan sekolah" with the code in the fragment
  // (never sent to the server). Works for a student who signed up alone and for a new account.
  let qr: string | undefined;
  if (purpose === 'activation') {
    let request: Headers | null = null;
    try { request = await headers(); } catch { request = null; }
    const origin = appOrigin(request?.get('origin') ?? (request?.get('host') ? `https://${request.get('host')}` : 'http://localhost:3000'));
    qr = await QRCode.toDataURL(`${origin}/hubungkan-sekolah#kode=${shown}`, { errorCorrectionLevel: 'M', margin: 1, width: 320 });
  }
  return { kind: 'issued', code: shown, purpose, expires: String(result.expires_at), qr };
}

// ---------------------------------------------------------------------------------------------
// Simple actions with redirect feedback
// ---------------------------------------------------------------------------------------------
function done(result: Rpc, info: string, school: string): never {
  revalidatePath(base);
  const query = result.ok ? `info=${info}` : `galat=${result.reason === 'forbidden' ? 'ditolak' : encodeURIComponent(result.reason ?? 'gagal')}`;
  redirect(`${base}?sekolah=${school}&${query}`);
}

export async function revokeCode(form: FormData) {
  const school = text(form, 'sekolah');
  done(await call('admin_revoke_code', { p_school: school, p_account: text(form, 'akun'), p_purpose: text(form, 'tujuan') }), 'kode-dibatalkan', school);
}

export async function setConsent(form: FormData) {
  const school = text(form, 'sekolah');
  done(await call('admin_set_consent', { p_school: school, p_account: text(form, 'akun'), p_scope: text(form, 'lingkup'), p_granted: text(form, 'nilai') === 'ya' }), 'persetujuan', school);
}

export async function endMembership(form: FormData) {
  const school = text(form, 'sekolah');
  if (form.get('yakin') !== 'ya') redirect(`${base}?sekolah=${school}&galat=konfirmasi`);
  done(await call('admin_end_membership', { p_school: school, p_account: text(form, 'akun'), p_reason: text(form, 'alasan') }), 'keanggotaan-berakhir', school);
}

export async function setPolicy(form: FormData) {
  const school = text(form, 'sekolah');
  const domains = text(form, 'domain').split(/[\s,]+/).filter(Boolean);
  const result = await call('admin_set_login_policy', {
    p_school: school, p_level: text(form, 'jenjang'), p_personal: form.get('pribadi') === 'ya',
    p_institution: form.get('institusi') === 'ya', p_domains: domains, p_username: form.get('nama_pengguna') === 'ya',
  });
  revalidatePath(base);
  redirect(`${base}/kebijakan?sekolah=${school}&${result.ok ? 'info=tersimpan' : `galat=${encodeURIComponent(result.reason ?? 'gagal')}`}`);
}

// ---------------------------------------------------------------------------------------------
// SD student cards (QR). The token is shown once as a printable QR and only its hash is stored.
// ---------------------------------------------------------------------------------------------
export type CardState =
  | { kind: 'idle' }
  | { kind: 'issued'; qr: string; username: string; school: string }
  | { kind: 'error'; message: string };

const cardErrors: Record<string, string> = {
  forbidden: 'Siswa ini bukan bagian dari kelas atau sekolahmu. Permintaan ditolak dan dicatat.',
  mfa_required: 'Verifikasi dua langkah dulu sebelum membuat kartu.',
  not_active: 'Akun belum aktif. Kartu bisa dibuat setelah siswa mengaktifkan akun.',
  sd_only: 'Kartu QR hanya untuk siswa SD.',
};

export async function issueCard(_prev: CardState, form: FormData): Promise<CardState> {
  const school = text(form, 'sekolah');
  const account = text(form, 'akun');
  if (!uuid.test(school) || !uuid.test(account)) return { kind: 'error', message: 'Permintaan tidak valid.' };
  const token = randomBytes(24).toString('base64url');
  const result = await call('admin_issue_card', { p_school: school, p_account: account, p_token_hash: sha256Hex(token) });
  if (!result.ok) return { kind: 'error', message: cardErrors[result.reason ?? ''] ?? 'Kartu belum bisa dibuat.' };
  const qr = await QRCode.toDataURL(`savora-kartu:${token}`, { errorCorrectionLevel: 'M', margin: 1, width: 360 });
  revalidatePath(base);
  return { kind: 'issued', qr, username: String(result.username ?? ''), school: String(result.school ?? '') };
}

export async function revokeCard(form: FormData) {
  const school = text(form, 'sekolah');
  done(await call('admin_revoke_card', { p_school: school, p_account: text(form, 'akun') }), 'kartu-dicabut', school);
}

// ---------------------------------------------------------------------------------------------
// Add one student (same database check as the import, for a single row)
// ---------------------------------------------------------------------------------------------
export type AddState = { kind: 'idle' } | { kind: 'error'; message: string } | { kind: 'done'; name: string; status: string };

export async function addStudent(_prev: AddState, form: FormData): Promise<AddState> {
  const school = text(form, 'sekolah');
  if (!uuid.test(school)) return { kind: 'error', message: importErrors.forbidden };
  const row = {
    kode_siswa: text(form, 'kode').trim(), nama_panggilan: text(form, 'nama').trim(), jenjang: text(form, 'jenjang').trim(),
    kelas: text(form, 'kelas').trim().toUpperCase(), tahun_ajaran: text(form, 'tahun').trim(), email_sekolah: text(form, 'email').trim(),
  };
  if (!row.kode_siswa || !row.nama_panggilan || !row.jenjang || !row.kelas || !row.tahun_ajaran) return { kind: 'error', message: 'Lengkapi kode siswa, nama panggilan, jenjang, kelas, dan tahun ajaran.' };
  const args = { p_school: school, p_rows: [row], p_consent_done: form.get('persetujuan') === 'ya' };
  const check = await call('admin_import_students', { ...args, p_commit: false });
  if (!check.ok) return { kind: 'error', message: importErrors[check.reason ?? ''] ?? 'Siswa belum bisa ditambahkan. Coba lagi.' };
  const first = (check.rows as { status: string; pesan: string }[] | undefined)?.[0];
  if (!first || first.status === 'gagal') return { kind: 'error', message: first?.pesan || 'Data siswa belum valid.' };
  if (first.status === 'tetap') return { kind: 'error', message: 'Siswa dengan kode ini sudah ada dengan data yang sama.' };
  const saved = await call('admin_import_students', { ...args, p_commit: true });
  if (!saved.ok) return { kind: 'error', message: importErrors[saved.reason ?? ''] ?? 'Siswa belum bisa ditambahkan. Coba lagi.' };
  revalidatePath(base);
  return { kind: 'done', name: row.nama_panggilan, status: first.status };
}
