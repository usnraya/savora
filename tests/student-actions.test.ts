import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  redirect: vi.fn((url: string) => { throw new Error(`redirect:${url}`); }),
  act: vi.fn(), call: vi.fn(),
}));
vi.mock('next/navigation', () => ({ redirect: mocks.redirect }));
vi.mock('@/lib/protection/rpc', () => ({ act: mocks.act, call: mocks.call, authedClient: async () => ({}) }));
import { chooseSupport, reviseStory, sendReport, writeResponse, writeStory } from '../app/murid-actions';

const uuid = '11111111-1111-4111-8111-111111111111';
const form = (values: Record<string, string>) => { const data = new FormData(); for (const [key, value] of Object.entries(values)) data.set(key, value); return data; };
const go = (run: () => Promise<unknown>) => run().then(() => 'no-redirect', (e: Error) => e.message);
const base = '/smp/app/safe-space';
const withGrade = (values: Record<string, string>, dari = 'smp') => form({ ...values, dari });

beforeEach(() => { vi.clearAllMocks(); mocks.act.mockResolvedValue(undefined); });

describe('Safe Space actions (SMP and SMA)', () => {
  it('rejects invalid category, body, ids and supports', async () => {
    expect(await go(() => writeStory(withGrade({ category: 'lain', body: 'Cerita' })))).toBe(`redirect:${base}?pesan=tidak-valid`);
    expect(await go(() => writeStory(withGrade({ category: 'bullying', body: ' ' })))).toBe(`redirect:${base}?pesan=tidak-valid`);
    expect(await go(() => reviseStory(withGrade({ id: 'x', body: 'Cerita' })))).toBe(`redirect:${base}?pesan=tidak-valid`);
    expect(await go(() => chooseSupport(withGrade({ id: uuid, support: 'like' })))).toBe(`redirect:${base}?pesan=tidak-valid`);
    expect(await go(() => writeResponse(withGrade({ id: uuid, body: ' '.repeat(4) })))).toBe(`redirect:${base}?pesan=tidak-valid`);
    expect(mocks.act).not.toHaveBeenCalled();
  });
  it('accepts only fixed SMP and SMA destinations', async () => {
    await writeStory(withGrade({ category: 'bullying', body: 'Cerita' }, 'sma'));
    expect(mocks.act.mock.calls[0][0]).toBe('/sma/app/safe-space');
    await writeStory(withGrade({ category: 'bullying', body: 'Cerita' }, 'https://evil.example'));
    expect(mocks.act.mock.calls[1][0]).toBe('/akun/safe-space');
  });
  it('calls the existing server functions with fixed destinations', async () => {
    await writeStory(withGrade({ category: 'bullying', body: '  Cerita fiktif  ' }));
    await reviseStory(withGrade({ id: uuid, body: 'Revisi' }));
    await chooseSupport(withGrade({ id: uuid, support: 'kamu_tidak_sendiri' }));
    await writeResponse(withGrade({ id: uuid, body: 'Semangat' }));
    expect(mocks.act.mock.calls.map((c) => c[1])).toEqual(['submit_story', 'resubmit_story', 'add_story_support', 'submit_response']);
    expect(mocks.act.mock.calls[0][2]).toEqual({ p_category: 'bullying', p_body: 'Cerita fiktif' });
    expect(mocks.act.mock.calls[2][0]).toBe(`${base}/${uuid}`);
  });
});

describe('SMP report action', () => {
  const valid = { category: 'intimidasi', description: 'Laporan fiktif', help: 'tidak', contact: 'aplikasi_saja' };
  it('requires explicit story transfer confirmation', async () => {
    expect(await go(() => sendReport(withGrade({ ...valid, story: uuid })))).toBe('redirect:/smp/app/lapor?pesan=konfirmasi');
    expect(mocks.call).not.toHaveBeenCalled();
  });
  it('uses the existing report function and redirects only to a valid UUID', async () => {
    mocks.call.mockResolvedValue({ ok: true, data: [{ report_id: uuid }] });
    expect(await go(() => sendReport(withGrade({ ...valid, staff: 'on' })))).toBe(`redirect:/smp/app/lapor/${uuid}?pesan=terkirim`);
    expect(mocks.call).toHaveBeenCalledWith(expect.anything(), 'submit_report', expect.objectContaining({ p_involves_school_staff: true, p_story_id: null, p_confirm_story_transfer: false }));
  });
});
