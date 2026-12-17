import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

const query = vi.hoisted(() => vi.fn(async (_client: unknown, fn: string) => {
  if (fn === 'gov_referrals') return { ok: true, data: [] };
  if (fn === 'gov_unassigned_referrals') return { ok: false, reason: 'tolak' };
  return { ok: false, reason: 'gagal' };
}));
vi.mock('next/navigation', () => ({ usePathname: () => '/pemerintah/kasus', useSearchParams: () => new URLSearchParams(), notFound: () => { throw new Error('404'); } }));
vi.mock('next/link', () => ({ default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => createElement('a', { href, ...rest }, children) }));
vi.mock('@/lib/protection/rpc', () => ({ authedClient: async () => ({}), guard: (x: { ok: boolean; data?: unknown }) => x.ok ? x.data : null, call: query }));

import { ProtectNav } from '../components/government/protect-nav';
import { ProtectDashboard } from '../components/government/protect-dashboard';
import { ProtectCases } from '../components/government/protect-cases';

describe('SAVORA Protect interface', () => {
  it('marks current navigation item and lists workspace areas', () => {
    const html = renderToStaticMarkup(createElement(ProtectNav));
    expect(html).toContain('aria-current="page"');
    expect(html).toContain('href="/pemerintah/kasus?tab=assigned"');
    expect(html).not.toContain('href="/pemerintah/kasus?tab=school"');
    for (const word of ['Dashboard wilayah', 'Inbox rujukan', 'Manajemen kasus', 'Koordinasi lintas lembaga', 'Analitik wilayah', 'Program pencegahan', 'Tim &amp; hak akses', 'Keamanan data']) expect(html).toContain(word);
  });
  it('shows only authorized-scope counts and explicitly disables global analytics', async () => {
    const html = renderToStaticMarkup(await ProtectDashboard());
    expect(html).toContain('Hanya cakupan aksesmu');
    expect(html).toContain('Jumlah rujukan akunmu bukan statistik wilayah');
    expect(html).toContain('Dinonaktifkan sampai cakupan organisasi');
    expect(html).not.toContain('Kasus wilayah: 24');
    expect(html).not.toContain('TREN KASUS 6 BULAN');
  });
  it('does not expose unsupported institution-source filters', async () => {
    const html = renderToStaticMarkup(await ProtectCases({ searchParams: Promise.resolve({ tab: 'all' }) }));
    expect(html).toContain('Ditugaskan');
    expect(html).not.toContain('Dari Sekolah');
    expect(html).not.toContain('Independen (');
  });
  it('does not render triage when current role lacks supervisor access', async () => {
    const html = renderToStaticMarkup(await ProtectCases({ searchParams: Promise.resolve({ tab: 'unassigned' }) }));
    expect(html).toContain('Triase hanya tersedia bagi supervisor');
  });
});
