import { expect, test, type Page } from '@playwright/test';
import { doorFor, signIn } from './helpers/sign-in';

const paths = ['/pemerintah/dashboard', '/pemerintah/kasus', '/pemerintah/triase', '/pemerintah/sosialisasi'];
// Former placeholder modules now open the page that does the job.
const moved: Record<string, string> = {
  monitoring: '/pemerintah/kasus', koordinasi: '/pemerintah/kasus', sekolah: '/pemerintah/kasus', lembaga: '/pemerintah/kasus',
  analitik: '/pemerintah/dashboard', pemetaan: '/pemerintah/dashboard', program: '/pemerintah/dashboard', laporan: '/pemerintah/dashboard',
  tim: '/pemerintah/dashboard', audit: '/pemerintah/dashboard', keamanan: '/pemerintah/dashboard', pengaturan: '/pemerintah/dashboard',
};

for (const path of [...paths, ...Object.keys(moved).map((m) => `/pemerintah/${m}`)]) {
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

test.describe('SAVORA Protect — data scope akun', () => {
  test.skip(!email, 'Akun demo pemerintah belum disiapkan.');
  test.setTimeout(120_000);

  test('petugas: menu nyata, sosialisasi, rujukan dan detail, tanpa triase', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await masuk(page, 'PEMERINTAH_PETUGAS');
    const nav = page.getByRole('navigation', { name: 'Navigasi SAVORA Protect' });
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 900 });
      for (const path of ['/pemerintah/dashboard', '/pemerintah/sosialisasi', '/pemerintah/kasus']) {
        const response = await page.goto(path);
        expect(response?.status(), path).toBe(200);
        await expect(nav.locator('a[aria-current="page"]')).toHaveAttribute('href', path);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${path} @ ${width}`).toBe(true);
      }
    }
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect(nav.getByRole('link')).toHaveCount(3);
    // Sosialisasi: three levels, each a ranked list of schools by number of reports.
    await page.goto('/pemerintah/sosialisasi?jenjang=smp');
    await expect(page.getByRole('navigation', { name: 'Pilih jenjang' }).getByRole('link')).toHaveCount(3);
    await expect(page.getByRole('heading', { name: 'Urutan sekolah SMP' })).toBeVisible();
    await expect(page.getByText(/bukan bukti kesalahan sekolah/)).toBeVisible();
    await page.goto('/pemerintah/dashboard');
    await expect(page.getByRole('heading', { name: 'Dashboard SAVORA Protect' })).toBeVisible();
    await expect(page.getByText(/bukan statistik wilayah/)).toBeVisible();
    for (const [section, target] of Object.entries(moved)) {
      await page.goto(`/pemerintah/${section}`);
      await expect(page).toHaveURL(target);
      await expect(page.getByText('Belum tersedia')).toHaveCount(0);
    }
    await page.goto('/pemerintah/triase');
    await expect(page.getByText('Triase hanya tersedia bagi supervisor.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Tugaskan petugas' })).toHaveCount(0);
    await page.goto('/pemerintah/kasus?tab=unassigned');
    await expect(page).toHaveURL('/pemerintah/triase');

    await page.goto('/pemerintah/kasus');
    await expect(page.getByRole('heading', { level: 1, name: 'Rujukan dari sekolah' })).toBeVisible();
    const open = page.getByRole('link', { name: 'Buka rujukan' }).first();
    if (await open.count()) {
      await open.click();
      await expect(page.getByRole('heading', { name: 'Dari sekolah' })).toBeVisible();
      await expect(page.getByRole('heading', { name: 'Alasan rujukan' })).toBeVisible();
      for (const name of ['Simpan penilaian', 'Simpan catatan', 'Kirim permintaan']) await expect(page.getByRole('button', { name })).toBeVisible();
      await expect(nav.locator('a[aria-current="page"]')).toHaveAttribute('href', '/pemerintah/kasus');
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    }
    const missing = await page.goto('/pemerintah/kasus/11111111-1111-4111-8111-111111111111');
    expect(missing?.status()).toBe(404);
  });

  test('supervisor: triase tanpa isi laporan atau sekolah', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await masuk(page, 'PEMERINTAH_SUPERVISOR');
    await page.goto('/pemerintah/triase');
    await expect(page.getByRole('heading', { level: 1, name: 'Rujukan menunggu petugas' })).toBeVisible();
    await expect(page.getByText(/tidak memuat isi laporan, nama pelapor, sekolah, atau institusi/i)).toBeVisible();
    await expect(page.getByText(/Alasan rujukan|Laporan pelajar/)).toHaveCount(0);
    await expect(page.getByRole('navigation', { name: 'Navigasi SAVORA Protect' }).locator('a[aria-current="page"]')).toHaveAttribute('href', '/pemerintah/triase');
  });

  test('akun SMP tidak mendapat akses Protect', async ({ page }) => {
    await masuk(page, 'SISWA_SMP');
    await page.goto('/pemerintah/dashboard');
    await expect(page).toHaveURL('/akses-ditolak');
  });
});
