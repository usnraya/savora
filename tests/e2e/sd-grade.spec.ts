import { expect, test, type Page } from '@playwright/test';
import { signIn } from './helpers/sign-in';

// Adaptive SD app: layout follows the grade band (migration 26); lessons and quizzes follow the exact grade (migration 36).
// Uses the fictional kelas 1 and kelas 3 demo accounts from scripts/seed-grade-demo.mjs; skipped when absent.
const k1 = process.env.DEMO_SISWA_SD_K1_EMAIL;
const k3 = process.env.DEMO_SISWA_SD_K3_EMAIL;

async function masuk(page: Page, email: string, password: string) {
  await signIn(page, 'sd', email, password);
  await page.waitForURL((url) => url.pathname.startsWith('/sd/app'), { timeout: 40_000 });
}

async function jawab(page: Page, keys: number[]) {
  for (const [i, key] of keys.entries()) {
    await expect(page.getByText(`Soal ${i + 1} dari ${keys.length}`)).toBeVisible({ timeout: 30_000 });
    await page.getByRole('group').getByRole('button').nth(key).click();
    await page.getByRole('button', { name: i === keys.length - 1 ? 'Lihat hasil' : 'Soal berikutnya' }).click();
  }
  await expect(page.getByRole('heading', { name: 'Sempurna!' })).toBeVisible();
  await expect(page.getByText(/XP sudah masuk ke akunmu|sudah pernah kamu selesaikan/)).toBeVisible({ timeout: 30_000 });
}

const noScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

test.describe('SD menyesuaikan kelas', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });
  test.setTimeout(180_000);

  test('kelas 1: tampilan besar, materi kelas 1 saja, materi kelas lain ditolak', async ({ page }) => {
    test.skip(!k1, 'Akun demo kelas 1 belum disiapkan.');
    await masuk(page, k1 ?? '', process.env.DEMO_SISWA_SD_K1_PASSWORD ?? '');
    await expect(page.getByRole('heading', { name: 'Halo! Ayo belajar sambil bermain.' })).toBeVisible({ timeout: 30_000 });
    const tiles = page.getByRole('list', { name: 'Menu cepat' });
    await expect(tiles.getByRole('link')).toHaveCount(4);
    await expect(tiles.getByRole('link', { name: 'Bantuan' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Bantuan' }).first()).toBeVisible();
    await expect(page.locator('[data-band="awal"]')).toHaveCount(1);
    expect(await noScroll(page)).toBe(true);

    await page.goto('/sd/app/belajar');
    await expect(page.getByText('MATERI KELAS 1')).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole('link', { name: /Penjumlahan dan pengurangan/ }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: /Huruf dan suku kata/ }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: /Panca indraku/ }).first()).toBeVisible();
    await expect(page.getByText(/Pecahan|Perkalian|Puluhan dan satuan/)).toHaveCount(0);
    await page.goto('/sd/app/belajar?tab=pilihan');
    await expect(page.getByRole('link', { name: /Tubuhku milikku/ }).first()).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole('link', { name: /Mengenali perasaanku/ }).first()).toBeVisible();
    await expect(page.getByText(/Menjaga informasi pribadi|Rahasia baik|Berbagi dan bergiliran/)).toHaveCount(0);

    await page.goto('/sd/app/belajar/berhitung/kuis');
    await jawab(page, [0, 1, 2]);
    // One type scale on every SD page: section titles look the same in Belajar and Bermain.
    const look = (el: Element) => { const c = getComputedStyle(el); return `${c.fontFamily}|${c.fontSize}`; };
    await page.goto('/sd/app/belajar');
    const belajar = await page.getByRole('heading', { level: 2, name: 'Mata pelajaran' }).evaluate(look);
    await page.goto('/sd/app/bermain');
    const bermain = await page.getByRole('heading', { level: 2, name: 'Permainan' }).evaluate(look);
    expect(bermain).toBe(belajar);
    expect(belajar).toContain('Poppins');

    for (const path of ['/sd/app/belajar/matematika', '/sd/app/belajar/pertemanan/kuis', '/sd/app/belajar/berbagi']) {
      await page.goto(path);
      await expect(page.getByText('Materi ini untuk kelas lain.', { exact: false })).toBeVisible({ timeout: 30_000 });
    }
    await page.goto('/sd/app/bantuan');
    const safe = page.getByRole('region', { name: 'Belajar aman bersama' });
    await expect(safe.getByRole('link', { name: /Tubuhku milikku/ })).toBeVisible({ timeout: 30_000 });
    await expect(safe.getByRole('link', { name: /Menjaga informasi pribadi/ })).toHaveCount(0);
    await page.goto('/sd/app/bermain?tab=tantangan');
    await expect(page.getByText('Anak berani')).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText(/Teman yang aman|Berani bercerita/)).toHaveCount(0);
    expect(await noScroll(page)).toBe(true);
  });

  test('kelas 3: materi kelas 3 saja, kuis cerita menampilkan bacaannya', async ({ page }) => {
    test.skip(!k3, 'Akun demo kelas 3 belum disiapkan.');
    await masuk(page, k3 ?? '', process.env.DEMO_SISWA_SD_K3_PASSWORD ?? '');
    await expect(page.getByRole('heading', { name: 'Siap belajar hal baru hari ini?' })).toBeVisible({ timeout: 30_000 });
    await expect(page.locator('[data-band="tengah"]')).toHaveCount(1);

    await page.goto('/sd/app/belajar');
    await expect(page.getByText('MATERI KELAS 3')).toBeVisible({ timeout: 30_000 });
    for (const name of ['Perkalian dasar', 'Membaca cerita pendek', 'Wujud benda']) await expect(page.getByRole('link', { name: new RegExp(name) }).first()).toBeVisible();
    await expect(page.getByText(/Pecahan|Huruf dan suku kata|Pembagian dasar/)).toHaveCount(0);
    await page.goto('/sd/app/belajar?tab=pilihan');
    await expect(page.getByRole('link', { name: /Aman main gim online/ }).first()).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole('link', { name: /Orang dewasa tepercaya/ }).first()).toBeVisible();
    await expect(page.getByText(/Menjaga informasi pribadi|Berteman dengan baik/)).toHaveCount(0);

    await page.goto('/sd/app/belajar/cerita/kuis');
    await expect(page.getByRole('region', { name: 'Bacaan untuk kuis' })).toContainText('Dina menemukan dompet');
    await jawab(page, [1, 0, 2, 1]);

    for (const path of ['/sd/app/belajar/tubuhku', '/sd/app/belajar/keamanan-digital']) {
      await page.goto(path);
      await expect(page.getByText('Materi ini untuk kelas lain.', { exact: false })).toBeVisible({ timeout: 30_000 });
    }
    await page.goto('/sd/app/bermain?tab=tantangan');
    await expect(page.getByText('Lingkaran aman')).toBeVisible({ timeout: 30_000 });
    await page.goto('/sd/app/bermain/kuis-kilat');
    await expect(page.getByRole('heading', { name: '5 soal acak dari pelajaranmu' })).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText(/Matematika/).first()).toBeVisible();
    await expect(page.getByText(/IPS|PPKn/)).toHaveCount(0);
    expect(await noScroll(page)).toBe(true);
  });
});
