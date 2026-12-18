import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({ verifier: false }));
const query = vi.hoisted(() => vi.fn(async (_client: unknown, fn: string, args?: { p_level?: string }) => {
  if (fn === 'am_i_verifier') return { ok: true, data: state.verifier };
  if (fn === 'gov_school_case_ranking') {
    const up = (args?.p_level ?? 'smp').toUpperCase();
    return { ok: true, data: [
      { school_id: `${up}1`, school_name: `${up} Fiktif Satu`, region_name: 'Kota Bandung', total: 6, last_30_days: 5, open_cases: 5, urgent_open: 1, top_category: 'cyberbullying' },
      { school_id: `${up}2`, school_name: `${up} Fiktif Dua`, region_name: 'Kota Bandung', total: 2, last_30_days: 2, open_cases: 2, urgent_open: 0, top_category: 'bullying_verbal' },
      { school_id: `${up}3`, school_name: `${up} Fiktif Tiga`, region_name: null, total: 0, last_30_days: 0, open_cases: 0, urgent_open: 0, top_category: null },
    ] };
  }
  return { ok: false, reason: 'gagal' };
}));
vi.mock('react', async (original) => ({ ...(await original<typeof import('react')>()), cache: <T,>(fn: T) => fn }));
vi.mock('next/navigation', () => ({ usePathname: () => '/pemerintah/sosialisasi', notFound: () => { throw new Error('404'); }, redirect: () => { throw new Error('redirect'); } }));
vi.mock('next/link', () => ({ default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => createElement('a', { href, ...rest }, children) }));
vi.mock('@/lib/protection/rpc', () => ({ authedClient: async () => ({}), guard: (x: { ok: boolean; data?: unknown }) => x.ok ? x.data : null, call: query, act: vi.fn() }));

import { ProtectNav } from '../components/government/protect-nav';
import { ProtectDashboard } from '../components/government/protect-dashboard';
import { ProtectOutreach } from '../components/government/protect-outreach';
import { ProtectTopbar } from '../components/government/protect-topbar';

beforeEach(() => { state.verifier = false; query.mockClear(); });

describe('SAVORA Protect outreach ranking', () => {
  it('lists schools most reports first, with advice, counts only and a fairness note', async () => {
    const html = renderToStaticMarkup(await ProtectOutreach({ level: 'smp' }));
    expect(html.indexOf('SMP Fiktif Satu')).toBeLessThan(html.indexOf('SMP Fiktif Dua'));
    expect(html).toContain('Sosialisasi segera');
    expect(html).toContain('Belum perlu');
    expect(html).toContain('1 butuh bantuan segera');
    expect(html).toContain('Perundungan di dunia maya');
    expect(html).toContain('bukan bukti kesalahan sekolah');
    expect(html).toContain('href="/pemerintah/sosialisasi?jenjang=sd"');
    expect(query).toHaveBeenCalledWith(expect.anything(), 'gov_school_case_ranking', { p_level: 'smp' });
  });
});

describe('SAVORA Protect interface', () => {
  it('has only Beranda and Sosialisasi; no referral, triage or case menus', () => {
    const nav = renderToStaticMarkup(createElement(ProtectNav));
    expect(nav).toContain('href="/pemerintah/dashboard"');
    expect(nav).toMatch(/href="\/pemerintah\/sosialisasi" aria-current="page"/);
    for (const gone of ['/pemerintah/kasus', '/pemerintah/triase', 'Rujukan', 'Triase']) expect(nav).not.toContain(gone);
  });

  it('top bar has no notification bell', () => {
    const html = renderToStaticMarkup(createElement(ProtectTopbar, { profile: null }));
    expect(html).toContain('Sosialisasi');
    expect(html).not.toContain('Notifikasi');
  });

  it('dashboard shows each level with its top schools and no referrals', async () => {
    const html = renderToStaticMarkup(await ProtectDashboard());
    for (const level of ['sd', 'smp', 'sma']) expect(html).toContain(`href="/pemerintah/sosialisasi?jenjang=${level}"`);
    expect(html).toContain('SD Fiktif Satu');
    expect(html).toContain('SMA Fiktif Dua');
    expect(html).not.toContain('SMP Fiktif Tiga');
    expect(html).toContain('<strong>8</strong> laporan dari <strong>2</strong> sekolah');
    expect(html).not.toMatch(/rujukan/i);
    expect(html).not.toContain('/verifikasi-sekolah');
  });

  it('dashboard shows the school verification entry only to platform verifiers', async () => {
    state.verifier = true;
    expect(renderToStaticMarkup(await ProtectDashboard())).toContain('href="/verifikasi-sekolah"');
  });
});
