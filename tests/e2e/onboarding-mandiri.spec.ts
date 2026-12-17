import { createHmac } from 'node:crypto';
import { expect, test } from '@playwright/test';

// Full self sign-up and level switching through the real screens (migration 35). Google itself cannot
// run here, so a fictional, already "verified" activation cookie is signed with the local
// SAVORA_AUTH_SECRET. Each run creates one fictional self sign-up student in the demo database.
const secret = process.env.SAVORA_AUTH_SECRET?.trim() ?? '';
const shots = process.env.SAVORA_SHOTS ?? '';

function seal(payload: Record<string, unknown>, ttl: number) {
  const body = Buffer.from(JSON.stringify({ ...payload, exp: Math.floor(Date.now() / 1000) + ttl })).toString('base64url');
  return `${body}.${createHmac('sha256', secret).update(body).digest('base64url')}`;
}

test('daftar mandiri sampai Siap, lalu ganti jenjang SD, SMP, SMA tanpa masuk lagi', async ({ page, context, baseURL }) => {
  test.skip(secret.length < 32, 'SAVORA_AUTH_SECRET belum diisi.');
  test.setTimeout(240_000);
  const snap = async (name: string) => { if (shots) await page.screenshot({ path: `${shots}/${name}.png`, fullPage: true }); };
  const run = `${Date.now()}`;
  await context.addCookies([{ name: 'savora_aktivasi', url: baseURL ?? 'http://localhost:3000', value: seal({
    id: `e2e-${run}`, issuer: 'https://accounts.google.com', subject: `e2e-mandiri-${run}`,
    email: `mandiri.${run}@contoh.example`, emailVerified: true, hostedDomain: null, kind: 'personal' }, 600) }]);

  // Step 1: level and grade.
  await page.goto('/daftar');
  await expect(page.getByRole('heading', { level: 1, name: 'Sekarang kelas berapa?' })).toBeVisible({ timeout: 30_000 });
  await page.locator('label').filter({ hasText: /^SD/ }).click();
  await page.locator('label').filter({ hasText: /^3$/ }).click();
  await page.getByRole('button', { name: 'Lanjut' }).click();
  // Step 2: city.
  await expect(page).toHaveURL('/daftar?jenjang=sd&kelas=3');
  await page.getByRole('combobox', { name: 'Kota / Kabupaten' }).fill('kota bandung');
  await page.getByRole('option', { name: /Kota Bandung/ }).click();
  await page.getByRole('button', { name: 'Lanjut', exact: true }).click();
  // Step 3: ready.
  await expect(page).toHaveURL('/daftar/siap', { timeout: 60_000 });
  await expect(page.getByRole('heading', { level: 1, name: 'Akunmu sudah siap!' })).toBeVisible();
  await expect(page.getByRole('list', { name: 'Langkah daftar' }).getByRole('listitem').last()).toHaveAttribute('aria-current', 'step');
  await expect(page.locator('dl')).toContainText('SD');
  await expect(page.locator('dl')).toContainText('3');
  await expect(page.getByRole('link', { name: /^Hubungkan ke sekolah/ })).toHaveAttribute('href', '/hubungkan-sekolah?baru=1');
  await snap('m-siap');
  await page.getByRole('link', { name: 'Mulai belajar' }).click();
  await expect(page).toHaveURL(/\/sd\/app$/, { timeout: 60_000 });
  const menu = page.getByRole('navigation', { name: 'Menu utama' });
  await expect(menu.getByRole('link', { name: 'Bermain' })).toBeVisible();

  // Switch to SMP 8 from the header badge: no new sign-in.
  await page.getByRole('link', { name: 'Jenjang SD. Ganti jenjang atau kelas' }).click();
  await expect(page).toHaveURL('/jenjang');
  await expect(page.getByRole('heading', { level: 1, name: 'Sekarang kelas berapa?' })).toBeVisible();
  await expect(page.getByRole('radio', { name: /^SD/ })).toBeChecked();
  await expect(page.getByRole('radio', { name: 'Kelas 3' })).toBeChecked();
  await snap('m-jenjang');
  await page.locator('label').filter({ hasText: /^SMP/ }).click();
  await expect(page.getByRole('radio', { name: 'Kelas 3' })).toHaveCount(0);
  await page.locator('label').filter({ hasText: /^8$/ }).click();
  await page.getByRole('button', { name: 'Simpan' }).click();
  await expect(page).toHaveURL(/\/smp\/app$/, { timeout: 60_000 });
  await expect(page.getByRole('link', { name: 'Jenjang SMP. Ganti jenjang atau kelas' })).toBeVisible();
  await expect(menu.getByRole('link', { name: 'Safe Space' })).toBeVisible();
  await snap('m-smp');
  // The old level is closed now; the server decides from the new membership.
  await page.goto('/sd/app');
  await expect(page).toHaveURL(/\/akses-ditolak$/);

  // Switch to SMA 11.
  await page.goto('/jenjang');
  await expect(page.getByRole('radio', { name: /^SMP/ })).toBeChecked();
  await page.locator('label').filter({ hasText: /^SMA/ }).click();
  await page.locator('label').filter({ hasText: /^11$/ }).click();
  await page.getByRole('button', { name: 'Simpan' }).click();
  await expect(page).toHaveURL(/\/sma\/app$/, { timeout: 60_000 });
  await expect(menu.getByRole('link', { name: 'Eksplorasi' })).toBeVisible();

  // Back to SD, grade 1: the youngest band.
  await page.goto('/jenjang');
  await page.locator('label').filter({ hasText: /^SD/ }).click();
  await page.locator('label').filter({ hasText: /^1$/ }).click();
  await page.getByRole('button', { name: 'Simpan' }).click();
  await expect(page).toHaveURL(/\/sd\/app$/, { timeout: 60_000 });
  await expect(page.locator('[data-band="awal"]')).toHaveCount(1);
  await snap('m-sd1');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
