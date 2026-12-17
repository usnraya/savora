import { expect, test, type Browser, type Page } from '@playwright/test';
import { doorFor, signIn } from './helpers/sign-in';

// Full Study Circle round trip with real demo accounts and fictional text:
// SMP asks → moderator publishes → SMA answers → moderator approves → SMP gets news and picks the
// best answer → SMA gets news. Checks the inbox, menu badges, search and best-answer rules end to end.
const ready = ['SISWA_SMP', 'SISWA_SMA', 'MODERATOR'].every((who) => process.env[`DEMO_${who}_EMAIL`]);

async function open(browser: Browser, who: string): Promise<Page> {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const page = await context.newPage();
  await signIn(page, doorFor(who), process.env[`DEMO_${who}_EMAIL`] ?? '', process.env[`DEMO_${who}_PASSWORD`] ?? '');
  await page.waitForURL((url) => !url.pathname.startsWith('/masuk') && !url.pathname.startsWith('/portal'), { timeout: 60_000 });
  return page;
}

async function moderate(page: Page, text: string, button: 'Terbitkan' | 'Setujui') {
  await page.goto('/moderasi/belajar');
  const item = page.getByRole('listitem').filter({ hasText: text });
  await item.getByRole('button', { name: button }).click();
  await expect(page.getByRole('listitem').filter({ hasText: text })).toHaveCount(0, { timeout: 30_000 });
}

test.describe('Kabar dan jawaban terbaik', () => {
  test.skip(!ready, 'Akun demo belum disiapkan.');
  test.setTimeout(300_000);

  test('pertanyaan dijawab, kabar muncul, penanya memilih jawaban terbaik, penjawab mendapat kabar', async ({ browser }) => {
    const stamp = `uji${Date.now().toString(36)}`;
    const question = `Pertanyaan contoh ${stamp}: kenapa 2x = 8 hasilnya x = 4?`;
    const answer = `Jawaban contoh ${stamp}: bagi kedua ruas dengan 2, jadi x = 4.`;

    const smp = await open(browser, 'SISWA_SMP');
    await smp.goto('/smp/app/komunitas?tab=tanya');
    await smp.getByLabel('Mata pelajaran').selectOption('matematika');
    await smp.getByLabel('Pertanyaanmu').fill(question);
    await smp.getByRole('button', { name: 'Kirim ke moderator' }).click();
    await expect(smp).toHaveURL(/pesan=pertanyaan-terkirim/, { timeout: 30_000 });

    const mod = await open(browser, 'MODERATOR');
    await moderate(mod, question, 'Terbitkan');

    const sma = await open(browser, 'SISWA_SMA');
    await sma.goto(`/sma/app/komunitas?q=${stamp}`);
    const found = sma.getByRole('listitem').filter({ hasText: stamp });
    await expect(found).toHaveCount(1, { timeout: 30_000 });
    await expect(found).toContainText('Belum dijawab');
    await found.getByRole('link', { name: 'Bantu jawab' }).click();
    await sma.getByLabel('Jawabanmu').fill(answer);
    await sma.getByRole('button', { name: 'Kirim ke moderator' }).click();
    await expect(sma).toHaveURL(/pesan=jawaban-terkirim/, { timeout: 30_000 });

    await moderate(mod, answer, 'Setujui');

    // The asker sees a badge on the bell and the Komunitas menu, then the news in Kabar.
    await smp.goto('/smp/app');
    await expect(smp.getByRole('link', { name: /^Kabar, \d+ baru$/ })).toBeVisible({ timeout: 30_000 });
    await expect(smp.getByRole('navigation', { name: 'Menu utama' }).getByRole('link', { name: 'Komunitas, ada kabar baru' })).toBeVisible();
    await smp.goto('/smp/app/kabar');
    const news = smp.getByRole('link', { name: /Pertanyaanmu dijawab/ }).first();
    await expect(news).toBeVisible({ timeout: 30_000 });
    await news.click();
    await expect(smp.getByText(question)).toBeVisible({ timeout: 30_000 });
    await expect(smp.getByRole('heading', { name: 'Bantu jawab' })).toHaveCount(0);
    const mine = smp.getByRole('listitem').filter({ hasText: answer });
    await mine.getByRole('button', { name: 'Paling membantu' }).click();
    await expect(smp).toHaveURL(/pesan=terbaik/, { timeout: 30_000 });
    await expect(smp.getByRole('listitem').filter({ hasText: answer }).getByText('Paling membantu', { exact: true }).first()).toBeVisible();
    // After reading, the bell no longer shows a number.
    await smp.goto('/smp/app');
    await expect(smp.getByRole('link', { name: 'Kabar', exact: true })).toBeVisible({ timeout: 30_000 });

    // The answerer gets news that their answer was chosen; the list shows the best-answer label.
    await sma.goto('/sma/app/kabar');
    await expect(sma.getByRole('link', { name: /Jawabanmu dipilih paling membantu/ }).first()).toBeVisible({ timeout: 30_000 });
    await sma.goto(`/sma/app/komunitas?q=${stamp}`);
    await expect(sma.getByRole('listitem').filter({ hasText: stamp })).toContainText('Ada jawaban terbaik');
    // The answerer cannot mark anything on someone else's question.
    await sma.getByRole('listitem').filter({ hasText: stamp }).getByRole('link', { name: 'Lihat jawaban' }).click();
    await expect(sma.getByRole('button', { name: /Paling membantu|Batalkan pilihan/ })).toHaveCount(0);

    // Search text is literal: wildcards do not match everything and nothing breaks.
    await sma.goto('/sma/app/komunitas?q=%25%25%25');
    await expect(sma.getByRole('heading', { name: 'Study Circle' })).toBeVisible();
    await expect(sma.getByText(/Belum ada pertanyaan yang cocok/)).toBeVisible();
  });
});
