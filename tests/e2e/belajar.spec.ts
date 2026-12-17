import { expect, test } from '@playwright/test';

test('latihan lokal menilai, menjelaskan, dan mengulang tanpa menyimpan', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 900 });
  await page.goto('http://localhost:3000/sd/belajar');
  await expect(page.getByRole('heading', { name: 'Menjaga informasi pribadi' })).toBeVisible();
  await expect(page.getByText(/untuk mendapat XP/)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  await page.getByRole('button', { name: 'Periksa jawaban' }).click();
  await expect(page.getByText('Pilih satu jawaban untuk setiap pertanyaan sebelum memeriksa.')).toBeVisible();
  await page.getByLabel('Warna kesukaan').check();
  await page.getByLabel('Tidak memberikannya dan meminta bantuan orang dewasa tepercaya').check();
  await page.getByLabel('Berhenti membalas dan bercerita kepada orang dewasa tepercaya').check();
  await page.getByRole('button', { name: 'Periksa jawaban' }).click();
  await expect(page.getByText('Hasil: 2 dari 3 jawaban benar. Kamu bisa mencoba lagi.')).toBeVisible();
  await expect(page.getByText(/Belum tepat/)).toBeVisible();
  await expect(page.getByText(/Alamat rumah dapat membantu/)).toBeVisible();
  await page.getByRole('button', { name: 'Coba lagi' }).click();
  await expect(page.getByLabel('Warna kesukaan')).not.toBeChecked();
  await page.getByLabel('Alamat rumah', { exact: true }).check();
  await page.getByLabel('Tidak memberikannya dan meminta bantuan orang dewasa tepercaya').check();
  await page.getByLabel('Berhenti membalas dan bercerita kepada orang dewasa tepercaya').check();
  await page.getByRole('button', { name: 'Periksa jawaban' }).click();
  await expect(page.getByText('Hasil: 3 dari 3 jawaban benar. Kamu bisa mencoba lagi.')).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('Alamat rumah', { exact: true })).not.toBeChecked();
  await expect(page.getByText(/Hasil:/)).toHaveCount(0);
});
