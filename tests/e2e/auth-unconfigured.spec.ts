import { expect, test } from '@playwright/test';

test('akun tanpa konfigurasi menampilkan status jelas', async ({ page }) => {
  test.skip(Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY), 'Tes khusus lingkungan tanpa konfigurasi Supabase.');
  await page.goto('/akun');
  await expect(page.getByRole('heading', { name: 'Akun belum tersedia' })).toBeVisible();
  await expect(page.getByText('Layanan masuk belum dikonfigurasi. Silakan coba lagi nanti.')).toBeVisible();
  await page.getByRole('link', { name: 'Kembali' }).click();
  await expect(page).toHaveURL('/app');
});
