import { createHmac } from 'node:crypto';
import { expect, test } from '@playwright/test';

// SMP self sign-up screens (migration 27). Real Google cannot run here, so the second test signs a
// fictional, already-"verified" activation cookie with the local SAVORA_AUTH_SECRET and does not submit.
const secret = process.env.SAVORA_AUTH_SECRET?.trim() ?? '';

function seal(payload: Record<string, unknown>, ttl: number) {
  const body = Buffer.from(JSON.stringify({ ...payload, exp: Math.floor(Date.now() / 1000) + ttl })).toString('base64url');
  return `${body}.${createHmac('sha256', secret).update(body).digest('base64url')}`;
}

test('tanpa Google, halaman daftar SMP meminta memilih akun Google dulu', async ({ page }) => {
  await page.goto('/masuk?jenjang=smp');
  await expect(page.getByText('Belum punya akun? Pakai Google untuk daftar sendiri, tanpa kode sekolah.')).toHaveCount(0);
  await page.goto('/daftar/smp');
  await expect(page.getByRole('heading', { name: 'Daftar sebagai siswa SMP' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Lanjut dengan Google' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Kembali' })).toHaveAttribute('href', '/masuk?jenjang=smp');
});

test('dengan akun Google terpilih: cukup pilih kelas dan kota, lalu Mulai', async ({ page, context, baseURL }) => {
  test.skip(secret.length < 32, 'SAVORA_AUTH_SECRET belum diisi.');
  await context.addCookies([{ name: 'savora_aktivasi', value: seal({ id: 'e2e', issuer: 'https://accounts.google.com', subject: 'e2e-fiktif', email: 'siswa.fiktif@contoh.example', emailVerified: true, hostedDomain: null, kind: 'personal' }, 600), url: baseURL ?? 'http://localhost:3000' }]);
  await page.goto('/aktivasi/google');
  await expect(page.getByRole('heading', { name: 'Akun Google ini belum terdaftar' })).toBeVisible({ timeout: 30_000 });
  await page.getByRole('link', { name: /^Siswa SMP tanpa kode/ }).click();
  await expect(page).toHaveURL('/daftar/smp');
  await expect(page.getByText('siswa.fiktif@contoh.example')).toBeVisible();
  for (const g of ['Kelas 7', 'Kelas 8', 'Kelas 9']) await expect(page.getByRole('radio', { name: g })).toBeVisible();
  // Nothing is sent until grade and city are filled in.
  await page.getByRole('button', { name: 'Mulai', exact: true }).click();
  await expect(page).toHaveURL('/daftar/smp');
  await page.getByRole('radio', { name: 'Kelas 8' }).check();
  await expect(page.getByRole('radio', { name: 'Kelas 8' })).toBeChecked();
  await page.getByRole('combobox', { name: 'Kota / Kabupaten' }).fill('kota bandung');
  await page.getByRole('option', { name: /Kota Bandung/ }).click();
  await expect(page.getByText('Dipilih')).toBeVisible();
  // Short screen: no agreement checkbox to tick; the terms are stated next to the button.
  await expect(page.getByRole('checkbox')).toHaveCount(0);
  await expect(page.getByText('Dengan menekan Mulai')).toBeVisible();
  await expect(page.getByRole('link', { name: /^Akunmu sudah dibuat sekolah\?/ })).toHaveAttribute('href', '/aktivasi/google');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
