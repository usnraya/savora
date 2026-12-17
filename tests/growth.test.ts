import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { areas, campusChecklist, fields, goalCategories, scale, statements } from '../lib/growth/content';
import { scoreAnswers, topAreas } from '../lib/growth/interest';

const mocks = vi.hoisted(() => ({ redirect: vi.fn((u: string) => { throw new Error(`redirect:${u}`); }), act: vi.fn(), call: vi.fn() }));
vi.mock('next/navigation', () => ({ redirect: mocks.redirect }));
vi.mock('@/lib/protection/rpc', () => ({ act: mocks.act, call: mocks.call, authedClient: async () => ({}) }));
import { addGoal, removeGoal, removeReflection, saveInterests, toggleGoal, writeReflection } from '../app/sma/app/eksplorasi/actions';

const uuid = '11111111-1111-4111-8111-111111111111';
const form = (values: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(values)) f.set(k, v); return f; };
const go = (run: () => Promise<unknown>) => run().then(() => 'no-redirect', (e: Error) => e.message);
const base = '/sma/app/eksplorasi';
beforeEach(() => { vi.clearAllMocks(); mocks.act.mockResolvedValue(undefined); });

describe('interest scoring', () => {
  it('has 18 statements, 6 areas and a 4-point scale', () => {
    expect(statements).toHaveLength(18);
    expect(areas).toHaveLength(6);
    expect(scale).toHaveLength(4);
  });
  it('sums statement i into area i % 6, like the database', () => {
    expect(scoreAnswers([4, 1, 1, 1, 1, 1, 4, 1, 1, 1, 1, 1, 4, 1, 1, 1, 1, 2])).toEqual([12, 3, 3, 3, 3, 4]);
    const sql = readFileSync('supabase/migrations/20261214000010_sma_growth.sql', 'utf8');
    expect(sql).toContain('(i - 1) % 6');
    expect(sql).toContain('cardinality(p_answers) <> 18');
  });
  it('rejects malformed answers', () => {
    expect(scoreAnswers([1, 2, 3])).toBeNull();
    expect(scoreAnswers(Array(18).fill(5))).toBeNull();
    expect(scoreAnswers(Array(18).fill(0))).toBeNull();
    expect(scoreAnswers(Array(18).fill(1.5))).toBeNull();
  });
  it('ranks top areas deterministically with stable tie-breaks', () => {
    expect(topAreas([3, 12, 3, 3, 3, 3]).map((a) => a.key)).toEqual(['investigatif', 'praktis']);
    expect(topAreas([5, 5, 5, 5, 5, 5], 3).map((a) => a.key)).toEqual(['praktis', 'investigatif', 'artistik']);
  });
  it('field matches only reference known areas', () => {
    for (const field of fields) for (const key of field.areas) expect(areas.some((area) => area.key === key), `${field.key}:${key}`).toBe(true);
  });
  it('does not state specific universities, scholarships or dates', () => {
    const text = [...campusChecklist, ...fields.flatMap((f) => [f.learn, ...f.careers])].join(' ');
    expect(text).not.toMatch(/Universitas|Institut|ITB|UGM|UI\b|Beasiswa [A-Z]|20\d\d|tenggat tanggal/);
    expect(Object.keys(goalCategories)).toEqual(['kuliah', 'karier', 'beasiswa', 'kemampuan', 'kesejahteraan']);
  });
});

describe('growth actions', () => {
  it('rejects incomplete or out-of-range interest answers before any call', async () => {
    expect(await go(() => saveInterests(form({})))).toBe(`redirect:${base}/minat?pesan=tidak-valid`);
    const all: Record<string, string> = {}; statements.forEach((_, i) => { all[`a${i}`] = '3'; });
    expect(await go(() => saveInterests(form({ ...all, a4: '9' })))).toBe(`redirect:${base}/minat?pesan=tidak-valid`);
    expect(mocks.call).not.toHaveBeenCalled();
  });
  it('sends only the answers; the score is computed by the server', async () => {
    mocks.call.mockResolvedValue({ ok: true, data: [] });
    const all: Record<string, string> = {}; statements.forEach((_, i) => { all[`a${i}`] = String((i % 4) + 1); });
    expect(await go(() => saveInterests(form(all)))).toBe(`redirect:${base}/minat?pesan=tersimpan`);
    expect(mocks.call).toHaveBeenCalledWith(expect.anything(), 'save_interest_profile', { p_answers: statements.map((_, i) => (i % 4) + 1) });
  });
  it('validates goals and normalizes the optional month', async () => {
    expect(await go(() => addGoal(form({ title: ' ', category: 'kuliah' })))).toBe(`redirect:${base}/rencana?pesan=tidak-valid`);
    expect(await go(() => addGoal(form({ title: 'Tujuan', category: 'jabatan' })))).toBe(`redirect:${base}/rencana?pesan=tidak-valid`);
    expect(await go(() => addGoal(form({ title: 'Tujuan', category: 'kuliah', bulan: '2027-3' })))).toBe(`redirect:${base}/rencana?pesan=tidak-valid`);
    await addGoal(form({ title: ' Cari jurusan ', category: 'kuliah', bulan: '2027-03' }));
    await addGoal(form({ title: 'Latihan', category: 'kemampuan' }));
    expect(mocks.act.mock.calls[0][2]).toEqual({ p_title: 'Cari jurusan', p_category: 'kuliah', p_target_month: '2027-03-01' });
    expect(mocks.act.mock.calls[1][2]).toEqual({ p_title: 'Latihan', p_category: 'kemampuan', p_target_month: null });
  });
  it('validates ids, mood and uses the fixed functions', async () => {
    expect(await go(() => toggleGoal(form({ id: 'bad', done: 'ya' })))).toBe(`redirect:${base}/rencana?pesan=tidak-valid`);
    expect(await go(() => removeGoal(form({ id: 'x' })))).toBe(`redirect:${base}/rencana?pesan=tidak-valid`);
    expect(await go(() => writeReflection(form({ note: 'ok', mood: '9' })))).toBe(`redirect:${base}/refleksi?pesan=tidak-valid`);
    expect(await go(() => removeReflection(form({ id: 'x' })))).toBe(`redirect:${base}/refleksi?pesan=tidak-valid`);
    expect(mocks.act).not.toHaveBeenCalled();
    await toggleGoal(form({ id: uuid, done: 'tidak' }));
    await writeReflection(form({ note: ' Catatan ', mood: '4' }));
    await writeReflection(form({ note: 'Tanpa mood', mood: '' }));
    expect(mocks.act.mock.calls.map((c) => c[1])).toEqual(['set_goal_status', 'add_reflection', 'add_reflection']);
    expect(mocks.act.mock.calls[0][2]).toEqual({ p_goal_id: uuid, p_done: false });
    expect(mocks.act.mock.calls[1][2]).toEqual({ p_note: 'Catatan', p_mood: 4 });
    expect(mocks.act.mock.calls[2][2]).toEqual({ p_note: 'Tanpa mood', p_mood: null });
  });
});
