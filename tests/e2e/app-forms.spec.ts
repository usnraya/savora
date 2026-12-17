import { expect, test, type Browser, type Page } from '@playwright/test';
import { doorFor, signIn } from './helpers/sign-in';

// Forms that change data, done the way a student would. All text is fictional.
const ready = ['SISWA_SMP', 'SISWA_SMA'].every((who) => process.env[`DEMO_${who}_EMAIL`]);

async function open(browser: Browser, who: string): Promise<Page> {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const page = await context.newPage();
  await signIn(page, doorFor(who), process.env[`DEMO_${who}_EMAIL`] ?? '', process.env[`DEMO_${who}_PASSWORD`] ?? '');
  await page.waitForURL((url) => !url.pathname.startsWith('/masuk'), { timeout: 60_000 });
  return page;
}
const noSideScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

test.describe('form di app', () => {
  test.skip(!ready, 'Akun demo belum disiapkan.');
  test.setTimeout(300_000);

  test('SMA: tujuan dengan target bulan, tandai selesai, hapus; jurnal dengan suasana hati, hapus', async ({ browser }) => {
    const page = await open(browser, 'SISWA_SMA');
    const stamp = `uji${Date.now().toString(36)}`;
    await page.goto('/sma/app/eksplorasi/rencana');
    await page.getByRole('textbox', { name: 'Tujuanmu' }).fill(`Membaca 1 buku ${stamp}`);
    await page.getByRole('combobox', { name: 'Kategori' }).selectOption('kemampuan');
    const months = page.getByLabel('Target bulan (opsional)');
    await months.selectOption({ index: 3 });
    const chosen = await months.locator('option:checked').textContent();
    await page.getByRole('button', { name: 'Simpan tujuan' }).click();
    await expect(page).toHaveURL(/pesan=tersimpan/, { timeout: 30_000 });
    const goal = page.getByRole('listitem').filter({ hasText: stamp });
    await expect(goal).toContainText(chosen ?? '');
    await goal.getByRole('button', { name: 'Tandai selesai' }).click();
    await expect(page.getByRole('listitem').filter({ hasText: stamp }).getByRole('button', { name: 'Aktifkan lagi' })).toBeVisible({ timeout: 30_000 });
    await page.getByRole('listitem').filter({ hasText: stamp }).getByRole('button', { name: /Hapus tujuan/ }).click();
    await expect(page.getByRole('listitem').filter({ hasText: stamp })).toHaveCount(0, { timeout: 30_000 });
    expect(await noSideScroll(page)).toBe(true);

    await page.goto('/sma/app/eksplorasi/refleksi');
    await page.getByText('Baik', { exact: true }).click();
    await page.getByLabel('Apa yang kamu pelajari atau rasakan?').fill(`Hari ini belajar fungsi linear ${stamp}`);
    await page.getByRole('button', { name: 'Simpan catatan' }).click();
    await expect(page).toHaveURL(/pesan=tersimpan/, { timeout: 30_000 });
    const note = page.getByRole('listitem').filter({ hasText: stamp });
    await expect(note).toContainText('Baik');
    await note.getByRole('button', { name: 'Hapus catatan ini' }).click();
    await expect(page.getByRole('listitem').filter({ hasText: stamp })).toHaveCount(0, { timeout: 30_000 });
    // The safety note reads as one paragraph with its link inside.
    await expect(page.getByRole('note').getByRole('link', { name: 'Butuh bantuan' })).toBeVisible();
    expect(await noSideScroll(page)).toBe(true);
  });

  test('SMP: cerita terkirim ke moderator tampil di Ceritaku; laporan terkirim tampil di daftar', async ({ browser }) => {
    const page = await open(browser, 'SISWA_SMP');
    const stamp = `uji${Date.now().toString(36)}`;
    await page.goto('/smp/app/safe-space?tab=tulis');
    await page.getByLabel('Tentang apa?').selectOption('pertemanan');
    await page.getByRole('textbox', { name: 'Ceritamu' }).fill(`Cerita contoh ${stamp}: aku sedang belajar berteman lagi setelah pindah kelas.`);
    await page.getByRole('button', { name: 'Kirim ke moderator' }).click();
    await expect(page).toHaveURL(/pesan=cerita-terkirim/, { timeout: 30_000 });
    await expect(page.getByRole('link', { name: 'Ceritaku' })).toHaveAttribute('aria-current', 'page');
    await expect(page.getByText(/Menunggu/).first()).toBeVisible();

    await page.goto('/smp/app/lapor');
    await page.getByLabel('Apa yang terjadi?').selectOption('merasa_tidak_aman');
    await page.getByLabel('Ceritakan dengan kata-katamu sendiri').fill(`Laporan contoh ${stamp}: ada pesan yang membuatku tidak nyaman.`);
    await page.getByText('Belum mendesak').click();
    await page.getByRole('button', { name: 'Kirim laporan' }).click();
    await expect(page).toHaveURL(/pesan=terkirim/, { timeout: 30_000 });
    await expect(page.getByRole('heading', { level: 1, name: 'Merasa tidak aman' })).toBeVisible();
    await expect(page.getByText(/SAV-DEMO-\d{6}/).first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'Bicara dengan orang tepercaya' })).toBeVisible();
    expect(await noSideScroll(page)).toBe(true);
  });
});
