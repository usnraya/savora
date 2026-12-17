import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ redirect: vi.fn((url: string) => { throw new Error(`redirect:${url}`); }), act: vi.fn() }));
vi.mock('next/navigation', () => ({ redirect: mocks.redirect }));
vi.mock('@/lib/protection/rpc', () => ({ act: mocks.act }));
import { replyPost, revisePost, writePost } from '../app/murid-actions';
import { decidePost, decideReply } from '../app/moderasi/belajar/actions';

const uuid = '11111111-1111-4111-8111-111111111111';
const form = (values: Record<string, string>) => { const f = new FormData(); for (const [key, value] of Object.entries({ dari: 'smp', ...values })) f.set(key, value); return f; };
const go = (run: () => Promise<unknown>) => run().then(() => 'no-redirect', (e: Error) => e.message);
beforeEach(() => { vi.clearAllMocks(); mocks.act.mockResolvedValue(undefined); });

describe('Study Circle actions', () => {
  it('rejects unknown topics, empty bodies, invalid UUIDs and decisions', async () => {
    expect(await go(() => writePost(form({ topic: 'seni', body: 'test' })))).toBe('redirect:/smp/app/komunitas?pesan=tidak-valid');
    expect(await go(() => writePost(form({ topic: 'ipa', body: ' ' })))).toBe('redirect:/smp/app/komunitas?pesan=tidak-valid');
    expect(await go(() => revisePost(form({ id: 'bad', body: 'test' })))).toBe('redirect:/smp/app/komunitas?pesan=tidak-valid');
    expect(await go(() => decideReply(form({ id: uuid, decision: 'like' })))).toBe('redirect:/moderasi/belajar?pesan=tidak-valid');
    expect(mocks.act).not.toHaveBeenCalled();
  });
  it('uses fixed destinations and existing functions', async () => {
    await writePost(form({ topic: 'matematika', body: '  Bagaimana?  ' }));
    await revisePost(form({ id: uuid, body: 'Revisi' }));
    await replyPost(form({ id: uuid, body: 'Jawaban' }));
    await decidePost(form({ id: uuid, decision: 'publish', message: '' }));
    await decideReply(form({ id: uuid, decision: 'approve' }));
    expect(mocks.act.mock.calls.map((c) => c[1])).toEqual(['submit_study_post', 'resubmit_study_post', 'submit_study_reply', 'moderate_study_post', 'moderate_study_reply']);
    expect(mocks.act.mock.calls[0][2]).toEqual({ p_topic: 'matematika', p_body: 'Bagaimana?' });
    expect(mocks.act.mock.calls[2][0]).toBe(`/smp/app/komunitas/${uuid}`);
    expect(mocks.act.mock.calls[3][2]).toEqual({ p_post_id: uuid, p_decision: 'publish', p_message: null });
  });
});
