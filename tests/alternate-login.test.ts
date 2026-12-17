import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({
  jar: new Map<string, string>(),
  rpc: vi.fn(),
  signIn: vi.fn(),
  startSession: vi.fn(),
  ensureUser: vi.fn(),
  redirect: vi.fn((url: string) => { throw new Error(`redirect:${url}`); }),
}));
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => (m.jar.has(name) ? { name, value: m.jar.get(name) } : undefined),
    set: (name: string, value: string, options?: { maxAge?: number }) => { if (options?.maxAge === 0) m.jar.delete(name); else m.jar.set(name, value); },
  }),
  headers: async () => new Headers({ 'x-forwarded-for': '203.0.113.7', 'user-agent': 'Mozilla/5.0 (Linux; Android 14) Chrome/130' }),
}));
vi.mock('next/navigation', () => ({ redirect: m.redirect }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('../lib/supabase/admin', () => ({ createAdminClient: () => ({ rpc: m.rpc }), internalEmail: (id: string) => `${id}@akun.savora.invalid` }));
vi.mock('../lib/supabase/server', () => ({ createSupabaseClient: async () => ({ auth: { signInWithPassword: m.signIn, signOut: vi.fn() } }) }));
vi.mock('../lib/auth/student-session', async (original) => ({
  ...(await original<typeof import('../lib/auth/student-session')>()),
  startStudentSession: m.startSession,
  ensureAuthUser: m.ensureUser,
}));

const { hashPin, verifyPin, pinProblem, passwordProblem } = await import('../lib/auth/pin');
const { login } = await import('../app/login/actions');
const activation = await import('../app/aktivasi/actions');
const reset = await import('../app/pulihkan/kode/actions');
const { seal } = await import('../lib/auth/signed-cookie');

const account = 'a3000000-0000-4000-8000-000000000005';
const secret = 'rahasia-uji-yang-panjangnya-lebih-dari-32';
const form = (values: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(values)) f.set(k, v); return f; };
// Routes each RPC by name; rate limits always pass unless overridden.
function db(handlers: Record<string, unknown>) {
  m.rpc.mockImplementation(async (name: string) => ({ data: name === 'svc_note_attempt' ? true : handlers[name] ?? null, error: null }));
}
const called = (name: string) => m.rpc.mock.calls.filter(([n]) => n === name);

beforeEach(() => {
  vi.clearAllMocks();
  m.jar.clear();
  vi.stubEnv('SAVORA_AUTH_SECRET', secret);
  m.startSession.mockResolvedValue(true);
  m.ensureUser.mockResolvedValue(`${account}@akun.savora.invalid`);
  m.signIn.mockResolvedValue({ error: null });
});

describe('PIN dan kata sandi', () => {
  it('PIN disimpan sebagai hash scrypt bergaram dan diverifikasi tanpa menyimpan PIN asli', async () => {
    const a = await hashPin('482913');
    const b = await hashPin('482913');
    expect(a).toMatch(/^scrypt\$32768\$8\$1\$/);
    expect(a).not.toContain('482913');
    expect(a).not.toBe(b);
    expect(await verifyPin('482913', a)).toBe(true);
    expect(await verifyPin('482914', a)).toBe(false);
  });

  it('menolak PIN mudah ditebak dan kata sandi lemah', () => {
    for (const pin of ['111111', '123456', '654321', '12345', 'abcdef']) expect(pinProblem(pin)).not.toBeNull();
    expect(pinProblem('482913')).toBeNull();
    expect(passwordProblem('pendek', 'dewi050')).not.toBeNull();
    expect(passwordProblem('dewi050rahasia', 'dewi050')).not.toBeNull();
    expect(passwordProblem('langit biru di pagi hari', 'dewi050')).toBeNull();
  });
});

describe('login SD dengan PIN dan perangkat terdaftar', () => {
  let pinHash = '';
  beforeEach(async () => { pinHash ||= await hashPin('482913'); });

  it('PIN benar di perangkat baru tidak membuka sesi; tanpa sesi komputer kelas meminta aktivasi perangkat', async () => {
    db({ svc_username_login_target: { account_id: account, method: 'sd_pin' }, svc_pin_login_target: { ok: true, account_id: account, pin_hash: pinHash, device_ok: false } });
    await expect(login(form({ identifier: 'alya017', secret: '482913' }))).rejects.toThrow('redirect:/masuk?jenjang=sd&galat=perangkat');
    expect(m.startSession).not.toHaveBeenCalled();
    // A right PIN is not a guess: it does not count toward the lock-out.
    expect(called('svc_record_pin_result')[0][1]).toMatchObject({ p_success: true });
  });

  it('PIN benar di komputer kelas membuat permintaan izin guru, bukan sesi', async () => {
    db({ svc_username_login_target: { account_id: account, method: 'sd_pin' }, svc_pin_login_target: { ok: true, account_id: account, pin_hash: pinHash, device_ok: false },
      svc_request_classroom_session: { ok: true, id: '0b000000-0000-4000-8000-000000000001', pairing: '4821' } });
    await expect(login(form({ identifier: 'alya017', secret: '482913' }))).rejects.toThrow('redirect:/masuk/kelas');
    expect(m.startSession).not.toHaveBeenCalled();
    expect(m.jar.has('savora_kelas_minta')).toBe(true);
    expect(JSON.stringify(called('svc_request_classroom_session')[0][1])).not.toContain(m.jar.get('savora_kelas_minta') ?? 'x');
  });

  it('PIN salah dicatat sebagai kegagalan dengan pesan umum', async () => {
    db({ svc_username_login_target: { account_id: account, method: 'sd_pin' }, svc_pin_login_target: { ok: true, account_id: account, pin_hash: pinHash, device_ok: true } });
    await expect(login(form({ identifier: 'alya017', secret: '000001' }))).rejects.toThrow('redirect:/masuk?jenjang=sd&galat=masuk');
    expect(m.startSession).not.toHaveBeenCalled();
    expect(called('svc_record_pin_result')[0][1]).toMatchObject({ p_success: false });
  });

  it('PIN benar di perangkat terdaftar membuka sesi', async () => {
    m.jar.set('savora_perangkat', 'A'.repeat(43));
    db({ svc_username_login_target: { account_id: account, method: 'sd_pin' }, svc_pin_login_target: { ok: true, account_id: account, pin_hash: pinHash, device_ok: true } });
    await expect(login(form({ identifier: 'alya017', secret: '482913' }))).rejects.toThrow('redirect:/');
    expect(called('svc_pin_login_target')[0][1].p_device_hash).toMatch(/^[0-9a-f]{64}$/);
    expect(m.startSession).toHaveBeenCalledWith(account);
  });

  it('akun terkunci tidak memeriksa PIN', async () => {
    db({ svc_username_login_target: { account_id: account, method: 'sd_pin' }, svc_pin_login_target: { ok: false, reason: 'locked' } });
    await expect(login(form({ identifier: 'alya017', secret: '482913' }))).rejects.toThrow('galat=terkunci');
    expect(called('svc_record_pin_result')).toHaveLength(0);
  });

  it('kartu saja tanpa PIN atau di perangkat baru tidak memberi sesi', async () => {
    db({ svc_pin_login_target: { ok: true, account_id: account, pin_hash: pinHash, device_ok: false } });
    await expect(login(form({ kartu: 'k'.repeat(32), secret: '' }))).rejects.toThrow('galat=masuk');
    await expect(login(form({ kartu: 'k'.repeat(32), secret: '482913' }))).rejects.toThrow('galat=perangkat');
    expect(called('svc_pin_login_target')[0][1]).toMatchObject({ p_username: null });
    expect(called('svc_pin_login_target')[0][1].p_card_hash).toMatch(/^[0-9a-f]{64}$/);
    expect(m.startSession).not.toHaveBeenCalled();
  });

  it('akun SMP/SMA nama pengguna masuk dengan kata sandi lewat alamat internal', async () => {
    db({ svc_username_login_target: { account_id: account, method: 'username_password' } });
    await expect(login(form({ identifier: 'dewi050', secret: 'langit biru di pagi hari' }))).rejects.toThrow('redirect:/');
    expect(m.signIn).toHaveBeenCalledWith({ email: `${account}@akun.savora.invalid`, password: 'langit biru di pagi hari' });
  });
});

describe('aktivasi tanpa Google', () => {
  it('SD: wajib pendamping dan PIN kuat sebelum menyentuh database', async () => {
    db({});
    await expect(activation.activateSd(form({ nama: 'alya017', kode: 'ABCD-EFGH-JKMN', pin: '482913', pin2: '482913' }))).rejects.toThrow('galat=pendamping');
    await expect(activation.activateSd(form({ nama: 'alya017', kode: 'ABCD-EFGH-JKMN', pendamping: 'ya', pin: '123456', pin2: '123456' }))).rejects.toThrow('galat=pin-lemah');
    await expect(activation.activateSd(form({ nama: 'alya017', kode: 'ABCD-EFGH-JKMN', pendamping: 'ya', pin: '482913', pin2: '482914' }))).rejects.toThrow('galat=pin-beda');
    expect(m.rpc).not.toHaveBeenCalled();
  });

  it('SD: mendaftarkan perangkat ini, menyimpan hash PIN, lalu membuka Play', async () => {
    db({ svc_claim_sd_activation: { ok: true, account_id: account } });
    await expect(activation.activateSd(form({ nama: 'Alya017', kode: 'abcd efgh jkmn', pendamping: 'ya', pin: '482913', pin2: '482913' }))).rejects.toThrow('redirect:/play');
    const args = called('svc_claim_sd_activation')[0][1];
    expect(args.p_username).toBe('alya017');
    expect(args.p_code_hash).toMatch(/^[0-9a-f]{64}$/);
    expect(args.p_pin_hash).toMatch(/^scrypt\$/);
    expect(JSON.stringify(args)).not.toContain('482913');
    expect(args.p_label).toBe('Android · Chrome');
    expect(m.jar.get('savora_perangkat')).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });

  it('SMP/SMA: kode menunjukkan nama pengguna, lalu kata sandi dibuat dan Connect terbuka', async () => {
    db({ svc_preview_username_activation: { ok: true, username: 'dewi050', level: 'smp' } });
    await expect(activation.previewUsernameCode(form({ kode: 'ABCDEFGHJKMN' }))).rejects.toThrow('redirect:/aktivasi/nama-pengguna');
    expect(called('svc_claim_username_activation')).toHaveLength(0);
    db({ svc_claim_username_activation: { ok: true, account_id: account, invitation_id: 'i1', level: 'smp' } });
    await expect(activation.completeUsernameActivation(form({ sandi: 'langit biru di pagi hari', sandi2: 'langit biru di pagi hari' }))).rejects.toThrow('redirect:/connect');
    expect(m.ensureUser).toHaveBeenCalledWith(account, 'langit biru di pagi hari');
    expect(m.jar.has('savora_aktivasi_un')).toBe(false);
  });

  it('SMP/SMA: jika kata sandi gagal disimpan, kode dilepas agar tidak hangus', async () => {
    m.jar.set('savora_aktivasi_un', seal({ codeHash: 'a'.repeat(64), username: 'dewi050', level: 'smp' }, 900, secret));
    db({ svc_claim_username_activation: { ok: true, account_id: account, invitation_id: 'i1', level: 'smp' } });
    m.ensureUser.mockResolvedValueOnce(null);
    await expect(activation.completeUsernameActivation(form({ sandi: 'langit biru di pagi hari', sandi2: 'langit biru di pagi hari' }))).rejects.toThrow('galat=gagal');
    expect(called('svc_release_username_claim')[0][1]).toEqual({ p_account: account, p_invitation: 'i1' });
    expect(m.signIn).not.toHaveBeenCalled();
  });

  it('perangkat baru SD hanya terdaftar dengan kode perangkat dan pendamping', async () => {
    db({ svc_register_device: { ok: false, reason: 'invalid_code' } });
    await expect(activation.registerDevice(form({ nama: 'alya017', kode: 'ABCDEFGHJKMN', pendamping: 'ya' }))).rejects.toThrow('galat=invalid_code');
    db({ svc_register_device: { ok: true, account_id: account } });
    await expect(activation.registerDevice(form({ nama: 'alya017', kode: 'ABCDEFGHJKMN', pendamping: 'ya' }))).rejects.toThrow('redirect:/masuk?jenjang=sd&info=perangkat');
  });
});

describe('pemulihan dengan kode reset', () => {
  it('reset PIN mencabut sesi lama', async () => {
    db({ svc_reset_pin: { ok: true, account_id: account } });
    await expect(reset.resetPin(form({ nama: 'alya017', kode: 'ABCDEFGHJKMN', pendamping: 'ya', pin: '482913', pin2: '482913' }))).rejects.toThrow('redirect:/masuk?jenjang=sd&info=pulih');
    expect(called('svc_revoke_sessions')[0][1]).toEqual({ p_account: account });
  });

  it('kode reset yang sudah dipakai ditolak tanpa mengubah apa pun', async () => {
    db({ svc_claim_password_reset: { ok: false, reason: 'invalid_code' } });
    await expect(reset.resetPassword(form({ nama: 'dewi050', kode: 'ABCDEFGHJKMN', sandi: 'langit biru di pagi hari', sandi2: 'langit biru di pagi hari' }))).rejects.toThrow('galat=invalid_code');
    expect(m.ensureUser).not.toHaveBeenCalled();
    expect(called('svc_revoke_sessions')).toHaveLength(0);
  });

  it('jika kata sandi baru gagal disimpan, kode reset dilepas', async () => {
    db({ svc_claim_password_reset: { ok: true, account_id: account, invitation_id: 'r1' } });
    m.ensureUser.mockResolvedValueOnce(null);
    await expect(reset.resetPassword(form({ nama: 'dewi050', kode: 'ABCDEFGHJKMN', sandi: 'langit biru di pagi hari', sandi2: 'langit biru di pagi hari' }))).rejects.toThrow('galat=gagal');
    expect(called('svc_release_password_reset')[0][1]).toEqual({ p_account: account, p_invitation: 'r1' });
  });
});
