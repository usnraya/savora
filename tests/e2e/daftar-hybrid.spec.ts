import { createHmac } from 'node:crypto';
import { expect, test } from '@playwright/test';

// Hybrid sign-up screens (migrations 32 and 33). Real Google cannot run here, so the guardian and
// activation cookies are signed locally with fictional identities, and no form is submitted.
const secret = process.env.SAVORA_AUTH_SECRET?.trim() ?? '';

function seal(payload: Record<string, unknown>, ttl: number) {
  const body = Buffer.from(JSON.stringify({ ...payload, exp: Math.floor(Date.now() / 1000) + ttl })).toString('base64url');
  return `${body}.${createHmac('sha256', secret).update(body).digest('base64url')}`;
}

test('anak SD tanpa Google bisa didaftarkan orang tua, tanpa kode sekolah', async ({ page }) => {
  await page.goto('/daftar');
  await page.getByRole('link', { name: /^Belum punya akun Google/ }).click();
  await expect(page).toHaveURL('/daftar/sd');
  await expect(page.getByRole('heading', { level: 1, name: 'Daftar bersama orang tua' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Orang tua: lanjut dengan Google' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Kembali' })).toHaveAttribute('href', '/daftar');
});

test('dengan Google orang tua: pilih kelas, daerah, PIN, dan persetujuan', async ({ page, context, baseURL }) => {
  test.skip(secret.length < 32, 'SAVORA_AUTH_SECRET belum diisi.');
  await context.addCookies([{ name: 'savora_wali', value: seal({ issuer: 'https://accounts.google.com', subject: 'e2e-wali-fiktif', email: 'wali.fiktif@contoh.example', emailVerified: true }, 600), url: baseURL ?? 'http://localhost:3000' }]);
  await page.goto('/daftar/sd');
  await expect(page.getByRole('heading', { level: 1, name: 'Sedikit lagi!' })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText('wali.fiktif@contoh.example')).toBeVisible();
  for (const g of ['1', '2', '3', '4', '5', '6']) await expect(page.getByRole('radio', { name: `Kelas ${g}` })).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Kota / Kabupaten' })).toBeVisible();
  await page.getByRole('combobox', { name: 'Kota / Kabupaten' }).fill('bandung');
  await expect(page.getByRole('option').first()).toBeVisible();
  await page.getByRole('option').first().click();
  await expect(page.getByText('Dipilih')).toBeVisible();
  await expect(page.getByRole('checkbox')).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Buat akun' })).toBeVisible();
  // Nothing is sent while required fields are empty.
  await page.getByRole('button', { name: 'Buat akun' }).click();
  await expect(page.getByText('Pilih kelas dulu.')).toBeVisible();
  await expect(page).toHaveURL('/daftar/sd');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test('halaman orang tua meminta Google dulu', async ({ page }) => {
  await page.goto('/wali');
  await expect(page.getByRole('heading', { level: 1, name: 'Kelola akun SD anak' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Masuk dengan Google orang tua' })).toBeVisible();
});

test('daftar SMA tanpa kode juga tersedia', async ({ page }) => {
  await page.goto('/daftar/sma');
  await expect(page).toHaveURL('/daftar?jenjang=sma');
  await expect(page.getByRole('heading', { level: 1, name: 'Yuk, bikin akunmu' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Lanjut pakai Google' })).toBeVisible();
});

test('hubungkan sekolah tanpa sesi mengarahkan untuk masuk dulu', async ({ page }) => {
  await page.goto('/hubungkan-sekolah');
  await expect(page.getByRole('heading', { level: 1, name: 'Hubungkan sekolah' })).toBeVisible();
  await expect(page.getByText('Masuk dulu ke akun SAVORA-mu')).toBeVisible();
});

test('layar masuk tetap terbaca dan tidak melebar', async ({ page }) => {
  await page.goto('/app');
  await expect(page.getByRole('heading', { level: 1, name: 'Selamat datang di SAVORA' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
