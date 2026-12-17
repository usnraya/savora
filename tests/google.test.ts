import { generateKeyPairSync, sign } from 'node:crypto';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Mock Google provider: a local RSA key signs ID tokens; no request reaches Google.
const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const other = generateKeyPairSync('rsa', { modulusLength: 2048 });
const jwk = { ...publicKey.export({ format: 'jwk' }), kid: 'kunci-uji', alg: 'RS256' };
const keys = async (kid: string) => (kid === 'kunci-uji' ? jwk : null);
const clientId = 'uji-savora.apps.googleusercontent.com';
const now = Date.UTC(2026, 11, 15, 12) ;
const sec = Math.floor(now / 1000);

function token(claims: Record<string, unknown>, opts: { alg?: string; key?: typeof privateKey; kid?: string } = {}) {
  const head = Buffer.from(JSON.stringify({ alg: opts.alg ?? 'RS256', kid: opts.kid ?? 'kunci-uji', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify({
    iss: 'https://accounts.google.com', aud: clientId, sub: '1234567890', email: 'Bima@gmail.example',
    email_verified: true, iat: sec - 10, exp: sec + 3600, nonce: 'nonce-uji', ...claims,
  })).toString('base64url');
  const signature = sign('RSA-SHA256', Buffer.from(`${head}.${body}`), opts.key ?? privateKey).toString('base64url');
  return `${head}.${body}.${signature}`;
}

const { verifyIdToken, authorizeUrl, newTransaction } = await import('../lib/auth/google');
const { seal, unseal } = await import('../lib/auth/signed-cookie');

describe('verifikasi token Google di server (provider tiruan)', () => {
  const verifyWith = (t: string, nonce = 'nonce-uji') => verifyIdToken(t, { clientId, nonce, keys, now });

  it('menerima token sah dan membedakan Google pribadi dari institusi hanya lewat klaim hd', async () => {
    const personal = await verifyWith(token({}));
    expect(personal).toMatchObject({ issuer: 'https://accounts.google.com', subject: '1234567890', email: 'bima@gmail.example', kind: 'personal', hostedDomain: null });
    const school = await verifyWith(token({ email: 'citra@sekolah.example', hd: 'Sekolah.example' }));
    expect(school).toMatchObject({ kind: 'institution', hostedDomain: 'sekolah.example' });
    // Email suffix alone does not make an institution account.
    expect((await verifyWith(token({ email: 'x@sekolah.example' }))).kind).toBe('personal');
  });

  it.each([
    ['penerbit salah', token({ iss: 'https://evil.example' }), 'id_token_issuer'],
    ['audience salah', token({ aud: 'lain.apps.googleusercontent.com' }), 'id_token_audience'],
    ['kedaluwarsa', token({ exp: sec - 120 }), 'id_token_expired'],
    ['nonce salah', token({ nonce: 'lain' }), 'id_token_nonce'],
    ['tanda tangan kunci lain', token({}, { key: other.privateKey }), 'id_token_signature'],
    ['kunci tidak dikenal', token({}, { kid: 'asing' }), 'id_token_key'],
    ['alg none', token({}, { alg: 'none' }), 'id_token_alg'],
  ])('menolak token: %s', async (_name, t, reason) => {
    await expect(verifyWith(t)).rejects.toThrow(reason);
  });

  it('URL otorisasi memakai state, nonce, PKCE S256, dan pilihan akun', () => {
    const tx = newTransaction();
    const url = new URL(authorizeUrl({ clientId, clientSecret: 'x' }, 'http://localhost:3000/auth/google/callback', tx));
    expect(url.searchParams.get('state')).toBe(tx.state);
    expect(url.searchParams.get('nonce')).toBe(tx.nonce);
    expect(url.searchParams.get('code_challenge_method')).toBe('S256');
    expect(url.searchParams.get('code_challenge')).not.toBe(tx.verifier);
    expect(url.searchParams.get('prompt')).toBe('select_account');
    expect(url.searchParams.get('scope')).toBe('openid email');
  });
});

describe('cookie bertanda tangan', () => {
  const secret = 'rahasia-uji-yang-panjangnya-lebih-dari-32';
  it('menolak perubahan isi dan masa berlaku habis', () => {
    const value = seal({ subject: 'a' }, 60, secret, now);
    expect(unseal(value, secret, now)?.subject).toBe('a');
    const [body, sig] = value.split('.');
    const forged = Buffer.from(JSON.stringify({ subject: 'b', exp: sec + 60 })).toString('base64url');
    expect(unseal(`${forged}.${sig}`, secret, now)).toBeNull();
    expect(unseal(`${body}.${sig}`, 'rahasia-lain-yang-panjangnya-lebih-dari-32', now)).toBeNull();
    expect(unseal(value, secret, now + 61_000)).toBeNull();
  });
});

// ---------------------------------------------------------------------------------------------
// Callback and activation actions with mocked Supabase, cookies and Google token endpoint.
// ---------------------------------------------------------------------------------------------
const m = vi.hoisted(() => ({
  jar: new Map<string, string>(),
  rpc: vi.fn(),
  startSession: vi.fn(),
  redirect: vi.fn((url: string) => { throw new Error(`redirect:${url}`); }),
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
vi.mock('../lib/supabase/server', () => ({ createSupabaseClient: async () => null }));
vi.mock('../lib/auth/student-session', async (original) => ({
  ...(await original<typeof import('../lib/auth/student-session')>()),
  startStudentSession: m.startSession,
}));

describe('alur aktivasi Google', async () => {
  const { NextRequest } = await import('next/server');
  const { GET: callback } = await import('../app/auth/google/callback/route');
  const actions = await import('../app/aktivasi/google/actions');
  const secret = 'rahasia-uji-yang-panjangnya-lebih-dari-32';

  beforeEach(() => {
    vi.clearAllMocks();
    m.jar.clear();
    vi.stubEnv('GOOGLE_CLIENT_ID', clientId);
    vi.stubEnv('GOOGLE_CLIENT_SECRET', 'rahasia-klien-uji');
    vi.stubEnv('SAVORA_AUTH_SECRET', secret);
    m.startSession.mockResolvedValue(true);
  });

  async function runCallback(query: string, idToken = token({}, {})) {
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      if (url.includes('oauth2.googleapis.com/token')) return new Response(JSON.stringify({ id_token: idToken, access_token: 'dibuang' }));
      return new Response(JSON.stringify({ keys: [jwk] }));
    }));
    return callback(new NextRequest(`http://localhost:3000/auth/google/callback?${query}`));
  }

  function startTx(state = 'state-uji', extra: Record<string, unknown> = {}) {
    m.jar.set('savora_oidc', seal({ state, nonce: 'nonce-uji', verifier: 'v', ...extra }, 600, secret));
  }

  it('pembatalan Google kembali ke halaman masuk tanpa sesi', async () => {
    const res = await runCallback('error=access_denied');
    expect(res.headers.get('location')).toContain('/masuk?galat=google-batal');
    expect(m.startSession).not.toHaveBeenCalled();
  });

  it('state tidak cocok atau transaksi kedaluwarsa ditolak', async () => {
    startTx('state-lain');
    expect((await runCallback('code=c&state=state-uji')).headers.get('location')).toContain('galat=sesi-habis');
    m.jar.clear();
    expect((await runCallback('code=c&state=state-uji')).headers.get('location')).toContain('galat=sesi-habis');
  });

  it('identitas tertaut langsung membuka sesi tanpa kode', async () => {
    startTx();
    m.rpc.mockResolvedValueOnce({ data: { linked: true, account_id: '73000000-0000-0000-0000-000000000001', status: { state: 'active', level: 'smp' } }, error: null });
    const res = await runCallback('code=c&state=state-uji', token({ iat: Math.floor(Date.now() / 1000) - 5, exp: Math.floor(Date.now() / 1000) + 600 }));
    expect(res.headers.get('location')).toBe('http://localhost:3000/app');
    expect(m.startSession).toHaveBeenCalledWith('73000000-0000-0000-0000-000000000001');
    expect(m.jar.has('savora_aktivasi')).toBe(false);
  });

  it('orang tua (wali) hanya mendapat cookie wali, tidak pernah sesi siswa', async () => {
    startTx('state-uji', { purpose: 'wali', next: 'daftar' });
    const res = await runCallback('code=c&state=state-uji', token({ iat: Math.floor(Date.now() / 1000) - 5, exp: Math.floor(Date.now() / 1000) + 600 }));
    expect(res.headers.get('location')).toBe('http://localhost:3000/daftar/sd');
    expect(m.jar.has('savora_wali')).toBe(true);
    expect(m.jar.has('savora_aktivasi')).toBe(false);
    expect(m.rpc).not.toHaveBeenCalled();
    expect(m.startSession).not.toHaveBeenCalled();
  });

  it('dari halaman SMA, Google yang belum terdaftar menuju daftar dengan jenjang SMA terpilih', async () => {
    startTx('state-uji', { level: 'sma' });
    m.rpc.mockResolvedValueOnce({ data: { linked: false, account_id: null }, error: null });
    const res = await runCallback('code=c&state=state-uji', token({ iat: Math.floor(Date.now() / 1000) - 5, exp: Math.floor(Date.now() / 1000) + 600 }));
    expect(res.headers.get('location')).toBe('http://localhost:3000/daftar?jenjang=sma');
    expect(m.startSession).not.toHaveBeenCalled();
  });

  it('akun ditangguhkan tidak mendapat sesi', async () => {
    startTx();
    m.rpc.mockResolvedValueOnce({ data: { linked: true, account_id: 'x', status: { state: 'suspended' } }, error: null });
    const res = await runCallback('code=c&state=state-uji', token({ iat: Math.floor(Date.now() / 1000) - 5, exp: Math.floor(Date.now() / 1000) + 600 }));
    expect(res.headers.get('location')).toContain('galat=akun-nonaktif');
    expect(m.startSession).not.toHaveBeenCalled();
  });

  it('identitas belum tertaut hanya mendapat sesi aktivasi, bukan akun baru atau sesi siswa', async () => {
    startTx();
    m.rpc.mockResolvedValueOnce({ data: { linked: false }, error: null });
    const res = await runCallback('code=c&state=state-uji', token({ iat: Math.floor(Date.now() / 1000) - 5, exp: Math.floor(Date.now() / 1000) + 600 }));
    expect(res.headers.get('location')).toBe('http://localhost:3000/daftar');
    expect(m.startSession).not.toHaveBeenCalled();
    expect(m.rpc).toHaveBeenCalledTimes(1);
    expect(m.rpc.mock.calls[0][0]).toBe('svc_resolve_google_identity');
    expect(unseal(m.jar.get('savora_aktivasi'), secret)?.subject).toBe('1234567890');
  });

  it('akun Google baru langsung ke daftar singkat; galat kembali ke layar masuk', async () => {
    const fresh = token({ iat: Math.floor(Date.now() / 1000) - 5, exp: Math.floor(Date.now() / 1000) + 600 });
    startTx('state-uji', { level: 'smp' });
    m.rpc.mockResolvedValueOnce({ data: { linked: false }, error: null });
    const res = await runCallback('code=c&state=state-uji', fresh);
    expect(res.headers.get('location')).toBe('http://localhost:3000/daftar?jenjang=smp');
    expect(m.startSession).not.toHaveBeenCalled();
    expect(unseal(m.jar.get('savora_aktivasi'), secret)?.subject).toBe('1234567890');

    startTx('state-uji', { level: 'smp' });
    expect((await runCallback('error=access_denied')).headers.get('location')).toContain('/masuk?galat=google-batal');
    // Every level has self sign-up (migration 35); an unknown level opens the plain sign-up screen.
    startTx('state-uji', { level: 'sma' });
    m.rpc.mockResolvedValueOnce({ data: { linked: false }, error: null });
    expect((await runCallback('code=c&state=state-uji', fresh)).headers.get('location')).toBe('http://localhost:3000/daftar?jenjang=sma');
    startTx('state-uji', { level: 'admin' });
    m.rpc.mockResolvedValueOnce({ data: { linked: false }, error: null });
    expect((await runCallback('code=c&state=state-uji', fresh)).headers.get('location')).toBe('http://localhost:3000/daftar');
  });

  function activation(extra: Record<string, unknown> = {}) {
    m.jar.set('savora_aktivasi', seal({ id: 'a1', issuer: 'https://accounts.google.com', subject: 'sub-bima', email: 'bima@gmail.example', emailVerified: true, hostedDomain: null, kind: 'personal', ...extra }, 900, secret));
  }
  const form = (kode: string) => { const f = new FormData(); f.set('kode', kode); return f; };

  it('kode berformat salah ditolak sebelum menghubungi database', async () => {
    activation();
    await expect(actions.submitCode(form('12'))).rejects.toThrow('redirect:/aktivasi/google?galat=invalid_code');
    expect(m.rpc).not.toHaveBeenCalled();
  });

  it('kode diperiksa sebagai hash tanpa dikonsumsi, lalu meminta konfirmasi', async () => {
    activation();
    m.rpc.mockResolvedValueOnce({ data: true, error: null }).mockResolvedValueOnce({ data: true, error: null })
      .mockResolvedValueOnce({ data: { ok: true, level: 'smp' }, error: null });
    await expect(actions.submitCode(form('abcd-efgh-jkmn'))).rejects.toThrow('redirect:/aktivasi/google');
    const check = m.rpc.mock.calls.find(([name]) => name === 'svc_check_activation');
    expect(check?.[1].p_code_hash).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(m.rpc.mock.calls)).not.toContain('ABCDEFGHJKMN');
    expect(m.rpc.mock.calls.some(([name]) => name === 'svc_claim_google_activation')).toBe(false);
    expect(unseal<{ level: string }>(m.jar.get('savora_aktivasi'), secret)?.level).toBe('smp');
  });

  it('Gmail pribadi yang dilarang memberi alasan dan tetap di sesi aktivasi', async () => {
    activation();
    m.rpc.mockResolvedValueOnce({ data: true, error: null }).mockResolvedValueOnce({ data: true, error: null })
      .mockResolvedValueOnce({ data: { ok: false, reason: 'personal_google_not_allowed' }, error: null });
    await expect(actions.submitCode(form('ABCDEFGHJKMN'))).rejects.toThrow('galat=personal_google_not_allowed');
    expect(m.jar.has('savora_aktivasi')).toBe(true);
  });

  it('terlalu banyak percobaan dihentikan', async () => {
    activation();
    m.rpc.mockResolvedValue({ data: false, error: null });
    await expect(actions.submitCode(form('ABCDEFGHJKMN'))).rejects.toThrow('galat=terlalu-sering');
    expect(m.rpc.mock.calls.some(([name]) => name === 'svc_check_activation')).toBe(false);
  });

  it('konfirmasi berhasil membuka Connect dan menghapus sesi aktivasi', async () => {
    activation({ codeHash: 'a'.repeat(64), level: 'smp' });
    m.rpc.mockResolvedValueOnce({ data: { ok: true, account_id: '73000000-0000-0000-0000-000000000001', level: 'smp' }, error: null });
    await expect(actions.confirmLink()).rejects.toThrow('redirect:/connect');
    expect(m.startSession).toHaveBeenCalledWith('73000000-0000-0000-0000-000000000001');
    expect(m.jar.has('savora_aktivasi')).toBe(false);
  });

  it('kalah balapan (kode sudah dipakai) tidak membuka sesi', async () => {
    activation({ codeHash: 'a'.repeat(64), level: 'sma' });
    m.rpc.mockResolvedValueOnce({ data: { ok: false, reason: 'invalid_code' }, error: null });
    await expect(actions.confirmLink()).rejects.toThrow('galat=invalid_code');
    expect(m.startSession).not.toHaveBeenCalled();
    expect(unseal<{ codeHash?: string }>(m.jar.get('savora_aktivasi'), secret)?.codeHash).toBeUndefined();
  });

  it('tanpa sesi aktivasi, konfirmasi tidak memanggil database', async () => {
    await expect(actions.confirmLink()).rejects.toThrow('redirect:/aktivasi/google');
    expect(m.rpc).not.toHaveBeenCalled();
  });

  it('sesi aktivasi tidak diterima API siswa: requireRole tetap menolak', async () => {
    activation({ codeHash: 'a'.repeat(64), level: 'smp' });
    const { requireRole } = await import('../lib/auth/authorize');
    await expect(requireRole('student_smp')).rejects.toThrow('Forbidden');
  });
});

describe('pendaftaran mandiri semua jenjang (migrasi 27, 32, 35)', async () => {
  const { registerSelf } = await import('../app/daftar/actions');
  const { writeActivation } = await import('../lib/auth/student-session');
  const identity = { id: 'a1', issuer: 'https://accounts.google.com', subject: 'sub-uji', email: 'uji@contoh.example', emailVerified: true, hostedDomain: null, kind: 'personal' as const };
  const form = (fields: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(fields)) f.set(k, v); return f; };
  const runAs = (level: string, f: FormData) => { f.set('jenjang', level); return registerSelf(f).then(() => 'tanpa-redirect', (e: Error) => e.message); };
  const run = (f: FormData) => runAs('smp', f);

  beforeEach(() => {
    vi.clearAllMocks();
    m.jar.clear();
    vi.stubEnv('SAVORA_AUTH_SECRET', 'rahasia-uji-yang-panjangnya-lebih-dari-32');
    m.startSession.mockResolvedValue(true);
  });

  it('tanpa sesi Google yang terverifikasi tidak ada pendaftaran', async () => {
    expect(await run(form({ grade: '8', city: '3273', setuju: 'on' }))).toBe('redirect:/daftar?jenjang=smp&kelas=8');
    expect(m.rpc).not.toHaveBeenCalled();
  });

  it('kelas, kota, dan persetujuan diperiksa sebelum memanggil database', async () => {
    await writeActivation(identity);
    for (const bad of [{ grade: '6', city: '3273', setuju: 'on' }, { grade: '8', city: '32', setuju: 'on' }, { grade: '8', city: '3273' }] as Record<string, string>[]) {
      expect(await run(form(bad))).toMatch(/^redirect:\/daftar\?jenjang=smp(&kelas=8)?&galat=isian$/);
    }
    expect(m.rpc).not.toHaveBeenCalled();
  });

  it('mendaftar dengan identitas dari cookie server, lalu ke layar Siap', async () => {
    await writeActivation(identity);
    m.rpc.mockImplementation(async (fn: string) => (fn === 'svc_note_attempt' ? { data: true, error: null } : { data: { ok: true, account_id: '11111111-1111-4111-8111-111111111111' }, error: null }));
    expect(await run(form({ grade: '8', city: '3273', setuju: 'on', subject: 'sub-palsu' }))).toBe('redirect:/daftar/siap');
    expect(m.rpc).toHaveBeenCalledWith('svc_self_register', expect.objectContaining({ p_level: 'smp', p_subject: 'sub-uji', p_grade: 8, p_city: '3273', p_email_verified: true }));
    expect(m.startSession).toHaveBeenCalledWith('11111111-1111-4111-8111-111111111111');
    expect(m.jar.has('savora_aktivasi')).toBe(false);
  });

  it('akun Google yang sudah terdaftar dan batas percobaan memberi pesan tetap', async () => {
    await writeActivation(identity);
    m.rpc.mockImplementation(async (fn: string) => (fn === 'svc_note_attempt' ? { data: true, error: null } : { data: { ok: false, reason: 'identity_already_linked' }, error: null }));
    expect(await run(form({ grade: '7', city: '3578', setuju: 'on' }))).toBe('redirect:/daftar?jenjang=smp&kelas=7&galat=identity_already_linked');
    m.rpc.mockResolvedValue({ data: false, error: null });
    expect(await run(form({ grade: '7', city: '3578', setuju: 'on' }))).toBe('redirect:/daftar?jenjang=smp&kelas=7&galat=terlalu-sering');
    expect(m.startSession).not.toHaveBeenCalled();
  });

  it('SMA hanya menerima kelas 10 sampai 12', async () => {
    await writeActivation(identity);
    const sma = (f: FormData) => runAs('sma', f);
    expect(await sma(form({ grade: '9', city: '3273', setuju: 'on' }))).toBe('redirect:/daftar?jenjang=sma&galat=isian');
    expect(m.rpc).not.toHaveBeenCalled();
    m.rpc.mockImplementation(async (fn: string) => (fn === 'svc_note_attempt' ? { data: true, error: null } : { data: { ok: true, account_id: '11111111-1111-4111-8111-111111111111' }, error: null }));
    expect(await sma(form({ grade: '11', city: '3273', setuju: 'on' }))).toBe('redirect:/daftar/siap');
    expect(m.rpc).toHaveBeenCalledWith('svc_self_register', expect.objectContaining({ p_level: 'sma', p_grade: 11 }));
  });

  it('SD juga bisa daftar dengan Google, hanya kelas 1 sampai 6; jenjang lain ditolak', async () => {
    await writeActivation(identity);
    expect(await runAs('sd', form({ grade: '7', city: '3273', setuju: 'on' }))).toBe('redirect:/daftar?jenjang=sd&galat=isian');
    expect(await runAs('admin', form({ grade: '3', city: '3273', setuju: 'on' }))).toBe('redirect:/daftar');
    expect(m.rpc).not.toHaveBeenCalled();
    m.rpc.mockImplementation(async (fn: string) => (fn === 'svc_note_attempt' ? { data: true, error: null } : { data: { ok: true, account_id: '11111111-1111-4111-8111-111111111111' }, error: null }));
    expect(await runAs('sd', form({ grade: '3', city: '3273', setuju: 'on' }))).toBe('redirect:/daftar/siap');
    expect(m.rpc).toHaveBeenCalledWith('svc_self_register', expect.objectContaining({ p_level: 'sd', p_grade: 3 }));
  });
});

describe('pendaftaran SD bersama orang tua (migrasi 32)', async () => {
  const { registerSd } = await import('../app/daftar/sd/actions');
  const { writeGuardian } = await import('../lib/auth/guardian');
  const parent = { issuer: 'https://accounts.google.com', subject: 'wali-uji', email: 'wali@contoh.example', emailVerified: true, hostedDomain: null, kind: 'personal' as const };
  const form = (fields: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(fields)) f.set(k, v); return f; };
  const run = (f: FormData) => registerSd(f).then(() => 'tanpa-redirect', (e: Error) => e.message);
  const good = { grade: '3', city: '3273', pendamping: 'ya', pin: '470213', pin2: '470213' };

  beforeEach(() => {
    vi.clearAllMocks();
    m.jar.clear();
    vi.stubEnv('SAVORA_AUTH_SECRET', 'rahasia-uji-yang-panjangnya-lebih-dari-32');
    m.startSession.mockResolvedValue(true);
  });

  it('tanpa Google orang tua tidak ada pendaftaran', async () => {
    expect(await run(form(good))).toBe('redirect:/daftar/sd');
    expect(m.rpc).not.toHaveBeenCalled();
  });

  it('kelas, persetujuan, dan PIN diperiksa sebelum database', async () => {
    await writeGuardian(parent);
    expect(await run(form({ ...good, grade: '7' }))).toBe('redirect:/daftar/sd?galat=isian');
    expect(await run(form({ ...good, pendamping: '' }))).toBe('redirect:/daftar/sd?galat=isian');
    expect(await run(form({ ...good, pin: '123456', pin2: '123456' }))).toBe('redirect:/daftar/sd?galat=pin-lemah');
    expect(await run(form({ ...good, pin2: '470214' }))).toBe('redirect:/daftar/sd?galat=pin-beda');
    expect(m.rpc).not.toHaveBeenCalled();
  });

  it('membuat akun anak, mengakhiri sesi wali, dan menampilkan nama pengguna sekali', async () => {
    await writeGuardian(parent);
    m.rpc.mockImplementation(async (fn: string) => (fn === 'svc_note_attempt' ? { data: true, error: null }
      : { data: { ok: true, account_id: '11111111-1111-4111-8111-111111111111', username: 'rubah4821' }, error: null }));
    expect(await run(form(good))).toBe('redirect:/hubungkan-sekolah?baru=1');
    expect(m.rpc).toHaveBeenCalledWith('svc_self_register_sd', expect.objectContaining({
      p_subject: 'wali-uji', p_grade: 3, p_city: '3273', p_pin_hash: expect.stringMatching(/^scrypt\$/), p_device_hash: expect.stringMatching(/^[0-9a-f]{64}$/),
    }));
    expect(m.jar.has('savora_wali')).toBe(false);
    expect(m.jar.get('savora_nama_baru')).toBe('rubah4821');
    expect(m.startSession).toHaveBeenCalledWith('11111111-1111-4111-8111-111111111111');
  });

  it('akun Google siswa tidak bisa menjadi wali', async () => {
    await writeGuardian(parent);
    m.rpc.mockImplementation(async (fn: string) => (fn === 'svc_note_attempt' ? { data: true, error: null } : { data: { ok: false, reason: 'guardian_is_student' }, error: null }));
    expect(await run(form(good))).toBe('redirect:/daftar/sd?galat=guardian_is_student');
    expect(m.startSession).not.toHaveBeenCalled();
  });
});
