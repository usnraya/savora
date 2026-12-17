import { expect, test } from '@playwright/test';

test('latihan pertemanan dapat diperiksa dan diulang tanpa menyimpan jawaban', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 900 });
  await page.goto('/sd/belajar/pertemanan');
  await expect(page.getByRole('heading', { name: 'Berteman tanpa perundungan', level: 1 })).toBeVisible();
  await expect(page.getByText(/jawaban dan hasil tidak disimpan/)).toBeVisible();
  await expect(page.getByText(/untuk mendapat XP/)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  await page.getByRole('button', { name: 'Periksa jawaban' }).click();
  await expect(page.getByRole('status')).toHaveText('Pilih satu jawaban untuk setiap soal.');
  await page.getByLabel('Ejekan berulang kepada teman yang sulit membela diri').check();
  await page.getByLabel('Ikut mengejek agar diterima').check();
  await page.getByLabel('Ceritakan kepada orang dewasa tepercaya lainnya').check();
  await page.getByRole('button', { name: 'Periksa jawaban' }).click();
  await expect(page.getByRole('status')).toHaveText('Hasil: 2 dari 3 jawaban benar. Kamu bisa mencoba lagi.');
  await expect(page.getByText('Belum tepat. Temani jika aman dan minta bantuan orang dewasa tepercaya.')).toBeVisible();
  await page.getByRole('button', { name: 'Coba lagi' }).click();
  await expect(page.getByLabel('Ejekan berulang kepada teman yang sulit membela diri')).not.toBeChecked();
  await page.getByLabel('Ejekan berulang kepada teman yang sulit membela diri').check();
  await page.reload();
  await expect(page.getByLabel('Ejekan berulang kepada teman yang sulit membela diri')).not.toBeChecked();
  await expect(page.getByRole('button', { name: 'Periksa jawaban' })).toBeVisible();
});
