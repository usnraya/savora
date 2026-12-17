import { beforeEach, describe, expect, it, vi } from 'vitest';

// Full classroom-computer flow from the student's browser: request -> status -> claim -> bound
// session with an expiry cookie. The teacher's approval is a database step (see
// supabase/tests/classroom_sessions.sql); here the database answers are simulated.
const m = vi.hoisted(() => ({
  jar: new Map<string, string>(),
  rpc: vi.fn(),
  startSession: vi.fn(),
  getSession: vi.fn(),
  signOut: vi.fn(),
}));
vi.mock('server-only', () => ({}));
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => (m.jar.has(name) ? { name, value: m.jar.get(name) } : undefined),
    set: (name: string, value: string, options?: { maxAge?: number }) => { if (options?.maxAge === 0) m.jar.delete(name); else m.jar.set(name, value); },
  }),
  headers: async () => new Headers({ 'user-agent': 'Mozilla/5.0 (Windows NT 10.0) Chrome/130' }),
}));
vi.mock('../lib/supabase/admin', () => ({ createAdminClient: () => ({ rpc: m.rpc }) }));
vi.mock('../lib/supabase/server', () => ({ createSupabaseClient: async () => ({ auth: { getSession: m.getSession, signOut: m.signOut } }) }));
vi.mock('../lib/auth/student-session', () => ({ startStudentSession: m.startSession }));

const classroom = await import('../lib/auth/classroom');

const account = 'a3000000-0000-4000-8000-000000000009';
const requestId = 'c1000000-0000-4000-8000-000000000001';
const sessionId = 'd1000000-0000-4000-8000-000000000001';
const jwt = (claims: object) => `x.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.y`;

function db(handlers: Record<string, unknown>) {
  m.rpc.mockImplementation(async (name: string) => ({ data: handlers[name] ?? null, error: null }));
}

beforeEach(() => {
  vi.clearAllMocks();
  m.jar.clear();
  vi.stubEnv('SAVORA_AUTH_SECRET', 'rahasia-uji-yang-panjangnya-lebih-dari-32');
  m.startSession.mockResolvedValue(true);
  m.signOut.mockResolvedValue({});
  m.getSession.mockResolvedValue({ data: { session: { access_token: jwt({ session_id: sessionId }) } } });
});

describe('komputer kelas', () => {
  it('permintaan hanya menyimpan hash rahasia; cookie browser menyimpan rahasianya', async () => {
    db({ svc_request_classroom_session: { ok: true, id: requestId } });
    expect(await classroom.requestClassroomSession(account)).toBe(true);
    const [, args] = m.rpc.mock.calls[0];
    expect(args.p_secret_hash).toMatch(/^[0-9a-f]{64}$/);
    expect(m.jar.has(classroom.classroomRequestCookie)).toBe(true);
    const read = await classroom.readClassroomRequest();
    expect(read).toEqual({ id: requestId, secretHash: args.p_secret_hash });
  });

  it('komputer lain tanpa cookie permintaan tidak bisa melihat status atau mengklaim', async () => {
    db({ svc_classroom_status: { status: 'approved' }, svc_claim_classroom_session: { ok: true, account_id: account, expires_at: new Date(Date.now() + 3600e3).toISOString() } });
    expect(await classroom.classroomStatus()).toBeNull();
    expect(await classroom.claimClassroomSession()).toBe(false);
    expect(m.rpc).not.toHaveBeenCalled();
    expect(m.startSession).not.toHaveBeenCalled();
  });

  it('setelah guru setuju: sesi dibuka, diikat ke permintaan, dan cookie waktu habis dipasang', async () => {
    db({ svc_request_classroom_session: { ok: true, id: requestId } });
    await classroom.requestClassroomSession(account);
    const expires = new Date(Date.now() + 45 * 60e3).toISOString();
    db({
      svc_classroom_status: { status: 'approved', pairing: '4821' },
      svc_claim_classroom_session: { ok: true, account_id: account, expires_at: expires },
      svc_bind_classroom_session: true,
    });
    expect(await classroom.classroomStatus()).toEqual({ status: 'approved', pairing: '4821' });
    expect(await classroom.claimClassroomSession()).toBe(true);
    expect(m.startSession).toHaveBeenCalledWith(account);
    const bind = m.rpc.mock.calls.find(([name]) => name === 'svc_bind_classroom_session');
    expect(bind?.[1]).toMatchObject({ p_request: requestId, p_session: sessionId });
    expect(m.jar.get(classroom.classroomExpiryCookie)).toBe(String(new Date(expires).getTime()));
    expect(m.jar.has(classroom.classroomRequestCookie)).toBe(false);
  });

  it('belum disetujui: tidak ada sesi', async () => {
    db({ svc_request_classroom_session: { ok: true, id: requestId } });
    await classroom.requestClassroomSession(account);
    db({ svc_claim_classroom_session: { ok: false, reason: 'pending' } });
    expect(await classroom.claimClassroomSession()).toBe(false);
    expect(m.startSession).not.toHaveBeenCalled();
  });

  it('sesi yang gagal diikat langsung ditutup lagi, jadi tidak ada sesi tanpa batas waktu', async () => {
    db({ svc_request_classroom_session: { ok: true, id: requestId } });
    await classroom.requestClassroomSession(account);
    db({ svc_claim_classroom_session: { ok: true, account_id: account, expires_at: new Date(Date.now() + 3600e3).toISOString() }, svc_bind_classroom_session: false });
    expect(await classroom.claimClassroomSession()).toBe(false);
    expect(m.signOut).toHaveBeenCalledWith({ scope: 'local' });
    expect(m.jar.has(classroom.classroomExpiryCookie)).toBe(false);
  });
});
