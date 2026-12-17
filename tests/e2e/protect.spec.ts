import { expect, test, type Page } from '@playwright/test';
import { doorFor, signIn } from './helpers/sign-in';

const paths = [
  '/pemerintah/dashboard', '/pemerintah/kasus', '/pemerintah/monitoring', '/pemerintah/koordinasi',
  '/pemerintah/sekolah', '/pemerintah/lembaga', '/pemerintah/analitik', '/pemerintah/pemetaan',
  '/pemerintah/program', '/pemerintah/laporan', '/pemerintah/tim', '/pemerintah/audit',
  '/pemerintah/keamanan', '/pemerintah/pengaturan',
];

for (const path of paths) {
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

  test('petugas melihat cakupan sendiri; statistik global dinonaktifkan', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await masuk(page, 'PEMERINTAH_PETUGAS');
    await page.goto('/pemerintah/dashboard');
    await expect(page.getByRole('heading', { name: 'Dashboard SAVORA Protect' })).toBeVisible();
    await expect(page.getByText('Hanya cakupan aksesmu').first()).toBeVisible();
    await expect(page.getByText(/jumlah rujukan akunmu bukan statistik wilayah/i)).toBeVisible();
    await expect(page.getByText(/dinonaktifkan sampai cakupan organisasi/i)).toBeVisible();
    await expect(page.getByText('Kasus wilayah: 24')).toHaveCount(0);

    for (const path of paths) {
      await page.goto(path);
      await expect(page.getByRole('navigation', { name: 'Navigasi SAVORA Protect' })).toBeVisible();
      const selected = page.getByRole('navigation', { name: 'Navigasi SAVORA Protect' }).locator('a[aria-current="page"]');
      await expect(selected).toHaveCount(1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), path).toBe(true);
    }

    await page.goto('/pemerintah/kasus?tab=unassigned');
    await expect(page.getByText('Triase hanya tersedia bagi supervisor.')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Triase rujukan yang belum ditugaskan' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Tugaskan petugas' })).toHaveCount(0);

    await page.goto('/pemerintah/analitik');
    await expect(page.getByText(/cakupan organisasi/i)).toBeVisible();
    await expect(page.getByText(/tidak akan menampilkan hitungan seluruh proyek/i)).toBeVisible();
  });

  test('supervisor mendapat triase minim dan snapshot hanya metadata yang diizinkan', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await masuk(page, 'PEMERINTAH_SUPERVISOR');
    await page.goto('/pemerintah/kasus?tab=unassigned');
    await expect(page.getByRole('heading', { name: 'Triase rujukan yang belum ditugaskan' })).toBeVisible();
    await expect(page.getByText(/tidak memuat isi laporan, nama pelapor, sekolah, atau institusi/i)).toBeVisible();
    await expect(page.getByText(/Ringkasan laporan/)).toHaveCount(0);
    await page.goto('/pemerintah/kasus');
    await expect(page.getByRole('heading', { name: 'Snapshot terbatas' })).toBeVisible();
    await expect(page.getByText(/tanpa uraian bebas, identitas, institusi asal, catatan internal, atau kontak/i)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Unduh CSV' })).toBeVisible();
  });

  test('akun SMP tidak mendapat akses Protect', async ({ page }) => {
    await masuk(page, 'SISWA_SMP');
    await page.goto('/pemerintah/dashboard');
    await expect(page).toHaveURL('/akses-ditolak');
  });
});
