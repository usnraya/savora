import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => ({ usePathname: () => '/sd/app/prestasi', redirect: vi.fn() }));
vi.mock('next/link', () => ({ default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => createElement('a', { href, ...rest }, children) }));

import { BottomNav } from '../components/student-app/student-bottom-nav';
import { XpCard, pick } from '../components/student-app/ui';
import type { Progress } from '../lib/learning/content';

const progress = (patch: Partial<Progress> = {}): Progress => ({ total_xp: 20, level: 2, level_min_xp: 15, next_level_xp: 30, completed_quizzes: [], claimed_challenges: [], claimable_challenges: [], ...patch });

describe('bottom navigation', () => {
  const html = renderToStaticMarkup(createElement(BottomNav, { type: 'sd' }));
  it('has the five app destinations and marks the current one', () => {
    for (const [href, label] of [['/sd/app', 'Beranda'], ['/sd/app/belajar', 'Belajar'], ['/sd/app/bermain', 'Bermain'], ['/sd/app/prestasi', 'Prestasi'], ['/sd/app/profil', 'Profil']]) {
      expect(html).toContain(`href="${href}"`);
      expect(html).toContain(label);
    }
    expect(html.match(/aria-current="page"/g)).toHaveLength(1);
    expect(html).toMatch(/aria-current="page"[^>]*>.*Prestasi|href="\/sd\/app\/prestasi"[^>]*aria-current="page"/);
    expect(html).toContain('aria-label="Menu utama"');
  });
});

describe('pick', () => {
  it('only accepts listed tab values', () => {
    expect(pick('badge', ['pencapaian', 'badge'] as const)).toBe('badge');
    expect(pick('<script>', ['pencapaian', 'badge'] as const)).toBe('pencapaian');
    expect(pick(undefined, ['pencapaian', 'badge'] as const)).toBe('pencapaian');
    expect(pick('constructor', ['pencapaian', 'badge'] as const)).toBe('pencapaian');
  });
});

describe('XpCard', () => {
  it('shows level title, XP and an accessible progress bar', () => {
    const html = renderToStaticMarkup(createElement(XpCard, { progress: progress() }));
    expect(html).toContain('Pembelajar Rajin');
    expect(html).toContain('20 / 30 XP');
    expect(html).toContain('role="progressbar"');
    expect(html).toContain('aria-valuenow="5"');
    expect(html).toContain('aria-valuemax="15"');
    expect(html).toContain('width:33%');
  });
  it('handles the top level and unavailable progress honestly', () => {
    expect(renderToStaticMarkup(createElement(XpCard, { progress: progress({ total_xp: 95, level: 6, level_min_xp: 90, next_level_xp: null }) }))).toContain('level tertinggi');
    expect(renderToStaticMarkup(createElement(XpCard, { progress: null }))).toContain('Progresmu belum bisa dibuka sekarang');
  });
});

describe('kids artwork', () => {
  it('renders every scene and sticker with accessible labels and no external images', async () => {
    const k = await import('../components/student-app/kids');
    for (const Scene of [k.HomeScene, k.LearnScene, k.PlayScene, k.AchieveScene, k.HelpScene]) {
      const html = renderToStaticMarkup(createElement(Scene));
      expect(html).toContain('role="img"');
      expect(html).toMatch(/aria-label="[^"]{15,}"/);
      expect(html).not.toMatch(/<img|https?:/);
    }
    const names = ['book', 'game', 'trophy', 'hearts', 'ring', 'target', 'calc', 'abc', 'leaf', 'globe', 'flag', 'shield', 'gift', 'medal', 'lock', 'star', 'alert', 'users'] as const;
    for (const name of names) expect(renderToStaticMarkup(createElement(k.Sticker, { name })), name).toContain('aria-hidden="true"');
    expect(renderToStaticMarkup(createElement(k.FaceAvatar))).toContain('role="img"');
  });
});
