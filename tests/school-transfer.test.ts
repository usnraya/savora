import { beforeEach, describe, expect, it, vi } from 'vitest';

// Pindah sekolah: the server binds the code to the signed-in account and repeats checks on confirm.
const eli = 'a5200000-0000-0000-0000-00000000000e';
const other = 'a5200000-0000-0000-0000-00000000000f';
const secret = 'rahasia-uji-yang-panjangnya-lebih-dari-32';

const m = vi.hoisted(() => ({
  jar: new Map<string, string>(),
  rpc: vi.fn(),
  user: null as { id: string } | null,
  ensureUser: vi.fn(),
  redirect: (url: string) => { throw new Error(`redirect:${url}`); },
}));
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => (m.jar.has(name) ? { name, value: m.jar.get(name) } : undefined),
    set: (name: string, value: string, options?: { maxAge?: number }) => {
      if (options?.maxAge === 0) m.jar.delete(name); else m.jar.set(name, value);
    },
  }),
  headers: async () => new Headers({ 'x-forwarded-for': '203.0.113.9' }),
}));
vi.mock('next/navigation', () => ({ redirect: m.redirect }));
vi.mock('../lib/supabase/admin', () => ({ createAdminClient: () => ({ rpc: m.rpc }), internalEmail: (id: string) => `${id}@akun.savora.invalid` }));
vi.mock('../lib/supabase/server', () => ({
  createSupabaseClient: async () => ({ auth: { getUser: async () => ({ data: { user: m.user } }) } }),
}));
vi.mock('../lib/auth/student-session', async (original) => ({
  ...(await original<typeof import('../lib/auth/student-session')>()),
  ensureAuthUser: m.ensureUser,
}));

describe('pindah sekolah', async () => {
  const actions = await import('../app/pindah/actions');
  const { readTransferStep } = await import('../lib/auth/transfer-step');
  const { sha256Hex } = await import('../lib/auth/secrets');

  beforeEach(() => {
    m.rpc.mockReset();
    m.ensureUser.mockReset();
    m.jar.clear();
    m.user = { id: eli };
    vi.stubEnv('SAVORA_AUTH_SECRET', secret);
  });

  async function act(run: () => Promise<unknown>) {
    try { await run(); } catch (error) { return String((error as Error).message).replace('redirect:', ''); }
    return null;
  }
  const form = (values: Record<string, string>) => {
    const data = new FormData();
    for (const [k, v] of Object.entries(values)) data.set(k, v);
    return data;
  };
  const rpcNamed = (name: string) => m.rpc.mock.calls.filter(([n]) => n === name);

  it('tanpa sesi diarahkan ke App', async () => {
    m.user = null;
    expect(await act(() => actions.previewTransfer(form({ kode: 'ABCD-EFGH-JKLM' })))).toBe('/app');
  });

  it('kode berformat salah ditolak tanpa menghubungi database', async () => {
    expect(await act(() => actions.previewTransfer(form({ kode: '12' })))).toBe('/pindah?galat=invalid_code');
    expect(m.rpc).not.toHaveBeenCalled();
  });

  it('pratinjau memakai hash kode dan akun dari sesi, lalu menyimpan langkah terikat akun', async () => {
    m.rpc.mockResolvedValueOnce({ data: true, error: null }).mockResolvedValueOnce({ data: true, error: null });
    m.rpc.mockResolvedValueOnce({ data: { ok: true, school: 'SMA Fiktif', level: 'sma', needs_password: false }, error: null });
    expect(await act(() => actions.previewTransfer(form({ kode: 'abcd efgh jklm' })))).toBe('/pindah');
    expect(rpcNamed('svc_preview_transfer')[0][1]).toEqual({ p_account: eli, p_code_hash: sha256Hex('ABCDEFGHJKLM') });
    expect(JSON.stringify(m.rpc.mock.calls)).not.toContain('ABCDEFGHJKLM');
    expect(await readTransferStep(eli)).toMatchObject({ account: eli });
    expect(await readTransferStep(other)).toBeNull();
  });

  it('masih terdaftar di sekolah lama: alasan jelas, tidak ada langkah tersimpan', async () => {
    m.rpc.mockResolvedValueOnce({ data: true, error: null }).mockResolvedValueOnce({ data: true, error: null });
    m.rpc.mockResolvedValueOnce({ data: { ok: false, reason: 'still_enrolled' }, error: null });
    expect(await act(() => actions.previewTransfer(form({ kode: 'ABCDEFGHJKLM' })))).toBe('/pindah?galat=still_enrolled');
    expect(m.jar.has('savora_pindah')).toBe(false);
  });

  async function stepFor(account: string) {
    m.user = { id: account };
    m.rpc.mockResolvedValueOnce({ data: true, error: null }).mockResolvedValueOnce({ data: true, error: null });
    m.rpc.mockResolvedValueOnce({ data: { ok: true, level: 'sma' }, error: null });
    await act(() => actions.previewTransfer(form({ kode: 'ABCDEFGHJKLM' })));
    m.rpc.mockReset();
  }

  it('langkah milik akun lain tidak bisa dikonfirmasi', async () => {
    await stepFor(other);
    m.user = { id: eli };
    expect(await act(() => actions.confirmTransfer(form({})))).toBe('/pindah');
    expect(rpcNamed('svc_transfer_account')).toHaveLength(0);
  });

  it('perlu kata sandi: kata sandi lemah ditolak sebelum memindahkan apa pun', async () => {
    await stepFor(eli);
    m.rpc.mockResolvedValueOnce({ data: { ok: true, level: 'sma', needs_password: true, username: 'eli017' }, error: null });
    expect(await act(() => actions.confirmTransfer(form({ sandi: 'eli017-panjang', sandi2: 'eli017-panjang' })))).toBe('/pindah?galat=sandi-lemah');
    expect(m.ensureUser).not.toHaveBeenCalled();
    expect(rpcNamed('svc_transfer_account')).toHaveLength(0);
  });

  it('perlu kata sandi: disimpan dulu, lalu pindah dalam satu transaksi dan menuju beranda', async () => {
    await stepFor(eli);
    m.rpc.mockResolvedValueOnce({ data: { ok: true, level: 'sma', needs_password: true, username: 'eli017' }, error: null });
    m.rpc.mockResolvedValueOnce({ data: { ok: true, level: 'sma' }, error: null });
    m.ensureUser.mockResolvedValueOnce('x@akun.savora.invalid');
    expect(await act(() => actions.confirmTransfer(form({ sandi: 'kalimat rahasia panjang', sandi2: 'kalimat rahasia panjang' })))).toBe('/app');
    expect(m.ensureUser).toHaveBeenCalledWith(eli, 'kalimat rahasia panjang');
    expect(rpcNamed('svc_transfer_account')[0][1]).toMatchObject({ p_account: eli, p_password_ready: true });
    expect(m.jar.has('savora_pindah')).toBe(false);
  });

  it('kalah balapan (kode sudah dipakai) tidak membuka apa pun', async () => {
    await stepFor(eli);
    m.rpc.mockResolvedValueOnce({ data: { ok: true, level: 'sma', needs_password: false }, error: null });
    m.rpc.mockResolvedValueOnce({ data: { ok: false, reason: 'invalid_code' }, error: null });
    expect(await act(() => actions.confirmTransfer(form({})))).toBe('/pindah?galat=invalid_code');
  });
});
