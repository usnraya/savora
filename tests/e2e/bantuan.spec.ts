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

test('bantuan dari Aplikasi kembali ke Aplikasi, dari Portal kembali ke Portal', async ({ page }) => {
  await page.goto('/app');
  await page.getByRole('link', { name: 'Ada yang bingung? Tanya di sini' }).click();
  await expect(page.getByRole('heading', { name: 'Kamu tidak harus menghadapi ini sendirian.' })).toBeVisible();
  await page.getByRole('link', { name: 'Kembali ke Aplikasi' }).click();
  await expect(page).toHaveURL('/app');
  await page.goto('/portal');
  await page.getByRole('link', { name: 'Bantuan', exact: true }).click();
  await page.getByRole('link', { name: 'Kembali ke Portal' }).click();
  await expect(page).toHaveURL('/portal');
  // Unknown values fall back to the website.
  await page.goto('/bantuan?dari=https://contoh.invalid');
  await expect(page.getByRole('link', { name: 'Kembali ke beranda' })).toHaveAttribute('href', '/beranda');
});
