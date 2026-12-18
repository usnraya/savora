import { expect, test, type Page } from '@playwright/test';
import { doorFor, signIn } from './helpers/sign-in';
import { verifyStaffMfa } from './helpers/totp';

const sections = ['dashboard', 'kasus'];
// Former menus now open the real page that does the job.
const moved: Record<string, string> = {
  'tindak-lanjut': '/sekolah/kasus?tab=aktif', rujukan: '/sekolah/kasus?tab=rujukan',
  verifikasi: '/sekolah/akun-siswa', pelajar: '/sekolah/akun-siswa', edukasi: '/sekolah/akun-siswa/fitur',
  tim: '/sekolah/akun-siswa/staf', pengaturan: '/sekolah/akun-siswa/kebijakan', analitik: '/sekolah/dashboard', audit: '/sekolah/dashboard',
};

for (const section of [...sections, ...Object.keys(moved)]) {
  test(`/sekolah/${section} menolak tamu`, async ({ page }) => {
    await page.goto(`/sekolah/${section}`);
    await expect(page).toHaveURL('/portal');
  });
}

test('/sekolah/kasus/id menolak tamu', async ({ page }) => {
  await page.goto('/sekolah/kasus/11111111-1111-4111-8111-111111111111');
  await expect(page).toHaveURL('/portal');
});

async function masuk(page: Page, who: 'GURU_BK' | 'SISWA_SMP') {
  await signIn(page, doorFor(who), process.env[`DEMO_${who}_EMAIL`] ?? '', process.env[`DEMO_${who}_PASSWORD`] ?? '');
  await page.waitForURL((url) => !url.pathname.startsWith('/login') && !url.pathname.startsWith('/masuk'), { timeout: 60_000 });
}

test.describe('School Protection Center', () => {
  test.skip(!process.env.DEMO_GURU_BK_EMAIL, 'Akun demo sekolah belum disiapkan.');
  test.setTimeout(120_000);

  test('dashboard dan semua modul pada 1440px dan 390px tanpa gulir horizontal', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await masuk(page, 'GURU_BK');
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 900 });
      for (const section of sections) {
        const response = await page.goto(`/sekolah/${section}`);
        expect(response?.status(), `${section} @ ${width}`).toBe(200);
        const navigation = page.getByRole('navigation', { name: 'Navigasi sekolah' });
        await expect(navigation).toBeVisible();
        await expect(navigation.locator('a[aria-current="page"]')).toHaveCount(1);
        await expect(navigation.locator('a[aria-current="page"]')).toHaveAttribute('href', `/sekolah/${section}`);
        await expect(page.getByText(/Akses cepat|Direktori mitra simulasi/)).toHaveCount(0);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${section} @ ${width}`).toBe(true);
      }
    }
    // No menu shows sample data any more; old addresses land on the real page.
    const navigation = page.getByRole('navigation', { name: 'Navigasi sekolah' });
    for (const [section, target] of Object.entries(moved)) {
      await page.goto(`/sekolah/${section}`);
      await expect(page).toHaveURL(target);
      if (target.startsWith('/sekolah/kasus')) await expect(navigation.locator('a[aria-current="page"]')).toHaveAttribute('href', '/sekolah/kasus');
      await expect(page.getByText(/Semua data di halaman ini fiktif|Pelajar contoh/)).toHaveCount(0);
    }
  });

  test('daftar hanya kasus ditugaskan; detail dari server, penyaringan dan 404', async ({ page }) => {
    await masuk(page, 'GURU_BK');
    await page.goto('/sekolah/kasus');
    await expect(page.getByRole('heading', { name: 'Laporan yang ditugaskan' })).toBeVisible();
    const link = page.getByRole('link', { name: 'Buka kasus' }).first();
    const count = await link.count();
    if (count) {
      await link.click();
      await expect(page.getByText('Hanya informasi yang dapat diakses')).toBeVisible();
      await expect(page.getByText(/Identitas pelapor:/)).toHaveCount(0);
    }
    await page.goto('/sekolah/kasus?tab=perlu-tindakan');
    await expect(page.getByRole('link', { name: 'Perlu tindakan', exact: true })).toHaveAttribute('aria-current', 'page');
    const missing = await page.goto('/sekolah/kasus/11111111-1111-4111-8111-111111111111');
    expect(missing?.status()).toBe(404);
  });

  test('lima menu staf dengan tab per menu (akun demo: admin sekolah)', async ({ page }) => {
    test.skip(!process.env.DEMO_GURU_BK_TOTP_SECRET, 'Kode autentikator akun demo belum disiapkan.');
    await page.setViewportSize({ width: 1440, height: 900 });
    await masuk(page, 'GURU_BK');
    await verifyStaffMfa(page, '/sekolah/akun-siswa');
    const navigation = page.getByRole('navigation', { name: 'Navigasi sekolah' });
    await expect(navigation.getByRole('link')).toHaveCount(5);
    for (const name of ['Tindak lanjut', 'Rujukan', 'Komputer kelas', 'Impor siswa']) await expect(navigation.getByRole('link', { name })).toHaveCount(0);
    const pages: [string, string, string, string[]][] = [
      ['/sekolah/akun-siswa', '/sekolah/akun-siswa', 'Siswa & akun', ['Daftar siswa', 'Impor siswa']],
      ['/sekolah/akun-siswa/impor', '/sekolah/akun-siswa', 'Siswa & akun', ['Daftar siswa', 'Impor siswa']],
      ['/sekolah/akun-siswa/fitur', '/sekolah/akun-siswa/fitur', 'Program, tugas & BK', []],
      ['/sekolah/akun-siswa/staf', '/sekolah/akun-siswa/staf', 'Tim & pengaturan', ['Staf', 'Kebijakan login']],
      ['/sekolah/akun-siswa/kebijakan', '/sekolah/akun-siswa/staf', 'Tim & pengaturan', ['Staf', 'Kebijakan login']],
    ];
    for (const [path, active, title, tabs] of pages) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toContainText(`${title} ·`);
      await expect(navigation.locator('a[aria-current="page"]')).toHaveAttribute('href', active);
      const tabNav = page.getByRole('navigation', { name: `Bagian ${title}` });
      if (tabs.length) await expect(tabNav.getByRole('link')).toHaveText(tabs);
      else await expect(tabNav).toHaveCount(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), path).toBe(true);
    }
  });

  test('akun SMP tidak dapat membuka ruang sekolah', async ({ page }) => {
    await masuk(page, 'SISWA_SMP');
    await page.goto('/sekolah/dashboard');
    await expect(page).toHaveURL('/akses-ditolak');
  });
});
