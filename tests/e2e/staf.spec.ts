import { expect, test } from '@playwright/test';

for (const [path, door] of [['/keamanan', /\/portal$/], ['/masuk/kelas', /\/masuk/], ['/gabung-staf', /\/portal$/], ['/daftar-sekolah', /\/portal$/], ['/verifikasi-sekolah', /\/portal$/]] as const) {
  test(`${path} tanpa sesi tidak membuka data dan kembali ke pintu masuknya`, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveURL(door, { timeout: 20_000 });
  });
}

test('pesan sesi komputer kelas habis tampil di halaman masuk', async ({ page }) => {
  await page.goto('/masuk?jenjang=sd&galat=sesi-kelas');
  await expect(page.getByText('Waktu pakai komputer kelas sudah habis')).toBeVisible({ timeout: 20_000 });
});

test('cookie kedaluwarsa komputer kelas membuat proxy mengeluarkan sesi', async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: 'savora_kelas_habis', value: String(Date.now() - 1000), url: baseURL ?? 'http://localhost:3000' }]);
  await page.goto('/tentang');
  await expect(page).toHaveURL(/\/masuk\?jenjang=sd&galat=sesi-kelas/, { timeout: 20_000 });
  expect((await context.cookies()).some((c) => c.name === 'savora_kelas_habis')).toBe(false);
});
