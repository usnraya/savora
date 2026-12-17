import { expect, test } from '@playwright/test';
import { signIn } from './helpers/sign-in';

const email = process.env.DEMO_PEMERINTAH_PETUGAS_EMAIL;
test.skip(!email, 'Akun demo pemerintah belum disiapkan.');

test('profil berada di topbar; menu dropdown memuat Keluar dengan ikon merah', async ({ page }) => {
  await signIn(page, 'portal', email ?? '', process.env.DEMO_PEMERINTAH_PETUGAS_PASSWORD ?? '');
  await page.waitForURL((url) => !url.pathname.startsWith('/login') && !url.pathname.startsWith('/masuk'), { timeout: 60_000 });
  await page.goto('/pemerintah/dashboard');
  await expect(page.getByRole('navigation', { name: 'Navigasi SAVORA Protect' }).getByRole('button', { name: 'Keluar' })).toHaveCount(0);

  const profile = page.locator('details').filter({ hasText: 'Petugas pemerintah' });
  await expect(profile).toBeVisible();
  const trigger = profile.locator('summary');
  await expect(profile).not.toHaveAttribute('open', '');
  await trigger.click();
  await expect(profile).toHaveAttribute('open', '');
  const menu = page.getByRole('button', { name: 'Keluar' });
  await expect(menu).toBeVisible();
  await expect(menu.locator('svg')).toBeVisible();
  await expect(menu).toContainText('Keluar');

  await page.keyboard.press('Escape');
  await profile.evaluate((element: HTMLDetailsElement) => { element.open = false; });
  await expect(profile).not.toHaveAttribute('open', '');

  await trigger.click();
  await page.getByRole('button', { name: 'Keluar' }).click();
  await expect(page).toHaveURL('/portal?keluar=1');
});
