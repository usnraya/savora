import { expect, test, type Page } from '@playwright/test';
import { doorFor, signIn } from './helpers/sign-in';

const apps = [
  { who: 'SD', home: '/sd/app', pages: ['/sd/app', '/sd/app/belajar', '/sd/app/bermain', '/sd/app/prestasi', '/sd/app/profil'] },
  { who: 'SMP', home: '/smp/app', pages: ['/smp/app', '/smp/app/belajar', '/smp/app/safe-space', '/smp/app/komunitas', '/smp/app/profil'] },
  { who: 'SMA', home: '/sma/app', pages: ['/sma/app', '/sma/app/belajar', '/sma/app/safe-space', '/sma/app/eksplorasi', '/sma/app/profil'] },
] as const;
const widths = [360, 390, 768, 1024, 1440, 1920];

async function masuk(page: Page, who: string) {
  await signIn(page, doorFor(`SISWA_${who}`), process.env[`DEMO_SISWA_${who}_EMAIL`] ?? '', process.env[`DEMO_SISWA_${who}_PASSWORD`] ?? '');
  await page.waitForURL((url) => !url.pathname.startsWith('/login') && !url.pathname.startsWith('/masuk'), { timeout: 60_000 });
}

test.describe('responsif tanpa bingkai ponsel', () => {
  test.skip(!process.env.DEMO_SISWA_SD_EMAIL, 'Akun demo belum disiapkan.');
  test.setTimeout(240_000);

  for (const app of apps) {
    test(`${app.who}: tanpa gulir horizontal di semua lebar, navigasi menyesuaikan layar`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await masuk(page, app.who);
      for (const width of widths) {
        await page.setViewportSize({ width, height: width >= 1024 ? 900 : 844 });
        for (const path of app.pages) {
          await page.goto(path);
          await expect(page.getByRole('navigation', { name: 'Menu utama' })).toBeVisible({ timeout: 30_000 });
          expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${path} @${width}`).toBe(true);
        }
        const box = await page.getByRole('navigation', { name: 'Menu utama' }).boundingBox();
        expect(box).not.toBeNull();
        if (width >= 1024) {
          expect(box!.width, `rail @${width}`).toBeLessThan(260);
          expect(box!.height, `rail @${width}`).toBeGreaterThan(box!.width);
        } else {
          expect(box!.width, `bar @${width}`).toBeGreaterThan(box!.height * 3);
          expect(box!.y + box!.height, `bar bottom @${width}`).toBeLessThanOrEqual(page.viewportSize()!.height + 1);
        }
      }
    });
  }

  test('tidak ada bingkai ponsel di layar lebar', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await masuk(page, 'SD');
    await page.goto('/sd/app');
    const border = await page.locator('main').first().evaluate((el) => {
      let node: Element | null = el;
      while (node) { const style = getComputedStyle(node); if (parseFloat(style.borderTopWidth) >= 8 && style.borderTopColor !== 'rgba(0, 0, 0, 0)') return true; node = node.parentElement; }
      return false;
    });
    expect(border).toBe(false);
  });
});
