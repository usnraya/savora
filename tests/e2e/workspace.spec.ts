import { expect, test } from '@playwright/test';

test('dashboard menolak akses tanpa sesi untuk semua peran', async ({ page }) => {
  for (const role of ['sd', 'smp', 'sma']) {
    await page.goto(`/${role}/dashboard`);
    await expect(page).toHaveURL('/akses-ditolak');
    await expect(page.getByRole('heading', { name: 'Akses ditolak' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Beranda akun' })).toHaveCount(0);
  }
  for (const role of ['sekolah', 'pemerintah']) {
    await page.goto(`/${role}/dashboard`);
    await expect(page).toHaveURL('/portal');
    await expect(page.getByRole('heading', { name: 'Beranda akun' })).toHaveCount(0);
  }
});

test('rute belajar SD tetap tersedia', async ({ page }) => {
  const response = await page.goto('/sd/belajar');
  expect(response?.status()).toBe(200);
});
