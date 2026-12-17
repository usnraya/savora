import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ client: null as null | { rpc: ReturnType<typeof vi.fn> } }));
vi.mock('@/lib/supabase/server', () => ({ createSupabaseClient: async () => mocks.client }));
import { GET } from '../app/api/kabar/route';

beforeEach(() => { mocks.client = { rpc: vi.fn() }; });

describe('GET /api/kabar', () => {
  it('returns the caller badge numbers, never cached', async () => {
    mocks.client!.rpc.mockResolvedValue({ data: [{ kabar: 2, safe_space: 1, komunitas: 0, lapor: 3 }], error: null });
    const res = await GET();
    expect(await res.json()).toEqual({ kabar: 2, safe_space: 1, komunitas: 0, lapor: 3 });
    expect(res.headers.get('cache-control')).toBe('private, no-store');
    expect(mocks.client!.rpc).toHaveBeenCalledWith('my_unread');
  });
  it('returns zeros for guests, database errors and thrown errors', async () => {
    mocks.client!.rpc.mockResolvedValue({ data: null, error: { code: '42501' } });
    expect(await (await GET()).json()).toEqual({ kabar: 0, safe_space: 0, komunitas: 0, lapor: 0 });
    mocks.client!.rpc.mockRejectedValue(new Error('network'));
    expect(await (await GET()).json()).toEqual({ kabar: 0, safe_space: 0, komunitas: 0, lapor: 0 });
    mocks.client = null;
    expect(await (await GET()).json()).toEqual({ kabar: 0, safe_space: 0, komunitas: 0, lapor: 0 });
  });
});
