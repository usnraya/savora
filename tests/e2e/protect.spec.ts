import { expect, test, type Page } from '@playwright/test';
import { doorFor, signIn } from './helpers/sign-in';

const paths = ['/pemerintah/dashboard', '/pemerintah/sosialisasi'];
// Former modules, including cases, referrals and triage, now open the overview.
const moved = ['kasus', 'triase', 'monitoring', 'koordinasi', 'sekolah', 'lembaga', 'analitik', 'pemetaan', 'program', 'laporan', 'tim', 'audit', 'keamanan', 'pengaturan'];

for (const path of [...paths, ...moved.map((m) => `/pemerintah/${m}`)]) {
  test(`${path} menolak tamu tanpa sesi`, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveURL('/portal');
  });
}
test('/pemerintah/kasus/id menolak tamu', async ({ page }) => {
  await page.goto('/pemerintah/kasus/11111111-1111-4111-8111-111111111111');
  await expect(page).toHaveURL('/portal');
});

const email = process.env.DEMO_PEMERINTAH_PETUGAS_EMAIL;
async function masuk(page: Page, who: 'PEMERINTAH_PETUGAS' | 'PEMERINTAH_SUPERVISOR' | 'SISWA_SMP') {
  await signIn(page, doorFor(who), process.env[`DEMO_${who}_EMAIL`] ?? '', process.env[`DEMO_${who}_PASSWORD`] ?? '');
  await page.waitForURL((url) => !url.pathname.startsWith('/login') && !url.pathname.startsWith('/masuk'), { timeout: 60_000 });
}

test.describe('SAVORA Protect — hanya pemantauan sosialisasi', () => {
  test.skip(!email, 'Akun demo pemerintah belum disiapkan.');
  test.setTimeout(120_000);

  test('petugas: Beranda dan Sosialisasi saja, tanpa rujukan, triase, atau notifikasi', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await masuk(page, 'PEMERINTAH_PETUGAS');
    const nav = page.getByRole('navigation', { name: 'Navigasi SAVORA Protect' });
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 900 });
      for (const path of paths) {
        const response = await page.goto(path);
        expect(response?.status(), path).toBe(200);
        await expect(nav.locator('a[aria-current="page"]')).toHaveAttribute('href', path);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${path} @ ${width}`).toBe(true);
      }
    }
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect(nav.getByRole('link')).toHaveCount(2);
    await page.goto('/pemerintah/sosialisasi?jenjang=smp');
    await expect(page.getByRole('navigation', { name: 'Pilih jenjang' }).getByRole('link')).toHaveCount(3);
    await expect(page.getByRole('heading', { name: 'Urutan sekolah SMP' })).toBeVisible();
    await expect(page.getByText(/bukan bukti kesalahan sekolah/).first()).toBeVisible();
    await page.goto('/pemerintah/dashboard');
    await expect(page.getByRole('heading', { level: 1, name: 'Sekolah yang perlu sosialisasi lebih dulu' })).toBeVisible();
    for (const level of ['sd', 'smp', 'sma']) await expect(page.locator(`main a[href="/pemerintah/sosialisasi?jenjang=${level}"]`)).toBeVisible();
    await expect(page.getByText(/rujukan/i)).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Notifikasi/ })).toHaveCount(0);
    for (const section of [...moved, 'kasus/11111111-1111-4111-8111-111111111111']) {
      await page.goto(`/pemerintah/${section}`);
      await expect(page).toHaveURL('/pemerintah/dashboard');
    }
  });

  test('akun SMP tidak mendapat akses Protect', async ({ page }) => {
    await masuk(page, 'SISWA_SMP');
    await page.goto('/pemerintah/dashboard');
    await expect(page).toHaveURL('/akses-ditolak');
  });
});
