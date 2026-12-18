import { beforeEach, describe, expect, it, vi } from 'vitest';
import { parseStudentCsv, sampleCsv } from '../lib/school/csv';

describe('pembaca CSV impor siswa', () => {
  it('membaca contoh, mempertahankan angka nol di depan', () => {
    const result = parseStudentCsv(sampleCsv);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.rows).toHaveLength(3);
      expect(result.rows[0]).toMatchObject({ kode_siswa: '0017', nama_panggilan: 'Alya', jenjang: 'SD', email_sekolah: '' });
    }
  });

  it('mendukung BOM, titik koma dari Excel, kutip, dan baris CRLF', () => {
    const csv = '﻿kode_siswa;nama_panggilan;jenjang;kelas;tahun_ajaran\r\n"0031";"Bima ""Bim""";SMP;8B;2026/2027\r\n\r\n';
    const result = parseStudentCsv(csv);
    expect(result).toEqual({ ok: true, rows: [{ kode_siswa: '0031', nama_panggilan: 'Bima "Bim"', jenjang: 'SMP', kelas: '8B', tahun_ajaran: '2026/2027', email_sekolah: '' }] });
  });

  it('menolak kolom data sensitif dan kolom wajib yang hilang', () => {
    const sensitive = parseStudentCsv('kode_siswa,nama_panggilan,jenjang,kelas,tahun_ajaran,nik,tanggal_lahir\n1,A,SD,1A,2026/2027,123,2019-01-01');
    expect(sensitive.ok).toBe(false);
    if (!sensitive.ok) expect(sensitive.message).toContain('nik');
    const missing = parseStudentCsv('kode_siswa,nama\n1,A');
    expect(missing.ok).toBe(false);
    expect(parseStudentCsv('').ok).toBe(false);
    expect(parseStudentCsv('kode_siswa,nama_panggilan,jenjang,kelas,tahun_ajaran\n' + '1,A,SD,1A,2026/2027\n'.repeat(3), 2).ok).toBe(false);
  });
});

const m = vi.hoisted(() => ({ rpc: vi.fn(), redirect: vi.fn((url: string) => { throw new Error(`redirect:${url}`); }) }));
vi.mock('next/navigation', () => ({ redirect: m.redirect }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('../lib/supabase/server', () => ({ createSupabaseClient: async () => ({ rpc: m.rpc }) }));

describe('aksi admin sekolah', async () => {
  const actions = await import('../app/(workspace)/[role]/akun-siswa/actions');
  const school = '92000000-0000-4000-8000-000000000001';
  const account = '93000000-0000-4000-8000-000000000001';
  const form = (values: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(values)) f.set(k, v); return f; };
  beforeEach(() => vi.clearAllMocks());

  it('pratinjau tidak menyimpan; konfirmasi ditolak bila ada baris gagal', async () => {
    m.rpc.mockResolvedValue({ data: { ok: true, counts: { baru: 1, gagal: 1 }, rows: [] }, error: null });
    const preview = await actions.previewImport({ kind: 'idle' }, form({ sekolah: school, csv: sampleCsv }));
    expect(preview.kind).toBe('preview');
    expect(m.rpc.mock.calls[0][1]).toMatchObject({ p_commit: false });
    const commit = await actions.commitImport({ kind: 'idle' }, form({ sekolah: school, csv: sampleCsv }));
    expect(commit.kind).toBe('error');
    expect(m.rpc.mock.calls.some(([, args]) => args.p_commit === true)).toBe(false);
  });

  it('konfirmasi menyimpan setelah pratinjau bersih dan meneruskan status persetujuan', async () => {
    m.rpc.mockResolvedValue({ data: { ok: true, counts: { baru: 3, gagal: 0 }, rows: [] }, error: null });
    const done = await actions.commitImport({ kind: 'idle' }, form({ sekolah: school, csv: sampleCsv, persetujuan: 'ya' }));
    expect(done.kind).toBe('done');
    expect(m.rpc.mock.calls.at(-1)?.[1]).toMatchObject({ p_commit: true, p_consent_done: true });
  });

  it('tambah satu siswa: cek dulu, lalu simpan satu baris lewat fungsi impor yang sama', async () => {
    m.rpc.mockResolvedValue({ data: { ok: true, counts: { baru: 1, gagal: 0 }, rows: [{ baris: 1, kode: '0043', status: 'baru', pesan: '' }] }, error: null });
    const done = await actions.addStudent({ kind: 'idle' }, form({ sekolah: school, kode: '0043', nama: 'Dewi', jenjang: 'sma', kelas: '10a', tahun: '2026/2027', persetujuan: 'ya' }));
    expect(done).toEqual({ kind: 'done', name: 'Dewi', status: 'baru' });
    expect(m.rpc.mock.calls.map(([fn, args]) => [fn, args.p_commit])).toEqual([['admin_import_students', false], ['admin_import_students', true]]);
    expect(m.rpc.mock.calls[1][1]).toMatchObject({ p_consent_done: true, p_rows: [{ kode_siswa: '0043', nama_panggilan: 'Dewi', jenjang: 'sma', kelas: '10A', tahun_ajaran: '2026/2027', email_sekolah: '' }] });
  });

  it('tambah satu siswa: baris gagal atau data kosong tidak pernah disimpan', async () => {
    m.rpc.mockResolvedValue({ data: { ok: true, counts: { gagal: 1 }, rows: [{ baris: 1, kode: 'x', status: 'gagal', pesan: 'Kelas tidak valid' }] }, error: null });
    expect(await actions.addStudent({ kind: 'idle' }, form({ sekolah: school, kode: '1', nama: 'A', jenjang: 'sd', kelas: 'zz', tahun: '2026/2027' }))).toEqual({ kind: 'error', message: 'Kelas tidak valid' });
    expect(m.rpc.mock.calls.some(([, args]) => args.p_commit === true)).toBe(false);
    const empty = await actions.addStudent({ kind: 'idle' }, form({ sekolah: school, kode: '', nama: 'A' }));
    expect(empty.kind).toBe('error');
    expect(m.rpc).toHaveBeenCalledTimes(1);
  });

  it('sekolah lain ditolak dengan pesan jelas', async () => {
    m.rpc.mockResolvedValue({ data: { ok: false, reason: 'forbidden' }, error: null });
    const result = await actions.previewImport({ kind: 'idle' }, form({ sekolah: school, csv: sampleCsv }));
    expect(result).toEqual({ kind: 'error', message: expect.stringContaining('ditolak dan dicatat') });
  });

  it('kode diterbitkan sekali: hanya hash yang dikirim ke database', async () => {
    m.rpc.mockResolvedValue({ data: { ok: true, expires_at: '2026-12-29T00:00:00Z' }, error: null });
    const state = await actions.issueCode({ kind: 'idle' }, form({ sekolah: school, akun: account, tujuan: 'activation' }));
    expect(state.kind).toBe('issued');
    if (state.kind !== 'issued') return;
    expect(state.code).toMatch(/^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
    const args = m.rpc.mock.calls[0][1];
    expect(args.p_code_hash).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(args)).not.toContain(state.code.replace(/-/g, ''));
    expect(args.p_days).toBe(14);
    // Activation codes also come as a QR that opens "Hubungkan sekolah".
    expect(state.qr).toMatch(/^data:image\/png;base64,/);
  });

  it('tujuan kode tidak dikenal ditolak sebelum ke database', async () => {
    const state = await actions.issueCode({ kind: 'idle' }, form({ sekolah: school, akun: account, tujuan: 'admin' }));
    expect(state.kind).toBe('error');
    expect(m.rpc).not.toHaveBeenCalled();
  });

  it('mengakhiri keanggotaan perlu konfirmasi', async () => {
    await expect(actions.endMembership(form({ sekolah: school, akun: account, alasan: 'pindah' }))).rejects.toThrow('galat=konfirmasi');
    expect(m.rpc).not.toHaveBeenCalled();
  });

  it('kartu QR: hanya hash yang dikirim, QR berisi token yang cocok, ditampilkan sekali', async () => {
    m.rpc.mockResolvedValue({ data: { ok: true, username: 'awan274', school: 'SD Fiktif' }, error: null });
    const issued = await actions.issueCard({ kind: 'idle' }, form({ sekolah: school, akun: account }));
    expect(issued.kind).toBe('issued');
    const [fn, args] = m.rpc.mock.calls[0];
    expect(fn).toBe('admin_issue_card');
    expect(args.p_token_hash).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(args)).not.toContain('savora-kartu');
    if (issued.kind === 'issued') {
      expect(issued.qr).toMatch(/^data:image\/png;base64,/);
      expect(issued).toMatchObject({ username: 'awan274', school: 'SD Fiktif' });
    }
  });

  it('kartu QR untuk siswa bukan SD atau sekolah lain ditolak dengan pesan jelas', async () => {
    m.rpc.mockResolvedValue({ data: { ok: false, reason: 'sd_only' }, error: null });
    expect(await actions.issueCard({ kind: 'idle' }, form({ sekolah: school, akun: account }))).toEqual({ kind: 'error', message: 'Kartu QR hanya untuk siswa SD.' });
    m.rpc.mockResolvedValue({ data: { ok: false, reason: 'forbidden' }, error: null });
    const refused = await actions.issueCard({ kind: 'idle' }, form({ sekolah: school, akun: account }));
    expect(refused.kind === 'error' && refused.message).toContain('ditolak');
    m.rpc.mockClear();
    expect((await actions.issueCard({ kind: 'idle' }, form({ sekolah: 'bukan-uuid', akun: account }))).kind).toBe('error');
    expect(m.rpc).not.toHaveBeenCalled();
  });

  it('mencabut kartu memberi umpan balik', async () => {
    m.rpc.mockResolvedValue({ data: { ok: true, revoked: 1 }, error: null });
    await expect(actions.revokeCard(form({ sekolah: school, akun: account }))).rejects.toThrow('info=kartu-dicabut');
  });
});
