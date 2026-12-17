import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';

const mocks = vi.hoisted(() => ({ call: vi.fn(), redirect: vi.fn((u: string) => { throw new Error(`redirect:${u}`); }) }));
vi.mock('next/navigation', () => ({ redirect: mocks.redirect }));
vi.mock('@/lib/protection/rpc', () => ({ call: mocks.call, authedClient: async () => ({}) }));

import { setRankName, setRankVisibility } from '../app/rank/actions';

const form = (e: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(e)) f.set(k, v); return f; };
const go = (run: () => Promise<unknown>) => run().then(() => 'no-redirect', (e: Error) => e.message);

beforeEach(() => vi.clearAllMocks());

describe('setRankVisibility', () => {
  it('sends only the show/hide choice and returns to an allowed page', async () => {
    mocks.call.mockResolvedValue({ ok: true, data: false });
    expect(await go(() => setRankVisibility(form({ visible: 'tidak', back: '/sd/app/prestasi?tab=rank' })))).toBe('redirect:/sd/app/prestasi?tab=rank&pesan=tersimpan');
    expect(mocks.call).toHaveBeenCalledWith({}, 'set_rank_visibility', { p_visible: false });
    expect(await go(() => setRankVisibility(form({ visible: 'ya', back: '/smp/app/progres' })))).toBe('redirect:/smp/app/progres?pesan=tersimpan');
  });
  it('rejects unknown values and open redirects before any call', async () => {
    expect(await go(() => setRankVisibility(form({ visible: 'ya', back: 'https://contoh.example' })))).toBe('redirect:/akses-ditolak');
    expect(await go(() => setRankVisibility(form({ visible: 'mungkin', back: '/smp/app/progres' })))).toBe('redirect:/akses-ditolak');
    expect(mocks.call).not.toHaveBeenCalled();
  });
});

describe('setRankName', () => {
  it('sends a tidied typed name and the animal', async () => {
    mocks.call.mockResolvedValue({ ok: true, data: 'Bintang Kecil' });
    expect(await go(() => setRankName(form({ animal: 'koala', name: '  Bintang   Kecil ', back: '/sd/app/profil' })))).toBe('redirect:/sd/app/profil?pesan=tersimpan#nama-rank');
    expect(mocks.call).toHaveBeenCalledWith({}, 'set_rank_name', { p_animal: 'koala', p_name: 'Bintang Kecil' });
  });
  it('refuses bad format, phone-like digits and unknown animals before any call', async () => {
    mocks.call.mockClear();
    for (const bad of [{ animal: 'koala', name: 'ab' }, { animal: 'koala', name: 'aku@sekolah' }, { animal: 'koala', name: 'Namaku Panjang Sekali' }, { animal: 'koala', name: 'Wa 0812345' }, { animal: 'naga', name: 'Bintang' }]) {
      expect(await go(() => setRankName(form({ ...bad, back: '/smp/app/profil' })))).toBe('redirect:/smp/app/profil?pesan=nama-format#nama-rank');
    }
    expect(await go(() => setRankName(form({ animal: 'koala', name: 'Bintang', back: 'https://contoh.example' })))).toBe('redirect:/akses-ditolak');
    expect(mocks.call).not.toHaveBeenCalled();
  });
  it('shows the database reason for taken or impolite names', async () => {
    mocks.call.mockResolvedValue({ ok: false, reason: 'nama-dipakai' });
    expect(await go(() => setRankName(form({ animal: 'koala', name: 'Bintang', back: '/sd/app/profil' })))).toBe('redirect:/sd/app/profil?pesan=nama-dipakai#nama-rank');
  });
});

describe('rank migration', () => {
  const sql = readFileSync('supabase/migrations/20261216000022_learning_rank.sql', 'utf8');
  it('compares only the same level and grade and never writes XP', () => {
    expect(sql).toMatch(/i\.level = me\.level and i\.grade = me\.grade/);
    expect(sql).not.toMatch(/(insert into|update|delete from)\s+private\.(learning|smp)_/i);
  });
  it('animal list in the app matches the database check', async () => {
    const { rankAnimals } = await import('../lib/learning/rank-names');
    const m25 = readFileSync('supabase/migrations/20261216000025_rank_custom_name.sql', 'utf8');
    for (const a of rankAnimals) expect(m25).toContain(`'${a}'`);
  });
  it('keeps deletes qualified (Supabase pg-safeupdate)', () => {
    for (const stmt of sql.match(/^\s*(delete from|update)\b[^;]*;/gim) ?? []) expect(stmt).toMatch(/\bwhere\b/i);
  });
});
