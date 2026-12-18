import { expect, test, type Page } from '@playwright/test';
import { doorFor, signIn } from './helpers/sign-in';

const paths = ['/smp/app', '/smp/app/belajar', '/smp/app/safe-space', '/smp/app/komunitas', '/smp/app/komunitas/11111111-1111-4111-8111-111111111111', '/smp/app/progres', '/smp/app/tanding', '/smp/app/belajar/smp-matematika', '/smp/app/belajar/smp-matematika/latihan', '/smp/app/profil', '/smp/app/bantuan', '/smp/app/lapor', '/smp/app/lapor/11111111-1111-4111-8111-111111111111', '/smp/app/safe-space/11111111-1111-4111-8111-111111111111'];
for (const path of paths) {
  test(`${path} menolak tamu`, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveURL('/masuk?jenjang=smp');
  });
}

const email = process.env.DEMO_SISWA_SMP_EMAIL;
async function masuk(page: Page, who: 'SMP' | 'SD' | 'SMA' = 'SMP') {
  await signIn(page, doorFor(`SISWA_${who}`), process.env[`DEMO_SISWA_${who}_EMAIL`] ?? '', process.env[`DEMO_SISWA_${who}_PASSWORD`] ?? '');
  await page.waitForURL((url) => !url.pathname.startsWith('/login') && !url.pathname.startsWith('/masuk'), { timeout: 60_000 });
}

test.describe('aplikasi SMP pada ponsel', () => {
  test.skip(!email, 'Akun demo belum disiapkan.');
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });
  test.setTimeout(120_000);

  test('login langsung ke app, semua menu bawah bekerja tanpa gulir horizontal', async ({ page }) => {
    await masuk(page);
    await page.waitForURL('/smp/app', { timeout: 60_000 });
    await expect(page.getByRole('heading', { name: 'Halo, Sahabat Savora!' })).toBeVisible({ timeout: 30_000 });
    for (const [name, heading] of [['Belajar', 'Belajar'], ['Safe Space', 'Safe Space'], ['Komunitas', 'Study Circle'], ['Profil', 'Profil']] as const) {
      await page.getByRole('navigation', { name: 'Menu utama' }).getByRole('link', { name }).click();
      await expect(page.getByRole('heading', { name: heading, exact: true }).first()).toBeVisible({ timeout: 30_000 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    }
  });

  test('Belajar dan Study Circle: latihan per soal, XP tersimpan, filter kata kasar', async ({ page }) => {
    await masuk(page);
    await page.goto('/smp/app/komunitas?tab=tanya');
    await expect(page.getByRole('heading', { name: 'Ajukan pertanyaan' })).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText(/\b\d+ anggota\b/)).toHaveCount(0);
    // Insults are stopped in the browser; the text stays so it can be fixed.
    await page.getByLabel('Mata pelajaran').selectOption('matematika');
    await page.getByLabel('Pertanyaanmu').fill('dasar g0bl0k');
    await page.getByRole('button', { name: 'Kirim ke moderator' }).click();
    await expect(page.getByRole('main').getByRole('alert')).toContainText('kasar');
    await expect(page.getByLabel('Pertanyaanmu')).toHaveValue('dasar g0bl0k');
    await expect(page).toHaveURL(/tab=tanya$/);

    await page.goto('/smp/app/belajar');
    await page.getByRole('link', { name: /Matematika/ }).first().click();
    await expect(page.getByRole('heading', { name: 'Materi' })).toBeVisible({ timeout: 30_000 });
    await page.getByRole('link', { name: 'Mulai latihan' }).click();
    // Correct answers from lib/learning/smp-content.ts. The A/B/C letter is hidden from the accessible name.
    const steps = [['8', 'Soal berikutnya'], ['x = 6', 'Soal berikutnya'], ['7', 'Soal berikutnya'], ['Agar persamaan tetap seimbang', 'Lihat hasil']] as const;
    for (const [answer, next] of steps) {
      await page.getByRole('button', { name: answer, exact: true }).click();
      await expect(page.getByText('Jawabanmu benar!')).toBeVisible();
      await page.getByRole('button', { name: next }).click();
    }
    await expect(page.getByText(/XP sudah masuk ke akunmu|XP tidak ditambah lagi/)).toBeVisible({ timeout: 30_000 });
    await page.goto('/smp/app/belajar');
    await expect(page.getByRole('link', { name: /Matematika/ }).first()).toContainText('Selesai');
  });

  test('Safe Space: tab tulis, dukungan terkirim, tanpa hitungan suka atau pengikut', async ({ page }) => {
    await masuk(page);
    await page.goto('/smp/app/safe-space?tab=tulis');
    await expect(page.getByRole('heading', { name: 'Tulis ceritamu' })).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText(/Nama samaran bukan jaminan anonimitas mutlak/)).toBeVisible();
    await expect(page.getByText(/\d+\s*(suka|likes|pengikut|followers)/i)).toHaveCount(0);
    // Sending support stays on the list and confirms it (this used to end on a 404).
    await page.goto('/smp/app/safe-space');
    await page.getByRole('button', { name: /Kirim dukungan: Kamu tidak sendiri/ }).first().click();
    await expect(page).toHaveURL(/\/smp\/app\/safe-space\?pesan=dukungan$/);
    await expect(page.getByText(/Dukunganmu terkirim/)).toBeVisible();
    await expect(page.getByRole('button', { name: /Kirim dukungan: Kamu tidak sendiri/, pressed: true }).first()).toBeVisible();
    await page.goto('/smp/app/safe-space?topik=bullying');
    await expect(page.getByRole('link', { name: 'Perundungan', exact: true })).toHaveAttribute('aria-current', 'page');
  });

  test('Bantuan: laporan menuju formulir; akun SD dan SMA tidak masuk app SMP', async ({ page, browser }) => {
    await masuk(page);
    await page.goto('/smp/app/bantuan');
    await page.getByRole('link', { name: /Lapor kejadian/ }).first().click();
    await expect(page.getByLabel('Apa yang terjadi?')).toBeVisible({ timeout: 30_000 });
    await page.goto('/smp/app/bantuan');
    await page.getByRole('link', { name: /Bicara dengan orang tepercaya/ }).click();
    await expect(page).toHaveURL('/smp/app/bantuan/orang-tepercaya');
    for (const who of ['SD', 'SMA'] as const) {
      const context = await browser.newContext();
      const other = await context.newPage();
      await masuk(other, who);
      await other.goto('/smp/app');
      await expect(other).toHaveURL('/akses-ditolak');
      await context.close();
    }
  });
});
