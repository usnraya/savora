import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({
  redirect: vi.fn((url: string) => { throw new Error(`redirect:${url}`); }),
  rpc: vi.fn(),
  user: { id: 'u1' } as { id: string } | null,
}));
vi.mock('next/navigation', () => ({ redirect: m.redirect }));
vi.mock('@/lib/supabase/server', () => ({
  createSupabaseClient: async () => ({ auth: { getUser: async () => ({ data: { user: m.user } }) }, rpc: m.rpc }),
}));

const { switchLevel } = await import('../app/jenjang/actions');
const form = (values: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(values)) f.set(k, v); return f; };
const run = (f: FormData) => switchLevel(f).then(() => 'tanpa-redirect', (e: Error) => e.message);

describe('ganti jenjang tanpa masuk lagi (migrasi 35)', () => {
  beforeEach(() => { vi.clearAllMocks(); m.user = { id: 'u1' }; });

  it('jenjang tidak dikenal atau kelas kosong tidak memanggil database', async () => {
    expect(await run(form({ jenjang: 'admin', grade: '8' }))).toBe('redirect:/jenjang?galat=invalid_grade');
    expect(await run(form({ jenjang: 'smp', grade: 'x' }))).toBe('redirect:/jenjang?galat=invalid_grade');
    expect(m.rpc).not.toHaveBeenCalled();
  });

  it('tanpa sesi kembali ke layar masuk', async () => {
    m.user = null;
    expect(await run(form({ jenjang: 'smp', grade: '8' }))).toBe('redirect:/app');
    expect(m.rpc).not.toHaveBeenCalled();
  });

  it('berhasil: database memutuskan, lalu ke beranda jenjang baru', async () => {
    m.rpc.mockResolvedValue({ data: { ok: true, level: 'sma' }, error: null });
    expect(await run(form({ jenjang: 'sma', grade: '11' }))).toBe('redirect:/rise');
    expect(m.rpc).toHaveBeenCalledWith('switch_my_level', { p_level: 'sma', p_grade: 11 });
  });

  it('akun dari sekolah ditolak database dengan pesan tetap', async () => {
    m.rpc.mockResolvedValue({ data: { ok: false, reason: 'school_managed' }, error: null });
    expect(await run(form({ jenjang: 'sd', grade: '4' }))).toBe('redirect:/jenjang?ke=sd&galat=school_managed');
    m.rpc.mockResolvedValue({ data: null, error: { message: 'x' } });
    expect(await run(form({ jenjang: 'sd', grade: '4' }))).toBe('redirect:/jenjang?ke=sd&galat=gagal');
  });
});
