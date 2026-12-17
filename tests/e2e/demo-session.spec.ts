import { expect, test, type Page } from '@playwright/test';
import { doorFor, signIn } from './helpers/sign-in';

// Memakai akun fiktif di proyek demo (.env.demo.local) dan demo_mode = true. Dilewati bila tidak ada.
const email = (name: string) => process.env[`DEMO_${name}_EMAIL`];
test.skip(!email('SISWA_SMP'), 'Akun demo belum disiapkan (.env.demo.local).');

async function masuk(page: Page, name: string) {
  await signIn(page, doorFor(name), email(name) ?? '', process.env[`DEMO_${name}_PASSWORD`] ?? '');
  // A failed sign-in returns to /masuk; fail here instead of on a later page.
  await page.waitForURL((url) => !url.pathname.startsWith('/login') && !url.pathname.startsWith('/masuk'), { timeout: 30_000 });
}

test('pelajar SMP: dashboard, Pusat Laporan, dan Ruang Aman', async ({ page }) => {
  await masuk(page, 'SISWA_SMP');
  await page.goto('/smp/dashboard');
  await expect(page.getByRole('heading', { level: 1, name: 'Halo, Sahabat Savora!' })).toBeVisible();
  await expect(page.getByRole('link', { name: /^Safe Space/ }).first()).toBeVisible();
  await page.goto('/lapor');
  await expect(page.getByRole('heading', { name: 'Laporkan sesuatu yang membuatmu tidak aman' })).toBeVisible();
  await expect(page.getByText(/SAV-DEMO-\d{6}/).first()).toBeVisible();
  await page.getByRole('link', { name: 'Lihat perkembangan' }).first().click();
  await page.waitForURL(/\/lapor\/[0-9a-f-]{36}$/, { timeout: 30_000 });
  await expect(page.getByRole('heading', { name: 'Linimasa' })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText('RAHASIA')).toHaveCount(0);
  await page.goto('/ruang-aman');
  await expect(page.getByRole('heading', { name: 'Tempat bercerita yang dijaga' })).toBeVisible();
});

test('pelajar SMP mengirim laporan baru dan melihat referensinya', async ({ page }) => {
  await masuk(page, 'SISWA_SMP');
  await page.goto('/lapor');
  await page.getByLabel('Apa yang terjadi?').selectOption('merasa_tidak_aman');
  await page.getByLabel('Ceritakan dengan kata-katamu sendiri').fill('Laporan fiktif dari uji otomatis.');
  await page.getByRole('button', { name: 'Kirim laporan' }).click();
  await page.waitForURL(/\/lapor\/[0-9a-f-]{36}\?pesan=terkirim$/, { timeout: 30_000 });
  await expect(page.getByRole('status').filter({ hasText: 'belum ada petugas nyata' })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText('Terkirim', { exact: true }).first()).toBeVisible();
});

test('pelajar SD tidak masuk Ruang Aman', async ({ page }) => {
  await masuk(page, 'SISWA_SD');
  await page.goto('/ruang-aman');
  await expect(page).toHaveURL('/akses-ditolak');
});

test('guru BK melihat kasus yang ditugaskan, bukan halaman pemerintah', async ({ page }) => {
  await masuk(page, 'GURU_BK');
  await page.goto('/sekolah/kasus');
  await expect(page.getByRole('heading', { level: 1, name: 'Laporan yang ditugaskan' })).toBeVisible();
  await expect(page.getByText(/SAV-DEMO-\d{6}/).first()).toBeVisible();
  await page.goto('/pemerintah/kasus');
  await expect(page).toHaveURL('/akses-ditolak');
  await page.goto('/moderasi');
  await expect(page).toHaveURL('/akses-ditolak');
});

test('supervisor pemerintah melihat triase dan statistik', async ({ page }) => {
  await masuk(page, 'PEMERINTAH_SUPERVISOR');
  await page.goto('/pemerintah/kasus');
  await expect(page.getByRole('heading', { level: 1, name: 'Inbox dan rujukan' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Rujukan yang ditugaskan kepadamu' })).toBeVisible();
  await page.goto('/sekolah/kasus');
  await expect(page).toHaveURL('/akses-ditolak');
});

test('moderator membuka antrean tanpa identitas penulis', async ({ page }) => {
  await masuk(page, 'MODERATOR');
  await page.goto('/moderasi');
  await expect(page.getByRole('heading', { name: 'Antrean moderasi' })).toBeVisible();
  await page.goto('/lapor');
  await expect(page).toHaveURL('/akses-ditolak');
});

test.describe.serial('SD: XP, level, dan tantangan dengan akun demo', () => {
  test('menyimpan hasil sempurna memberi XP sekali dan progres tampil', async ({ page }) => {
    await masuk(page, 'SISWA_SD');
    await page.goto('/sd/belajar/pertemanan');
    await page.getByRole('radio').first().waitFor();
    // Jawaban benar: indeks 0, 1, 2 (opsi ke-1, ke-2, ke-3 tiap soal).
    for (let i = 0; i < 3; i++) await page.locator('input[name="question-' + i + '"]').nth(i).check();
    await page.getByRole('button', { name: 'Periksa jawaban' }).click();
    await page.getByRole('button', { name: 'Simpan hasil dan XP' }).click();
    await expect(page.getByText(/Kamu mendapat 10 XP|XP tidak ditambah lagi/)).toBeVisible({ timeout: 30_000 });
    await page.goto('/sd/progres');
    await expect(page.getByRole('heading', { name: /Level \d/ })).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText(/Selesai · 10 XP sudah didapat/).first()).toBeVisible();
  });
  test('pelajar SMP tidak punya akses ke progres SD', async ({ page }) => {
    await masuk(page, 'SISWA_SMP');
    await page.goto('/sd/progres');
    await expect(page).toHaveURL('/akses-ditolak');
  });
});
