import { expect, test, type Page } from '@playwright/test';
import { doorFor, signIn } from './helpers/sign-in';

// Government officer actions on a referral, then the referring school sees them. Writes fictional
// entries to a demo case; opt in with RUN_WRITE_TESTS=1.
test.skip(!process.env.RUN_WRITE_TESTS, 'Uji aksi simpan hanya dijalankan dengan RUN_WRITE_TESTS=1.');
test.skip(!process.env.DEMO_PEMERINTAH_PETUGAS_EMAIL || !process.env.DEMO_GURU_BK_EMAIL, 'Akun demo belum disiapkan.');
test.setTimeout(300_000);
test.use({ actionTimeout: 30_000 });

const ref = 'SAV-DEMO-000011';
const stamp = Date.now().toString().slice(-6);

async function masuk(page: Page, who: 'PEMERINTAH_PETUGAS' | 'GURU_BK') {
  await signIn(page, doorFor(who), process.env[`DEMO_${who}_EMAIL`] ?? '', process.env[`DEMO_${who}_PASSWORD`] ?? '');
  await page.waitForURL((url) => !url.pathname.startsWith('/login') && !url.pathname.startsWith('/masuk'), { timeout: 60_000 });
}

test('pemerintah memperbarui rujukan dan sekolah melihat hasilnya', async ({ browser }) => {
  const gov = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  await masuk(gov, 'PEMERINTAH_PETUGAS');
  const open = async () => {
    await gov.goto('/pemerintah/kasus');
    await gov.getByRole('row').filter({ hasText: ref }).getByRole('link', { name: 'Buka rujukan' }).click();
    await expect(gov.getByRole('heading', { level: 1, name: ref })).toBeVisible({ timeout: 30_000 });
  };
  const saved = async () => {
    // Next.js' route announcer also has role=alert; only the page's own flash counts.
    await expect(gov.locator('main [role="alert"]')).toHaveCount(0);
    await expect(gov).toHaveURL(/\/pemerintah\/kasus\/[0-9a-f-]{36}\?pesan=tersimpan/, { timeout: 30_000 });
    await expect(gov.getByRole('status').filter({ hasText: 'Perubahan tersimpan' })).toBeVisible();
  };
  const status = async (value: string) => {
    await open();
    await gov.getByLabel('Status baru').selectOption(value);
    await gov.getByLabel(/Alasan internal/).fill(`Uji otomatis ${stamp} (fiktif).`);
    await gov.getByRole('button', { name: 'Simpan status' }).click();
    await saved();
  };

  await open();
  await gov.getByLabel('Catatan', { exact: true }).fill(`Catatan pemerintah uji ${stamp} (fiktif).`);
  await gov.getByRole('button', { name: 'Simpan catatan' }).click();
  await saved();
  await open();
  await gov.getByLabel('Tingkat risiko').selectOption('medium');
  await gov.getByLabel(/Dasar penilaian/).fill(`Uji otomatis ${stamp}: tetap sedang.`);
  await gov.getByRole('button', { name: 'Simpan penilaian' }).click();
  await saved();
  await status('follow_up');
  await expect(gov.getByText('Tindak lanjut').first()).toBeVisible();
  await status('in_progress');
  await open();
  await gov.getByLabel('Pesan untuk pelapor').fill('Mohon kabari kami jika kamu masih memerlukan bantuan (uji fiktif).');
  await gov.getByRole('button', { name: 'Kirim permintaan' }).click();
  await saved();
  await gov.goto('/pemerintah/kasus?tab=perlu-info');
  await expect(gov.getByRole('row').filter({ hasText: ref })).toBeVisible();
  await status('in_progress');

  // The referring school sees the same status, the referral badge and (with migration 37) the history.
  const school = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  await masuk(school, 'GURU_BK');
  await school.goto('/sekolah/kasus?tab=rujukan');
  const row = school.getByRole('row').filter({ hasText: ref });
  await expect(row).toContainText('Sedang ditangani');
  await expect(row).toContainText('Ditangani Pusat Perlindungan');
  await row.getByRole('link', { name: 'Buka kasus' }).click();
  const history = school.getByRole('region', { name: 'Riwayat koordinasi' });
  await expect(history).toBeVisible({ timeout: 30_000 });
  await expect(history).toContainText(`Catatan pemerintah uji ${stamp}`);
  await expect(history).toContainText('Pusat Perlindungan');
  await expect(history).toContainText('Pesan ke pelapor: Mohon kabari kami');
});
