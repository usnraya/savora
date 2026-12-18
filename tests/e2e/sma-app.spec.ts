import { expect, test, type Page } from '@playwright/test';
import { doorFor, signIn } from './helpers/sign-in';
import { playDuel } from './helpers/duel';

const paths = ['/sma/app', '/sma/app/progres', '/sma/app/tanding', '/sma/app/belajar', '/sma/app/belajar/sma-matematika', '/sma/app/belajar/sma-matematika/latihan', '/sma/app/safe-space', '/sma/app/komunitas', '/sma/app/eksplorasi', '/sma/app/eksplorasi/minat', '/sma/app/eksplorasi/jelajah', '/sma/app/eksplorasi/rencana', '/sma/app/eksplorasi/refleksi', '/sma/app/profil', '/sma/app/bantuan', '/sma/app/lapor', '/sma/app/lapor/11111111-1111-4111-8111-111111111111', '/sma/app/safe-space/11111111-1111-4111-8111-111111111111', '/sma/app/komunitas/11111111-1111-4111-8111-111111111111'];
for (const path of paths) {
  test(`${path} menolak tamu`, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveURL('/masuk?jenjang=sma');
  });
}

test('tautan notifikasi /app/kabar tanpa sesi kembali ke pilihan jenjang', async ({ page }) => {
  await page.goto('/app/kabar');
  await expect(page).toHaveURL('/app');
});

const email = process.env.DEMO_SISWA_SMA_EMAIL;
async function masuk(page: Page, who: 'SMA' | 'SMP' | 'SD' = 'SMA') {
  await signIn(page, doorFor(`SISWA_${who}`), process.env[`DEMO_SISWA_${who}_EMAIL`] ?? '', process.env[`DEMO_SISWA_${who}_PASSWORD`] ?? '');
  await page.waitForURL((url) => !url.pathname.startsWith('/login') && !url.pathname.startsWith('/masuk'), { timeout: 60_000 });
}

test.describe('aplikasi SMA pada ponsel', () => {
  test.skip(!email, 'Akun demo belum disiapkan.');
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });
  test.setTimeout(120_000);

  test('login langsung ke app dan semua menu bawah bekerja tanpa gulir horizontal', async ({ page }) => {
    await masuk(page);
    await page.waitForURL('/sma/app', { timeout: 60_000 });
    await expect(page.getByRole('heading', { name: /Langkah kecil hari ini/ })).toBeVisible({ timeout: 30_000 });
    for (const [name, heading] of [['Belajar', 'Belajar'], ['Safe Space', 'Safe Space'], ['Eksplorasi', 'Eksplorasi'], ['Profil', 'Profil']] as const) {
      await page.getByRole('navigation', { name: 'Menu utama' }).getByRole('link', { name }).click();
      await expect(page.getByRole('heading', { name: heading, exact: true }).first()).toBeVisible({ timeout: 30_000 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    }
    // Profile shows the student's pseudonym (not a placeholder) and lets them change it, without rank wording.
    await expect(page.locator('#nama')).not.toHaveText('Sahabat Savora');
    await page.getByText('Ganti nama samaran').click();
    await expect(page.getByText('Nama samaranmu', { exact: true })).toBeVisible();
    await expect(page.getByText(/papan peringkat/)).toHaveCount(0);
    // Notifications are switched per device from Profil.
    await expect(page.getByRole('switch', { name: 'Notifikasi kabar' })).toBeVisible();
  });

  test('Eksplorasi: jelajah jurusan tanpa nama kampus, rencana dan minat tampil, tanpa peringkat', async ({ page }) => {
    await masuk(page);
    await page.goto('/sma/app/eksplorasi/jelajah');
    await expect(page.getByText('Sains dan Teknologi')).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText(/peringkat|ranking|leaderboard/i)).toHaveCount(0);
    await page.goto('/sma/app/eksplorasi/minat');
    await expect(page.getByText(/bukan tes psikologi/i).first()).toBeVisible({ timeout: 30_000 });
    await expect(page.getByLabel('Tujuanmu')).toHaveCount(0);
    await page.goto('/sma/app/eksplorasi/rencana');
    await expect(page.getByRole('heading', { name: 'Persiapan kampus dan beasiswa' })).toBeVisible({ timeout: 30_000 });
  });

  test('Belajar: materi per mapel, cek pemahaman per soal, tercatat selesai dengan XP', async ({ page }) => {
    await masuk(page);
    await page.goto('/sma/app/belajar');
    await expect(page.getByRole('heading', { name: 'Mata pelajaran' })).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText(/Dalam rencana|Belum tersedia/)).toHaveCount(0);
    await page.getByRole('link', { name: /Fisika/ }).first().click();
    await expect(page.getByRole('heading', { name: 'Gerak lurus', exact: true })).toBeVisible({ timeout: 30_000 });
    await page.getByRole('link', { name: 'Mulai latihan' }).click();
    for (const answer of ['5 m/s', 'Kecepatannya tetap', '10 m/s', 'm/s²']) {
      await page.getByRole('button', { name: answer, exact: true }).click();
      await page.getByRole('button', { name: /Soal berikutnya|Lihat hasil/ }).click();
    }
    await expect(page.getByText(/Materi ini tercatat selesai|sudah selesai sebelumnya/)).toBeVisible({ timeout: 30_000 });
    await page.goto('/sma/app/belajar');
    await expect(page.getByRole('link', { name: /Fisika/ }).first()).toContainText('Selesai', { timeout: 30_000 });
  });

  test('Level dan rank kelas SMA dari XP materi', async ({ page }) => {
    await masuk(page);
    await page.waitForURL('/sma/app', { timeout: 60_000 });
    await page.getByRole('link', { name: /Detail/ }).click();
    await expect(page).toHaveURL('/sma/app/progres', { timeout: 30_000 });
    await expect(page.getByRole('heading', { name: /^Level \d · / })).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole('heading', { name: 'Rank', exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Tangga level' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });

  test('Tanding SMA: 5 soal empat pilihan, lalu masuk papan peringkat', async ({ page }) => {
    await masuk(page);
    await page.goto('/sma/app/progres');
    await page.getByRole('link', { name: 'Tanding sekarang' }).click();
    await expect(page).toHaveURL('/sma/app/tanding', { timeout: 30_000 });
    if (await playDuel(page, '/sma/app/tanding')) {
      await page.goto('/sma/app/progres?wilayah=nasional');
      await expect(page.getByText(/ poin · (Perunggu|Perak|Emas|Platinum|Berlian)/).first()).toBeVisible({ timeout: 30_000 });
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });

  test('Eksplorasi minat: satu pernyataan per layar, hasil tersimpan', async ({ page }) => {
    await masuk(page);
    await page.goto('/sma/app/eksplorasi/minat');
    await page.getByRole('button', { name: /^Mulai/ }).click();
    for (let i = 0; i < 18; i++) {
      await expect(page.getByText(`${i + 1} dari 18`)).toBeVisible();
      await page.getByRole('button', { name: i % 6 === 1 ? 'Sangat' : 'Cukup', exact: true }).click();
    }
    await page.getByRole('button', { name: 'Lihat hasilku' }).click();
    await expect(page).toHaveURL(/pesan=tersimpan/, { timeout: 30_000 });
    await expect(page.getByRole('heading', { name: 'Kecenderunganmu saat ini' })).toBeVisible();
    await expect(page.getByText('Meneliti dan menganalisis').first()).toBeVisible();
  });

  test('akun SD dan SMP tidak masuk app SMA', async ({ browser }) => {
    for (const who of ['SD', 'SMP'] as const) {
      const context = await browser.newContext();
      const page = await context.newPage();
      await masuk(page, who);
      await page.goto('/sma/app');
      await expect(page).toHaveURL('/akses-ditolak');
      await context.close();
    }
  });
});
