import { expect, test } from '@playwright/test';

for (const width of [360, 1280]) {
  test(`indeks SD menyediakan latihan dan panduan pada lebar ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/sd');
    await expect(page).toHaveURL(/\/sd$/);
    await expect(page.getByRole('heading', { name: 'Yuk, belajar bersama!' })).toBeVisible();
    await expect(page.getByText(/jawaban dan hasil tidak disimpan/)).toBeVisible();
    await expect(page.getByText(/untuk mendapat XP/)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

    await page.getByRole('link', { name: 'Mulai keamanan digital' }).click();
    await expect(page).toHaveURL(/\/sd\/belajar$/);
    await expect(page.getByRole('heading', { name: 'Menjaga informasi pribadi' })).toBeVisible();
    await page.goto('/sd');
    await page.getByRole('link', { name: 'Mulai matematika' }).click();
    await expect(page).toHaveURL(/\/sd\/belajar\/matematika$/);
    await expect(page.getByRole('heading', { name: 'Pecahan dan persen', exact: true })).toBeVisible();
    await page.goto('/sd');
    await page.getByRole('link', { name: 'Mulai Bahasa Indonesia' }).click();
    await expect(page).toHaveURL(/\/sd\/belajar\/bahasa-indonesia$/);
    await expect(page.getByRole('heading', { name: 'Ide pokok paragraf', level: 1 })).toBeVisible();
    await page.goto('/sd');
    await page.getByRole('link', { name: 'Mulai pertemanan' }).click();
    await expect(page).toHaveURL(/\/sd\/belajar\/pertemanan$/);
    await expect(page.getByRole('heading', { name: 'Berteman tanpa perundungan', level: 1 })).toBeVisible();
    await page.goto('/sd');
    await page.getByRole('link', { name: 'Panduan bantuan', exact: true }).click();
    await expect(page).toHaveURL(/\/sd\/bantuan$/);
  });
}
