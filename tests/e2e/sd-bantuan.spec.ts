import { expect, test } from '@playwright/test';

test('panduan bantuan SD mudah diakses dan menjelaskan keterbatasan', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/sd/bantuan');
  await expect(page.getByRole('heading', { name: 'Kamu boleh meminta bantuan.' })).toBeVisible();
  await expect(page.getByText('Aplikasi ini belum bisa menerima cerita atau laporan.')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('link', { name: 'Lihat panduan bantuan lainnya' }).click();
  await expect(page).toHaveURL('/bantuan');
});
