import { expect, test } from '@playwright/test';

const pages = [
  ['/persiapan', 'Yang perlu disiapkan'],
  ['/privasi', 'Datamu, dan siapa yang bisa melihatnya'],
  ['/ketentuan', 'Aturan main di SAVORA'],
  ['/orang-tua', 'Yang perlu Bapak/Ibu ketahui'],
] as const;

for (const [path, heading] of pages) {
  test(`${path} terbaca di HP tanpa gulir samping dan menyebut prototipe`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
    await expect(page.getByRole('complementary', { name: 'Tentang prototipe ini.' })).toContainText('bukan layanan darurat');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    // No real hotline numbers or help claims on information pages.
    await expect(page.getByText(/\b(1\d{2}|112|129)\b/)).toHaveCount(0);
    const nav = page.getByRole('navigation', { name: 'Informasi lain' });
    for (const name of ['Persiapan', 'Untuk orang tua', 'Privasi', 'Ketentuan', 'Bantuan']) await expect(nav.getByRole('link', { name })).toBeVisible();
  });
}

test('persiapan: lompat ke jenjang dan tautan aktivasi yang benar', async ({ page }) => {
  await page.goto('/persiapan');
  await page.getByRole('navigation', { name: 'Lompat ke jenjang' }).getByRole('link', { name: 'Guru dan staf' }).click();
  await expect(page).toHaveURL(/#guru$/);
  await expect(page.getByRole('link', { name: /Masuk untuk sekolah/ })).toHaveAttribute('href', '/portal');
  await expect(page.getByRole('link', { name: /Aktifkan akun SD/ })).toHaveAttribute('href', '/aktivasi/sd');
  await expect(page.getByRole('link', { name: /Aktifkan akun SMP atau SMA/ })).toHaveAttribute('href', '/aktivasi');
});

test('halaman App hanya menautkan bantuan, bukan halaman website atau portal', async ({ page }) => {
  for (const path of ['/app', '/masuk?jenjang=sd', '/masuk?jenjang=smp', '/aktivasi', '/pulihkan', '/masuk/kartu', '/pasang']) {
    await page.goto(path);
    // Sign-in pages offer safety help once, inside the help list, instead of a second footer link.
    const help = path === '/app' ? page.getByRole('link', { name: 'Ada yang bingung? Tanya di sini' })
      : path.startsWith('/masuk?') ? page.getByRole('link', { name: 'Merasa tidak aman?' }) : page.getByRole('link', { name: 'Butuh bantuan?' });
    await expect(help).toHaveAttribute('href', '/bantuan?dari=app');
    await expect(page.locator('a[href^="/persiapan"], a[href^="/orang-tua"], a[href^="/portal"], a[href*="untuk=staf"]')).toHaveCount(0);
  }
});
