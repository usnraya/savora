import { expect, test } from '@playwright/test';

test('latihan ide pokok dapat diperiksa dan diulang tanpa menyimpan jawaban', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 900 });
  await page.goto('/sd/belajar/bahasa-indonesia');
  await expect(page.getByRole('heading', { name: 'Ide pokok paragraf', level: 1 })).toBeVisible();
  await expect(page.getByText(/jawaban dan hasil tidak disimpan/)).toBeVisible();
  await expect(page.getByText(/untuk mendapat XP/)).toBeVisible();
  await expect(page.getByText(/bukan seluruh pelajaran/)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  await page.getByRole('button', { name: 'Periksa jawaban' }).click();
  await expect(page.getByRole('status')).toHaveText('Pilih satu jawaban untuk setiap soal.');
  const first = page.getByRole('group', { name: /1\. Taman sekolah/ });
  const second = page.getByRole('group', { name: /2\. Kalimat manakah/ });
  const third = page.getByRole('group', { name: /3\. Rina membawa/ });
  await first.getByLabel('Taman sekolah dirawat bersama', { exact: true }).check();
  await second.getByLabel('Sepeda disimpan di garasi').check();
  await third.getByLabel('Kebiasaan Rina membantu mengurangi sampah').check();
  await page.getByRole('button', { name: 'Periksa jawaban' }).click();
  await expect(page.getByRole('status')).toHaveText('Hasil: 2 dari 3 jawaban benar. Kamu bisa mencoba lagi.');
  await expect(first.getByText(/Benar\./)).toBeVisible();
  await expect(second.getByText(/Belum tepat\. Jawaban yang benar: Bersepeda melatih otot kaki/)).toBeVisible();
  await expect(second).toHaveAttribute('aria-describedby', 'feedback-1');
  await page.getByRole('button', { name: 'Coba lagi' }).click();
  await expect(first.getByLabel('Taman sekolah dirawat bersama', { exact: true })).not.toBeChecked();
  await first.getByLabel('Taman sekolah dirawat bersama', { exact: true }).check();
  await page.reload();
  await expect(first.getByLabel('Taman sekolah dirawat bersama', { exact: true })).not.toBeChecked();
  await expect(page.getByRole('button', { name: 'Periksa jawaban' })).toBeVisible();
});
