import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const referral = (over: Record<string, unknown>) => ({
  referral_id: '11111111-1111-4111-8111-111111111111', case_id: '22222222-2222-4222-8222-222222222222',
  case_reference: 'ASG-DEMO-000001', category: 'bullying', needs_immediate_help: false, contact_preference: 'aplikasi_saja',
  status: 'in_progress', risk_level: 'medium', description: 'Laporan fiktif.', reason: 'Alasan rujukan fiktif.', referred_at: '2026-12-01T03:00:00Z', ...over,
});
const state = vi.hoisted(() => ({ mine: [] as unknown[], supervisor: false, verifier: false, registrations: null as unknown }));
const query = vi.hoisted(() => vi.fn(async (_client: unknown, fn: string) => {
  if (fn === 'gov_referrals') return { ok: true, data: state.mine };
  if (fn === 'am_i_verifier') return { ok: true, data: state.verifier };
  if (fn === 'verifier_registrations') return { ok: true, data: state.registrations };
  if (fn === 'gov_school_case_ranking') return { ok: true, data: [
    { school_id: 's1', school_name: 'SMP Fiktif Satu', region_name: 'Kota Bandung', total: 6, last_30_days: 5, open_cases: 5, urgent_open: 1, top_category: 'cyberbullying' },
    { school_id: 's2', school_name: 'SMP Fiktif Dua', region_name: 'Kota Bandung', total: 2, last_30_days: 2, open_cases: 2, urgent_open: 0, top_category: 'bullying_verbal' },
    { school_id: 's3', school_name: 'SMP Fiktif Tiga', region_name: null, total: 0, last_30_days: 0, open_cases: 0, urgent_open: 0, top_category: null },
  ] };
  if (fn === 'gov_unassigned_referrals') return state.supervisor ? { ok: true, data: [] } : { ok: false, reason: 'tolak' };
  return { ok: false, reason: 'gagal' };
}));
vi.mock('react', async (original) => ({ ...(await original<typeof import('react')>()), cache: <T,>(fn: T) => fn }));
vi.mock('next/navigation', () => ({ usePathname: () => '/pemerintah/kasus/11111111-1111-4111-8111-111111111111', notFound: () => { throw new Error('404'); }, redirect: () => { throw new Error('redirect'); } }));
vi.mock('next/link', () => ({ default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => createElement('a', { href, ...rest }, children) }));
vi.mock('@/lib/protection/rpc', () => ({ authedClient: async () => ({}), guard: (x: { ok: boolean; data?: unknown }) => x.ok ? x.data : null, call: query, act: vi.fn() }));

import { ProtectNav } from '../components/government/protect-nav';
import { ProtectDashboard } from '../components/government/protect-dashboard';
import { ProtectCases } from '../components/government/protect-cases';
import { ProtectTriage } from '../components/government/protect-triage';
import { ProtectBell } from '../components/government/protect-bell';
import { ProtectOutreach } from '../components/government/protect-outreach';
import { govNotices } from '../components/government/protect-data';

beforeEach(() => { state.mine = []; state.supervisor = false; state.verifier = false; state.registrations = null; });

describe('SAVORA Protect notifications', () => {
  it('lists urgent and new referrals, and pending school registrations for verifiers only', async () => {
    state.mine = [
      referral({ referral_id: 'a', case_reference: 'ASG-DEMO-000021', status: 'in_progress' }),
      referral({ referral_id: 'b', case_reference: 'ASG-DEMO-000022', status: 'referred' }),
      referral({ referral_id: 'c', case_reference: 'ASG-DEMO-000023', status: 'in_progress', needs_immediate_help: true }),
    ];
    expect((await govNotices()).map((n) => [n.tone, n.href])).toEqual([
      ['urgent', '/pemerintah/kasus/c'],
      ['new', '/pemerintah/kasus/b'],
    ]);
    state.verifier = true;
    state.registrations = { ok: true, registrations: [{ status: 'pending' }, { status: 'verified' }] };
    const notices = await govNotices();
    expect(notices.at(-1)).toMatchObject({ tone: 'school', title: '1 sekolah menunggu verifikasi', href: '/verifikasi-sekolah' });
    const html = renderToStaticMarkup(createElement(ProtectBell, { notices }));
    expect(html).toContain('aria-label="Notifikasi, 3 perlu perhatian"');
    expect(html).toContain('SAV-DEMO-000023');
    expect(html).not.toContain('000021');
  });
  it('shows a calm empty state', () => {
    expect(renderToStaticMarkup(createElement(ProtectBell, { notices: [] }))).toContain('Tidak ada yang menunggu tindakanmu.');
  });
});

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
  it('has real menus including Sosialisasi; triage only for supervisors; detail pages mark Rujukan', () => {
    const officer = renderToStaticMarkup(createElement(ProtectNav, { isSupervisor: false, attention: 2, waiting: 0 }));
    expect(officer).toContain('href="/pemerintah/dashboard"');
    expect(officer).toContain('href="/pemerintah/sosialisasi"');
    expect(officer).toMatch(/href="\/pemerintah\/kasus" aria-current="page"/);
    expect(officer).toContain('2 perlu perhatian');
    expect(officer).not.toContain('/pemerintah/triase');
    for (const gone of ['Koordinasi lintas lembaga', 'Analitik wilayah', 'Program pencegahan', 'Tim &amp; hak akses', 'Keamanan data', 'Monitoring']) expect(officer).not.toContain(gone);
    const supervisor = renderToStaticMarkup(createElement(ProtectNav, { isSupervisor: true, attention: 0, waiting: 3 }));
    expect(supervisor).toContain('href="/pemerintah/triase"');
    expect(supervisor).toContain('3 perlu perhatian');
  });

  it('dashboard counts only this account and lists new and urgent referrals first', async () => {
    state.mine = [
      referral({ referral_id: 'a', case_reference: 'ASG-DEMO-000002', status: 'in_progress' }),
      referral({ referral_id: 'b', case_reference: 'ASG-DEMO-000003', status: 'referred' }),
      referral({ referral_id: 'c', case_reference: 'ASG-DEMO-000004', status: 'in_progress', needs_immediate_help: true }),
    ];
    const html = renderToStaticMarkup(await ProtectDashboard());
    expect(html).toContain('bukan statistik wilayah');
    expect(html).toContain('Baru dari sekolah');
    expect(html.indexOf('000004')).toBeLessThan(html.indexOf('000003'));
    expect(html).not.toContain('000002');
    expect(html).not.toContain('Menunggu penugasan');
    expect(html).not.toContain('/verifikasi-sekolah');
  });

  it('dashboard shows the school verification entry only to platform verifiers', async () => {
    state.mine = [];
    state.verifier = true;
    expect(renderToStaticMarkup(await ProtectDashboard())).toContain('href="/verifikasi-sekolah"');
    state.verifier = false;
  });

  it('list sorts urgent first, filters by tab and links to the detail page', async () => {
    state.mine = [
      referral({ referral_id: 'a', case_reference: 'ASG-DEMO-000005' }),
      referral({ referral_id: 'b', case_reference: 'ASG-DEMO-000006', risk_level: 'critical' }),
      referral({ referral_id: 'c', case_reference: 'ASG-DEMO-000007', status: 'closed' }),
    ];
    const active = renderToStaticMarkup(await ProtectCases({}));
    expect(active.indexOf('000006')).toBeLessThan(active.indexOf('000005'));
    expect(active).not.toContain('000007');
    expect(active).toContain('href="/pemerintah/kasus/b"');
    expect(active).toContain('Risiko tinggi');
    const closed = renderToStaticMarkup(await ProtectCases({ tab: 'ditutup' }));
    expect(closed).toContain('000007');
    expect(closed).not.toContain('000005');
    expect(renderToStaticMarkup(await ProtectCases({ pesan: 'tersimpan' }))).toContain('Perubahan tersimpan.');
  });

  it('triage refuses non-supervisors', async () => {
    expect(renderToStaticMarkup(await ProtectTriage({}))).toContain('Triase hanya tersedia bagi supervisor');
    state.supervisor = true;
    expect(renderToStaticMarkup(await ProtectTriage({}))).toContain('Tidak ada rujukan yang menunggu penugasan');
  });
});
