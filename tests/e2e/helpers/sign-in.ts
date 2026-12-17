import type { Page } from '@playwright/test';

export type Door = 'sd' | 'smp' | 'sma' | 'portal';

// Which door a demo account uses: students sign in on their level's page in the App, staff in the Portal.
export function doorFor(who: string): Door {
  if (/SISWA_SD/.test(who)) return 'sd';
  if (/SISWA_SMP/.test(who)) return 'smp';
  if (/SISWA_SMA/.test(who)) return 'sma';
  return 'portal';
}

// Fills the sign-in form of the given door, submits it and waits until the server has answered.
export async function signIn(page: Page, door: Door, identifier: string, secret: string) {
  if (door === 'portal') {
    await page.goto('/portal');
    await page.getByLabel('Email').fill(identifier);
    await page.getByLabel('Kata sandi', { exact: true }).fill(secret);
  } else {
    await page.goto(`/masuk?jenjang=${door}`);
    await page.getByLabel('Nama pengguna').fill(identifier);
    await page.getByLabel(door === 'sd' ? 'PIN' : 'Kata sandi', { exact: true }).fill(secret);
  }
  // Wait until the form has been handled: either we left the sign-in page, or it came back with an error.
  const formPath = door === 'portal' ? '/portal' : '/masuk';
  await Promise.all([
    page.waitForURL((url) => url.pathname !== formPath || url.searchParams.has('galat'), { timeout: 60_000 }),
    page.getByRole('button', { name: 'Masuk', exact: true }).click(),
  ]);
}
