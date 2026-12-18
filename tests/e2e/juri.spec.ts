import { expect, test } from '@playwright/test';

// Judge link: closed without the token; with it, one click opens each fictional demo account.
const token = process.env.JURI_TOKEN;

test('halaman juri tertutup tanpa token yang benar', async ({ page }) => {
  expect((await page.goto('/juri'))?.status()).toBe(404);
  expect((await page.goto('/juri?k=salah-salah-salah-salah'))?.status()).toBe(404);
});

test.describe('satu klik per peran', () => {
  test.skip(!token, 'JURI_TOKEN belum ada.');
  test.setTimeout(90_000);
  for (const [label, url, heading] of [
    ['Siswa SD', /\/sd\/app/, null],
    ['Siswa SMP', /\/smp\/app/, null],
    ['Siswa SMA', /\/sma\/app/, null],
    ['Web sekolah (Guru BK)', /\/sekolah\//, null],
    ['Web pemerintah', /\/pemerintah\/dashboard/, 'Sekolah yang perlu sosialisasi lebih dulu'],
  ] as const) {
    test(label, async ({ page }) => {
      await page.goto(`/juri?k=${token}`);
      await page.getByRole('button', { name: new RegExp(`Masuk sebagai ${label.replace(/[()]/g, '.')}`) }).click();
      await expect(page).toHaveURL(url, { timeout: 60_000 });
      if (heading) await expect(page.getByRole('heading', { name: heading })).toBeVisible({ timeout: 30_000 });
    });
  }
  test('Guru BK bisa membuka data yang dilindungi MFA', async ({ page }) => {
    await page.goto(`/juri?k=${token}`);
    await page.getByRole('button', { name: /Masuk sebagai Web sekolah/ }).click();
    await expect(page).toHaveURL(/\/sekolah\//, { timeout: 60_000 });
    await page.goto('/sekolah/akun-siswa');
    await expect(page.getByRole('button', { name: 'Tambah siswa' })).toBeVisible({ timeout: 30_000 });
  });
});
