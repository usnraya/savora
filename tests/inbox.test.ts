import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { dayLabel, freshCount, inboxItems, parseUnread, type InboxEvent } from '../lib/student/inbox';

const mocks = vi.hoisted(() => ({ redirect: vi.fn((url: string) => { throw new Error(`redirect:${url}`); }), act: vi.fn() }));
vi.mock('next/navigation', () => ({ redirect: mocks.redirect }));
vi.mock('@/lib/protection/rpc', () => ({ act: mocks.act }));
import { markBest } from '../app/murid-actions';

const uuid = '11111111-1111-4111-8111-111111111111';
const reply = '22222222-2222-4222-8222-222222222222';
const form = (values: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries({ dari: 'smp', ...values })) f.set(k, v); return f; };
const go = (run: () => Promise<unknown>) => run().then(() => 'no-redirect', (e: Error) => e.message);
const ev = (kind: string, at: string, extra: Partial<InboxEvent> = {}): InboxEvent => ({ area: 'safe_space', kind, ref_id: uuid, detail: null, occurred_at: at, unread: false, ...extra });
beforeEach(() => { vi.clearAllMocks(); mocks.act.mockResolvedValue(undefined); });

describe('inbox messages', () => {
  it('groups supports on the same story and day, and links every item inside the app', () => {
    const items = inboxItems([
      ev('support', '2026-12-17T08:00:00Z', { detail: 'kamu_tidak_sendiri', unread: true }),
      ev('support', '2026-12-17T07:00:00Z', { detail: 'aku_mendukungmu' }),
      ev('reply', '2026-12-16T07:00:00Z', { area: 'komunitas', detail: 'ipa' }),
      ev('best', '2026-12-15T07:00:00Z', { area: 'komunitas', detail: 'matematika' }),
      ev('report_update', '2026-12-14T07:00:00Z', { area: 'lapor', detail: 'in_review' }),
      ev('report_update', '2026-12-14T06:00:00Z', { area: 'lapor', detail: 'submitted' }),
      ev('story_needs_revision', '2026-12-13T07:00:00Z'),
      ev('unknown_kind', '2026-12-12T07:00:00Z'),
    ], '/smp/app');
    expect(items).toHaveLength(5);
    expect(items[0]).toMatchObject({ title: 'Ceritamu mendapat 2 dukungan', unread: true, count: 2, href: `/smp/app/safe-space/${uuid}` });
    expect(items[1]).toMatchObject({ title: 'Pertanyaanmu dijawab', href: `/smp/app/komunitas/${uuid}` });
    expect(items[1].text).toContain('IPA');
    expect(items[2].title).toBe('Jawabanmu dipilih paling membantu');
    expect(items[3].href).toBe(`/smp/app/lapor/${uuid}`);
    expect(items[4].href).toBe('/smp/app/safe-space?tab=ceritaku');
    for (const item of items) expect(item.href.startsWith('/smp/app/')).toBe(true);
  });

  it('counts every new event inside grouped items, like the bell does', () => {
    const items = inboxItems([
      ev('report_update', '2026-12-17T07:00:00Z', { area: 'lapor', detail: 'under_assessment', unread: true }),
      ev('report_update', '2026-12-17T06:00:00Z', { area: 'lapor', detail: 'received', unread: true }),
      ev('report_update', '2026-12-16T06:00:00Z', { area: 'lapor', detail: 'received' }),
    ], '/sd/app');
    expect(items).toHaveLength(2);
    expect(items[0]).toMatchObject({ title: 'Ada 2 kabar tentang laporanmu', text: 'Status: Sedang dinilai.', count: 2, fresh: 2, href: `/sd/app/lapor/${uuid}` });
    expect(items[1]).toMatchObject({ title: 'Ada kabar tentang laporanmu', fresh: 0 });
    expect(freshCount(items)).toBe(2);
  });

  it('labels days in Jakarta time', () => {
    const now = new Date('2026-12-17T10:00:00+07:00');
    expect(dayLabel('2026-12-17T01:00:00+07:00', now)).toBe('Hari ini');
    expect(dayLabel('2026-12-16T23:00:00+07:00', now)).toBe('Kemarin');
    expect(dayLabel('2026-12-10T12:00:00+07:00', now)).toBe('10 Desember 2026');
  });

  it('parses badge numbers defensively', () => {
    expect(parseUnread([{ kabar: 3, safe_space: 1, komunitas: 0, lapor: 2 }])).toEqual({ kabar: 3, safe_space: 1, komunitas: 0, lapor: 2 });
    expect(parseUnread(null)).toEqual({ kabar: 0, safe_space: 0, komunitas: 0, lapor: 0 });
    expect(parseUnread([{ kabar: -4, safe_space: 'x', komunitas: 2.7 }])).toEqual({ kabar: 0, safe_space: 0, komunitas: 2, lapor: 0 });
  });
});

describe('best answer action', () => {
  it('rejects invalid ids without calling the database', async () => {
    expect(await go(() => markBest(form({ id: 'bad', reply })))).toBe('redirect:/smp/app/komunitas?pesan=tidak-valid');
    expect(await go(() => markBest(form({ id: uuid, reply: 'semua' })))).toBe('redirect:/smp/app/komunitas?pesan=tidak-valid');
    expect(mocks.act).not.toHaveBeenCalled();
  });
  it('marks and clears through mark_best_reply only', async () => {
    await markBest(form({ id: uuid, reply }));
    await markBest(form({ dari: 'sma', id: uuid, reply: 'hapus' }));
    expect(mocks.act.mock.calls).toEqual([
      [`/smp/app/komunitas/${uuid}`, 'mark_best_reply', { p_post_id: uuid, p_reply_id: reply }, 'terbaik'],
      [`/sma/app/komunitas/${uuid}`, 'mark_best_reply', { p_post_id: uuid, p_reply_id: null }, 'terbaik-dihapus'],
    ]);
  });
});

describe('migration 30', () => {
  const sql = readFileSync('supabase/migrations/20261217000030_student_inbox_best_answer.sql', 'utf8');
  it('lets only the asker mark an approved answer by someone else', () => {
    expect(sql).toMatch(/p\.author_id = v_uid and p\.status = 'published'/);
    expect(sql).toMatch(/r\.status = 'approved' and r\.author_id <> v_uid/);
  });
  it('escapes LIKE wildcards in search and keeps functions locked down', () => {
    expect(sql).toContain("escape '\\'");
    expect(sql).toMatch(/revoke all on function public\.my_inbox\(\)/);
    expect(sql).not.toMatch(/grant [^;]*to anon/i);
  });
  it('never exposes who supported or answered', () => {
    const inbox = sql.slice(sql.indexOf('create function private.student_events'), sql.indexOf('create function private.seen_at'));
    // Only the selected columns matter: ids may be compared in WHERE, never returned.
    const selected = [...inbox.matchAll(/select ([\s\S]*?)\n\s*from /g)].map((m) => m[1]);
    expect(selected.length).toBe(7);
    for (const columns of selected) expect(columns).not.toMatch(/user_id|author_id|reporter_id|alias|body/);
  });
  it('migration 39 adds school tasks and programs without exposing who wrote them', () => {
    const school = readFileSync('supabase/migrations/20261218000039_school_task_notifications.sql', 'utf8');
    const events = school.slice(school.indexOf('create or replace function private.student_events'), school.indexOf('-- 2. Push'));
    const selected = [...events.matchAll(/select ([\s\S]*?)\n\s*from /g)].map((m) => m[1]);
    expect(selected.length).toBe(9);
    for (const columns of selected) expect(columns).not.toMatch(/user_id|author_id|reporter_id|created_by|alias|body/);
    expect(school).toMatch(/revoke all on function private\.student_events\(uuid\)/);
  });
});

describe('school news in Kabar', () => {
  it('links tasks and programs to Sekolahku of the same level', () => {
    const items = inboxItems([
      ev('class_task', '2026-12-18T02:00:00Z', { area: 'sekolah', detail: 'Rangkum bab 3', unread: true }),
      ev('school_program', '2026-12-18T01:00:00Z', { area: 'sekolah', detail: 'Pekan Literasi' }),
    ], '/sma/app');
    expect(items.map((i) => [i.tone, i.title, i.text, i.href])).toEqual([
      ['task', 'Ada tugas baru dari sekolah', 'Rangkum bab 3', '/sma/app/sekolah'],
      ['program', 'Ada program sekolah baru', 'Pekan Literasi', '/sma/app/sekolah'],
    ]);
    expect(freshCount(items)).toBe(1);
  });
});
