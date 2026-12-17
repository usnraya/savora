import { expect, test } from '@playwright/test';

test('progres SD menolak tamu tanpa sesi', async ({ page }) => {
  await page.goto('/sd/progres');
  await expect(page).toHaveURL('/akses-ditolak');
});

test('tamu bisa mengerjakan latihan dan tawaran simpan hasil muncul tanpa mengirim apa pun otomatis', async ({ page }) => {
  const posts: string[] = [];
  page.on('request', (r) => { if (r.method() === 'POST') posts.push(r.url()); });
  await page.goto('/sd/belajar/matematika');
  await page.getByRole('group', { name: '1. Berapa persen nilai 1/2?' }).getByLabel('50%').check();
  await page.getByRole('group', { name: /2\. Pecahan/ }).getByLabel('1/4').check();
  await page.getByRole('group', { name: '3. Berapa nilai 20% dari 30?' }).getByLabel('6', { exact: true }).check();
  await page.getByRole('button', { name: 'Periksa jawaban' }).click();
  await expect(page.getByText('Hasil: 3 dari 3 jawaban benar')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Simpan hasil dan XP' })).toBeVisible();
  expect(posts).toEqual([]);
  await page.getByRole('button', { name: 'Simpan hasil dan XP' }).click();
  await expect(page.getByText(/Hasil belum tersimpan/)).toBeVisible({ timeout: 30_000 });
});
