import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import Home from '../app/beranda/page';
import { experiences, faqs } from '../lib/landing/content';

vi.mock('@/app/login/actions', () => ({ logout: async () => {} }));

const html = renderToStaticMarkup(createElement(Home));

// A path is valid if app/<segments>/page.tsx exists, allowing one [dynamic] segment per level.
function routeExists(path: string, dir = 'app'): boolean {
  const [head, ...rest] = path.split('/').filter(Boolean);
  if (head === undefined) return existsSync(`${dir}/page.tsx`);
  for (const candidate of [head, ...readDirs(dir).filter((name) => name.startsWith('[') && !name.startsWith('[...'))]) {
    if (existsSync(`${dir}/${candidate}`) && (rest.length ? routeExists('/' + rest.join('/'), `${dir}/${candidate}`) : existsSync(`${dir}/${candidate}/page.tsx`))) return true;
  }
  return false;
}
function readDirs(dir: string): string[] {
  return existsSync(dir) ? readdirSync(dir, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name) : [];
}

describe('landing SAVORA', () => {
  it('menampilkan pengungkapan prototipe dan larangan data nyata', () => {
    expect(html).toContain('Prototipe demo · Gunakan data fiktif. Jangan masukkan cerita atau informasi pribadi.');
  });

  it('memuat judul, tagline, dan bagian penting tanpa terasa padat', () => {
    expect(html).toContain('Aman untuk belajar.');
    expect(html).toContain('Berani bersuara.');
    expect(html).toContain('Siap meraih masa depan.');
    expect(html).toContain('SDG 3 — Good Health and Well-being');
    for (const text of ['SAFE TO LEARN. BRAVE TO SPEAK. READY TO RISE.', 'Kenali ruangmu', 'Lihat perjalanan', 'Ada ruang untuk setiap perjalanan.', 'Kamu boleh bercerita.', 'Dari kepedulian menjadi tindakan.', 'Kalau hari ini terasa berat', 'Kamu tidak perlu menjalani semuanya sendirian.', 'Mulai dari jenjangmu.']) {
      expect(html).toContain(text);
    }
  });

  it('menyajikan kelima pengalaman dan tidak ada satu pun yang diklaim sudah beroperasi resmi', () => {
    for (const item of experiences) expect(html).toContain(item.name);
    expect(html).toContain('Bukan jaminan anonimitas mutlak');
    expect(html).toContain('tanpa kemitraan atau dukungan lembaga nyata');
    expect(html).toContain('Beberapa fitur sudah bisa dicoba di demo; lainnya sedang kami rancang.');
    expect(html).not.toMatch(/terpercaya oleh \d|\d+\.?\d* pengguna|juta pelajar/i);
  });

  it('semua tautan anchor punya tujuan dan semua tautan internal menuju rute nyata', () => {
    const hrefs = [...html.matchAll(/href="([^"]+)"/g)].map((match) => match[1]);
    expect(hrefs.length).toBeGreaterThan(20);
    for (const href of hrefs) {
      expect(href, 'tautan kosong').not.toBe('#');
      if (href.startsWith('#')) expect(html, href).toContain(`id="${href.slice(1)}"`);
      else if (href.startsWith('/')) {
        const [path, hash] = href.split('#');
        expect(routeExists(path.split('?')[0] || '/'), `rute ${href}`).toBe(true);
        if (path === '/beranda' && hash) expect(html, href).toContain(`id="${hash}"`);
      }
    }
  });

  it('tidak merujuk berkas gambar yang tidak ada', () => {
    for (const match of html.matchAll(/(?:src|href)="(\/[^"]+\.(?:webp|png|jpg|svg))"/g)) {
      expect(existsSync(`public${match[1]}`), match[1]).toBe(true);
    }
  });

  it('FAQ memuat setiap pertanyaan dan menyebut status prototipe', () => {
    for (const item of faqs) expect(html).toContain(item.q);
    expect(html).toContain('Belum. SAVORA adalah prototipe');
  });

  it('memiliki tepat satu h1', () => {
    expect(html.match(/<h1[ >]/g)).toHaveLength(1);
  });
});

describe('aset merek', () => {
  it.each(['savora-logo.svg', 'savora-wordmark.svg', 'savora-icon.svg'])('%s ada dan berupa SVG', (file) => {
    expect(readFileSync(`public/brand/${file}`, 'utf8')).toContain('<svg');
  });
});
