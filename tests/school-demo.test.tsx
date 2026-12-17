import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('../components/school/school-data', () => ({ schoolCases: vi.fn() }));
import { SchoolSection } from '../components/school/school-section';

describe('modul demo sekolah', () => {
  it.each(['verifikasi', 'pelajar', 'edukasi', 'analitik', 'tim', 'audit', 'pengaturan'])('%s diberi batas simulasi', async (section) => {
    const html = renderToStaticMarkup(await SchoolSection({ section }));
    expect(html).toContain('Semua data di halaman ini fiktif');
    expect(html).toContain('tidak disimpan');
    expect(html).toContain('Tidak terhubung ke data sekolah');
    expect(html.match(/<h1[ >]/g)).toHaveLength(1);
  });
});
