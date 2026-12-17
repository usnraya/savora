import { expect, test } from '@playwright/test';

// Tanpa sesi, tidak ada halaman perlindungan yang boleh menampilkan data atau formulir.
for (const path of ['/lapor', '/lapor/11111111-1111-4111-8111-111111111111', '/ruang-aman', '/moderasi', '/penerimaan', '/independen']) {
  test(`${path} mengarahkan tamu keluar`, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveURL(/\/(app|portal|akses-ditolak)$/);
    await expect(page.locator('form[action*="lapor"], textarea')).toHaveCount(0);
  });
}

for (const role of ['sekolah', 'pemerintah']) {
  test(`/${role}/kasus menolak akses tanpa sesi`, async ({ page }) => {
    await page.goto(`/${role}/kasus`);
    // Signed out: sent to the staff sign-in, never shown case data.
    await expect(page).toHaveURL('/portal');
    await expect(page.getByRole('heading', { level: 1, name: 'Masuk ke Portal' })).toBeVisible();
  });
}

test('rute kasus untuk peran pelajar tidak memberi data tanpa sesi', async ({ page }) => {
  await page.goto('/sd/kasus');
  await expect(page).toHaveURL(/\/(portal|akses-ditolak)$/);
  await expect(page.getByRole('table')).toHaveCount(0);
});
