import { generateKeyPairSync, sign } from 'node:crypto';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Profil → Cara masuk: re-verification, linking and removing Google, adding a password.
// Mock Google provider (local RSA key); Supabase, cookies and navigation are mocked.
const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const jwk = { ...publicKey.export({ format: 'jwk' }), kid: 'kunci-uji', alg: 'RS256' };
const clientId = 'uji-savora.apps.googleusercontent.com';
const secret = 'rahasia-uji-yang-panjangnya-lebih-dari-32';
const ana = 'a4200000-0000-0000-0000-000000000001';
const caca = 'a4200000-0000-0000-0000-000000000003';

function idToken(claims: Record<string, unknown> = {}) {
  const now = Math.floor(Date.now() / 1000);
  const head = Buffer.from(JSON.stringify({ alg: 'RS256', kid: 'kunci-uji', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify({
    iss: 'https://accounts.google.com', aud: clientId, sub: 'sub-ana', email: 'ana@gmail.example',
    email_verified: true, iat: now - 5, exp: now + 600, nonce: 'nonce-uji', ...claims,
  })).toString('base64url');
  return `${head}.${body}.${sign('RSA-SHA256', Buffer.from(`${head}.${body}`), privateKey).toString('base64url')}`;
}

const m = vi.hoisted(() => ({
  jar: new Map<string, string>(),
  rpc: vi.fn(),
  user: null as { id: string } | null,
  startSession: vi.fn(),
  ensureUser: vi.fn(),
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
vi.mock('next/cache', () => ({ revalidatePath: () => undefined }));
vi.mock('../lib/supabase/admin', () => ({
  createAdminClient: () => ({ rpc: m.rpc, auth: { admin: { getUserById: async () => ({ data: { user: null } }) } } }),
  internalEmail: (id: string) => `${id}@akun.savora.invalid`,
}));
vi.mock('../lib/supabase/server', () => ({
  createSupabaseClient: async () => ({ auth: { getUser: async () => ({ data: { user: m.user } }) } }),
}));
vi.mock('../lib/auth/student-session', async (original) => ({
  ...(await original<typeof import('../lib/auth/student-session')>()),
  startStudentSession: m.startSession,
  ensureAuthUser: m.ensureUser,
}));

const { seal, unseal } = await import('../lib/auth/signed-cookie');

describe('Profil: cara masuk', async () => {
const { NextRequest } = await import('next/server');
const { POST: start } = await import('../app/auth/google/route');
const { GET: callback } = await import('../app/auth/google/callback/route');
const actions = await import('../app/profil/masuk/actions');
const { isReverified, reverifyValue } = await import('../lib/auth/reverify');

beforeEach(() => {
  vi.clearAllMocks();
  m.jar.clear();
  m.user = { id: ana };
  vi.stubEnv('GOOGLE_CLIENT_ID', clientId);
  vi.stubEnv('GOOGLE_CLIENT_SECRET', 'rahasia-klien-uji');
  vi.stubEnv('SAVORA_AUTH_SECRET', secret);
  vi.stubEnv('NEXT_PUBLIC_APP_URL', '');
  m.rpc.mockResolvedValue({ data: true, error: null });
});

function reverified(account = ana) {
  m.jar.set('savora_verifikasi', reverifyValue(account)!);
}

async function startWith(purpose: string) {
  const form = new FormData();
  form.set('tujuan', purpose);
  return start(new NextRequest('http://localhost:3000/auth/google', { method: 'POST', body: form }));
}

async function runCallback(purpose: string, account = ana, token = idToken()) {
  m.jar.set('savora_oidc', seal({ state: 's', nonce: 'nonce-uji', verifier: 'v', purpose, account }, 600, secret));
  vi.stubGlobal('fetch', vi.fn(async (url: string) => (url.includes('oauth2.googleapis.com/token')
    ? new Response(JSON.stringify({ id_token: token }))
    : new Response(JSON.stringify({ keys: [jwk] })))));
  return callback(new NextRequest('http://localhost:3000/auth/google/callback?code=c&state=s'));
}

async function act(run: () => Promise<unknown>) {
  try { await run(); } catch (error) { return String((error as Error).message).replace('redirect:', ''); }
  return null;
}

describe('verifikasi ulang', () => {
  it('bukti verifikasi terikat ke akun dan tidak berlaku untuk akun lain', async () => {
    reverified(ana);
    expect(await isReverified(ana)).toBe(true);
    expect(await isReverified(caca)).toBe(false);
  });

  it('menautkan Google tanpa verifikasi ulang ditolak sebelum ke Google', async () => {
    const res = await startWith('tautkan');
    expect(res.headers.get('location')).toContain('/profil/masuk?galat=verifikasi');
    expect(m.jar.has('savora_oidc')).toBe(false);
  });

  it('pengunjung tanpa sesi tidak bisa memulai penautan', async () => {
    m.user = null;
    reverified(ana);
    expect((await startWith('tautkan')).headers.get('location')).toContain('galat=verifikasi');
  });

  it('setelah verifikasi, transaksi Google membawa tujuan dan akun dari sesi server', async () => {
    reverified(ana);
    const res = await startWith('tautkan');
    expect(res.headers.get('location')).toContain('accounts.google.com');
    const cookie = res.cookies.get('savora_oidc')?.value;
    expect(unseal(cookie, secret)).toMatchObject({ purpose: 'tautkan', account: ana });
  });
});

describe('callback Google untuk Profil', () => {
  it('menautkan Google ke akun yang sedang masuk tanpa membuka sesi baru', async () => {
    reverified(ana);
    m.rpc.mockResolvedValueOnce({ data: { ok: true }, error: null });
    const res = await runCallback('tautkan');
    expect(res.headers.get('location')).toContain('/profil/masuk?info=tertaut');
    expect(m.rpc).toHaveBeenCalledWith('svc_link_google', expect.objectContaining({ p_account: ana, p_subject: 'sub-ana', p_google_kind: 'personal' }));
    expect(m.rpc.mock.calls.some(([name]) => name === 'svc_resolve_google_identity')).toBe(false);
    expect(m.startSession).not.toHaveBeenCalled();
  });

  it('Google milik siswa lain tidak dipindahkan', async () => {
    reverified(ana);
    m.rpc.mockResolvedValueOnce({ data: { ok: false, reason: 'identity_already_linked' }, error: null });
    expect((await runCallback('tautkan')).headers.get('location')).toContain('galat=identity_already_linked');
  });

  it('sesi berganti akun di tengah jalan: ditolak tanpa menautkan', async () => {
    reverified(caca);
    m.user = { id: caca };
    const res = await runCallback('tautkan', ana);
    expect(res.headers.get('location')).toContain('galat=verifikasi');
    expect(m.rpc).not.toHaveBeenCalled();
  });

  it('verifikasi kedaluwarsa saat kembali dari Google: tidak menautkan', async () => {
    const res = await runCallback('tautkan');
    expect(res.headers.get('location')).toContain('galat=verifikasi');
    expect(m.rpc).not.toHaveBeenCalled();
  });

  it('verifikasi dengan Google hanya diterima untuk Google milik akun ini', async () => {
    m.rpc.mockResolvedValueOnce({ data: true, error: null });
    const ok = await runCallback('verifikasi');
    expect(ok.headers.get('location')).toContain('info=terverifikasi');
    expect(unseal(ok.cookies.get('savora_verifikasi')?.value, secret)).toMatchObject({ account: ana });

    m.rpc.mockResolvedValueOnce({ data: false, error: null });
    const no = await runCallback('verifikasi');
    expect(no.headers.get('location')).toContain('galat=verifikasi');
    expect(no.cookies.get('savora_verifikasi')).toBeUndefined();
  });

  it('pembatalan di Google kembali ke Profil, bukan ke halaman masuk', async () => {
    m.jar.set('savora_oidc', seal({ state: 's', nonce: 'n', verifier: 'v', purpose: 'tautkan', account: ana }, 600, secret));
    const res = await callback(new NextRequest('http://localhost:3000/auth/google/callback?error=access_denied'));
    expect(res.headers.get('location')).toContain('/profil/masuk?galat=google-batal');
  });
});

describe('aksi Profil', () => {
  it('melepas Google perlu verifikasi ulang', async () => {
    const form = new FormData();
    form.set('id', 'b4200000-0000-0000-0000-000000000001');
    expect(await act(() => actions.unlinkGoogle(form))).toBe('/profil/masuk?galat=verifikasi');
    expect(m.rpc).not.toHaveBeenCalled();
  });

  it('cara masuk terakhir tidak bisa dilepas', async () => {
    reverified(ana);
    m.rpc.mockResolvedValueOnce({ data: { ok: false, reason: 'last_method' }, error: null });
    const form = new FormData();
    form.set('id', 'b4200000-0000-0000-0000-000000000001');
    expect(await act(() => actions.unlinkGoogle(form))).toBe('/profil/masuk?galat=cara-terakhir');
    expect(m.rpc).toHaveBeenCalledWith('svc_unlink_google', { p_account: ana, p_identity: 'b4200000-0000-0000-0000-000000000001' });
  });

  it('kata sandi lemah membatalkan penambahan cara masuk', async () => {
    reverified(ana);
    m.rpc.mockResolvedValueOnce({ data: { ok: true, username: 'ana017' }, error: null });
    const form = new FormData();
    form.set('sandi', 'ana017abcdef');
    form.set('sandi2', 'ana017abcdef');
    expect(await act(() => actions.addPassword(form))).toBe('/profil/masuk?galat=sandi-lemah');
    expect(m.rpc).toHaveBeenCalledWith('svc_release_password_login', { p_account: ana });
    expect(m.ensureUser).not.toHaveBeenCalled();
  });

  it('kata sandi baru disimpan lewat server; gagal menyimpan berarti cara masuk dibatalkan', async () => {
    reverified(ana);
    m.rpc.mockResolvedValue({ data: { ok: true, username: 'ana017' }, error: null });
    const form = new FormData();
    form.set('sandi', 'kalimat rahasia panjang');
    form.set('sandi2', 'kalimat rahasia panjang');
    m.ensureUser.mockResolvedValueOnce('x@akun.savora.invalid');
    expect(await act(() => actions.addPassword(form))).toBe('/profil/masuk?info=sandi');
    expect(m.ensureUser).toHaveBeenCalledWith(ana, 'kalimat rahasia panjang');

    m.ensureUser.mockResolvedValueOnce(null);
    expect(await act(() => actions.addPassword(form))).toBe('/profil/masuk?galat=gagal');
    expect(m.rpc).toHaveBeenCalledWith('svc_release_password_login', { p_account: ana });
  });
});
});
