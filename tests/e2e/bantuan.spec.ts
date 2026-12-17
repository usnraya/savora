import { expect, test } from '@playwright/test';

test('panduan bantuan menjelaskan batasan prototipe', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/tentang');
  await page.getByRole('link', { name: 'Lihat panduan bantuan' }).click();
  await expect(page.getByRole('heading', { name: 'Kamu tidak harus menghadapi ini sendirian.' })).toBeVisible();
  await expect(page.getByText(/SAVORA belum menerima laporan/)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('link', { name: 'Kembali ke beranda' }).click();
  await expect(page).toHaveURL('/beranda');
});
