import { expect, test, type Page } from '@playwright/test';
import { signIn } from './helpers/sign-in';
import { verifyStaffMfa } from './helpers/totp';

const email = process.env.DEMO_GURU_BK_EMAIL;
test.skip(!email, 'Akun demo belum disiapkan (.env.demo.local).');

async function masuk(page: Page) {
  await signIn(page, 'portal', email ?? '', process.env.DEMO_GURU_BK_PASSWORD ?? '');
  await page.waitForURL((url) => !url.pathname.startsWith('/masuk'), { timeout: 30_000 });
}

test('portal sekolah: menu Siswa & akun terbuka dan hanya admin terverifikasi yang mengelola', async ({ page }) => {
  await masuk(page);
  await page.goto('/sekolah/dashboard');
  await page.getByRole('navigation', { name: 'Navigasi sekolah' }).getByRole('link', { name: 'Siswa & akun' }).click();
  await expect(page).toHaveURL(/\/sekolah\/akun-siswa/, { timeout: 20_000 });
  const heading = page.getByRole('heading', { level: 1 });
  // Since migration 16 staff must finish two-step verification first; no student data before that.
  if (await page.getByText('Verifikasi dua langkah diperlukan').count()) {
    await expect(page.getByRole('table')).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Atur atau masukkan kode verifikasi' })).toHaveAttribute('href', /\/keamanan\?kembali=/);
    if (!process.env.DEMO_GURU_BK_TOTP_SECRET) return;
    await verifyStaffMfa(page, '/sekolah/akun-siswa');
  }
  await expect(heading).toContainText('Siswa & akun');
  if (await page.getByText('Akun ini belum ditugaskan sebagai admin sekolah').count()) return;
  await expect(page.getByRole('table')).toBeVisible();
  await page.getByRole('link', { name: 'Impor siswa' }).click();
  await expect(page.getByRole('button', { name: 'Pratinjau' })).toBeDisabled();
  await page.getByRole('navigation', { name: 'Navigasi sekolah' }).getByRole('link', { name: 'Tim & pengaturan' }).click();
  await page.getByRole('link', { name: 'Kebijakan login' }).click();
  await expect(page.getByRole('heading', { name: 'Cara masuk SMP' })).toBeVisible();
});

test('sekolah lain lewat parameter URL ditolak', async ({ page }) => {
  await masuk(page);
  await page.goto('/sekolah/akun-siswa?sekolah=00000000-0000-4000-8000-000000000000');
  // Unknown or foreign school falls back to schools this account administers; nothing foreign is shown.
  await expect(page.getByText('00000000-0000-4000-8000-000000000000')).toHaveCount(0);
});

test('verifikasi dua langkah: halaman keamanan menyiapkan QR TOTP untuk staf', async ({ page }) => {
  await masuk(page);
  await page.goto('/keamanan?kembali=%2Fsekolah%2Fakun-siswa');
  const start = page.getByRole('button', { name: 'Mulai' });
  // Already enrolled staff see the code prompt instead; both mean MFA is available.
  if (!(await start.count())) {
    await expect(page.getByLabel('Kode 6 angka')).toBeVisible({ timeout: 20_000 });
    return;
  }
  await start.click();
  await expect(page.getByRole('img', { name: 'Kode QR untuk aplikasi autentikator' })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByLabel('Kode 6 angka')).toBeVisible();
});
