import { expect, test } from '@playwright/test';

test('latihan matematika dapat diperiksa dan diulang tanpa menyimpan jawaban', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 900 });
  await page.goto('/sd/belajar/matematika');
  await expect(page.getByRole('heading', { name: 'Pecahan dan persen', level: 1, exact: true })).toBeVisible();
  await expect(page.getByText(/jawaban dan hasil tidak disimpan/)).toBeVisible();
  await expect(page.getByText(/untuk mendapat XP/)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  await page.getByRole('button', { name: 'Periksa jawaban' }).click();
  await expect(page.getByText('Pilih satu jawaban untuk setiap soal.')).toBeVisible();
  await page.getByRole('group', { name: '1. Berapa persen nilai 1/2?' }).getByLabel('50%').check();
  await page.getByRole('group', { name: /2\. Pecahan/ }).getByLabel('1/2').check();
  await page.getByRole('group', { name: '3. Berapa nilai 20% dari 30?' }).getByLabel('6', { exact: true }).check();
  await page.getByRole('button', { name: 'Periksa jawaban' }).click();
  await expect(page.getByText('Hasil: 2 dari 3 jawaban benar. Kamu bisa mencoba lagi.')).toBeVisible();
  await expect(page.getByText('25% = 25/100 = 1/4.', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Coba lagi' }).click();
  await expect(page.getByLabel('50%')).not.toBeChecked();
  await page.getByLabel('50%').check();
  await page.reload();
  await expect(page.getByLabel('50%')).not.toBeChecked();
  await expect(page.getByRole('button', { name: 'Periksa jawaban' })).toBeVisible();
});
