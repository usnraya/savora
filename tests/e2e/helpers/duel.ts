import { expect, type Page } from '@playwright/test';

// Plays one duel on the given Tanding page: joins/opens a duel, picks the first option for every question
// and submits. Returns false when the daily limit is reached. Demo opponents come from scripts/seed-duel-demo.sql.
export async function playDuel(page: Page, path: string): Promise<boolean> {
  await page.goto(path);
  await expect(page.getByRole('heading', { name: 'Riwayat tanding' })).toBeVisible({ timeout: 30_000 });
  const start = page.getByRole('button', { name: 'Tantang pemain' });
  if (await start.isVisible()) await start.click();
  const form = page.getByRole('form', { name: /^Jawab \d+ soal$/ });
  try { await form.waitFor({ timeout: 30_000 }); } catch { return false; }
  const groups = form.getByRole('group');
  const count = await groups.count();
  expect(count).toBe(5);
  for (let i = 0; i < count; i++) await groups.nth(i).getByRole('radio').first().check();
  await form.getByRole('button', { name: 'Kirim jawaban' }).click();
  await expect(page.getByText(/Kamu menang!|Belum menang kali ini|Seri! Skor kalian sama|Jawabanmu tersimpan/)).toBeVisible({ timeout: 30_000 });
  return true;
}

// The board only lists students who played; play once if this account never has.
export async function ensurePlayed(page: Page, path: string) {
  await page.goto(path);
  await expect(page.getByRole('heading', { name: 'Riwayat tanding' })).toBeVisible({ timeout: 30_000 });
  if (await page.getByText('Belum ada pertandingan.').isVisible()) expect(await playDuel(page, path)).toBe(true);
}
