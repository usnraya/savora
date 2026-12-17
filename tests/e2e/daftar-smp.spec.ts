import { createHmac } from 'node:crypto';
import { expect, test } from '@playwright/test';

// SMP self sign-up screens (migration 27). Real Google cannot run here, so the second test signs a
// fictional, already-"verified" activation cookie with the local SAVORA_AUTH_SECRET and does not submit.
const secret = process.env.SAVORA_AUTH_SECRET?.trim() ?? '';

function seal(payload: Record<string, unknown>, ttl: number) {
  const body = Buffer.from(JSON.stringify({ ...payload, exp: Math.floor(Date.now() / 1000) + ttl })).toString('base64url');
  return `${body}.${createHmac('sha256', secret).update(body).digest('base64url')}`;
}

test('tanpa Google, halaman daftar meminta memilih akun Google dulu', async ({ page }) => {
  await page.goto('/daftar?jenjang=smp');
  await expect(page.getByRole('heading', { name: 'Yuk, bikin akunmu' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Lanjut pakai Google' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Kembali' })).toHaveAttribute('href', '/app');
});

test('dengan akun Google terpilih: langkah Jenjang, lalu Profil (kota), lalu Lanjut', async ({ page, context, baseURL }) => {
  test.skip(secret.length < 32, 'SAVORA_AUTH_SECRET belum diisi.');
  await context.addCookies([{ name: 'savora_aktivasi', value: seal({ id: 'e2e', issuer: 'https://accounts.google.com', subject: 'e2e-fiktif', email: 'siswa.fiktif@contoh.example', emailVerified: true, hostedDomain: null, kind: 'personal' }, 600), url: baseURL ?? 'http://localhost:3000' }]);
  await page.goto('/daftar');
  await expect(page.getByRole('heading', { level: 1, name: 'Sekarang kelas berapa?' })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole('list', { name: 'Langkah daftar' }).getByRole('listitem').first()).toHaveAttribute('aria-current', 'step');
  await expect(page.getByRole('radio', { name: /^(SD|SMP|SMA)/ })).toHaveCount(3);
  // Nothing is sent until level and grade are chosen.
  await page.getByRole('button', { name: 'Lanjut' }).click();
  await expect(page.getByRole('main').getByRole('alert')).toContainText('Pilih jenjangmu dulu');
  await page.locator('label').filter({ hasText: /^SD/ }).click();
  for (const g of ['Kelas 1', 'Kelas 6']) await expect(page.getByRole('radio', { name: g })).toHaveCount(1);
  await page.locator('label').filter({ hasText: /^SMP/ }).click();
  await expect(page.getByRole('radio', { name: 'Kelas 1' })).toHaveCount(0);
  await page.locator('label').filter({ hasText: /^8$/ }).click();
  await page.getByRole('button', { name: 'Lanjut' }).click();
  await expect(page).toHaveURL('/daftar?jenjang=smp&kelas=8');
  await expect(page.getByRole('heading', { level: 1, name: 'Kamu tinggal di mana?' })).toBeVisible();
  await expect(page.getByText('SMP · Kelas 8')).toBeVisible();
  await expect(page.getByText('siswa.fiktif@contoh.example')).toBeVisible();
  await page.getByRole('button', { name: 'Lanjut', exact: true }).click();
  await expect(page).toHaveURL('/daftar?jenjang=smp&kelas=8');
  await page.getByRole('combobox', { name: 'Kota / Kabupaten' }).fill('kota bandung');
  await page.getByRole('option', { name: /Kota Bandung/ }).click();
  await expect(page.getByText('Dipilih')).toBeVisible();
  await expect(page.getByRole('checkbox')).toHaveCount(0);
  await expect(page.getByText('Dengan menekan Lanjut')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Akunmu sudah dibuat sekolah?' })).toHaveAttribute('href', '/aktivasi/google');
  // Back to step 1 keeps the choice.
  await page.getByRole('link', { name: 'Ubah' }).click();
  await expect(page.getByRole('radio', { name: 'Kelas 8' })).toBeChecked();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
