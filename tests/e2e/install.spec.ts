import { expect, test } from '@playwright/test';

for (const id of ['sd', 'smp', 'sma']) {
  test(`${id}: alamat pasang lama menuju /pasang, pintasan lama tetap membuka masuk tanpa sesi`, async ({ page, request }) => {
    await page.goto(`/instal/${id}`);
    await expect(page).toHaveURL(/\/pasang$/);
    await expect(page.locator('link[rel="manifest"]')).toHaveAttribute('href', '/manifest/savora');
    const response = await request.get(`/manifest/${id}`);
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toContain('application/manifest+json');
    const manifest = await response.json();
    expect(manifest.id).toBe(`/buka/${id}`);
    expect(manifest.start_url).toBe(`/buka/${id}`);
    expect(manifest.display).toBe('standalone');
    await page.goto(`/buka/${id}`);
    await expect(page).toHaveURL(new RegExp(`/masuk\\?next=%2Fbuka%2F${id}$`));
    await expect(page.locator('input[name="next"]')).toHaveValue(`/buka/${id}`);
  });
}

test('landing memiliki tautan pasang satu aplikasi tanpa klaim toko resmi', async ({ page }) => {
  await page.goto('/tentang');
  await expect(page.getByRole('heading', { name: 'Mulai dari jenjangmu.' })).toBeVisible();
  for (const level of ['SD', 'SMP', 'SMA']) await expect(page.getByRole('link', { name: `Pasang SAVORA untuk ${level}` })).toHaveAttribute('href', '/pasang');
  await expect(page.getByText(/bukan unduhan dari App Store atau Google Play/)).toBeVisible();
});

test('manifest dan halaman untuk jenjang tidak dikenal tidak ada', async ({ page, request }) => {
  expect((await request.get('/manifest/sekolah')).status()).toBe(404);
  expect((await page.goto('/instal/sekolah'))?.status()).toBe(404);
  expect((await request.get('/buka/sekolah')).status()).toBe(404);
});
