import { expect, test } from '@playwright/test';
import { signIn } from './helpers/sign-in';

test('Cara masuk tanpa sesi diarahkan ke halaman masuk', async ({ page }) => {
  await page.goto('/profil/masuk');
  await expect(page).toHaveURL(/\/app/, { timeout: 20_000 });
});

test('memulai penautan Google tanpa sesi tidak menuju Google', async ({ request }) => {
  const res = await request.post('/auth/google', { form: { tujuan: 'tautkan' }, maxRedirects: 0 });
  expect(res.status()).toBe(303);
  expect(res.headers().location ?? '').not.toContain('accounts.google.com');
});

const email = process.env.DEMO_SISWA_SMP_EMAIL;
test('akun demo lama melihat Cara masuk tanpa pilihan yang tidak berlaku', async ({ page }) => {
  test.skip(!email, 'Akun demo belum disiapkan (.env.demo.local).');
  await signIn(page, 'smp', email ?? '', process.env.DEMO_SISWA_SMP_PASSWORD ?? '');
  await page.waitForURL((url) => !url.pathname.startsWith('/masuk'), { timeout: 30_000 });
  await page.goto('/profil/masuk');
  await expect(page.getByRole('heading', { level: 1, name: 'Cara masuk' })).toBeVisible({ timeout: 20_000 });
  // Before migration 14 is applied, or for legacy demo accounts, nothing can be changed here.
  await expect(page.getByRole('button', { name: 'Pilih akun Google' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Perangkat dan sesi' })).toBeVisible();
});

test('pindah sekolah tanpa sesi diarahkan ke halaman masuk', async ({ page }) => {
  await page.goto('/pindah');
  await expect(page).toHaveURL(/\/app/, { timeout: 20_000 });
});
