import { createHmac } from 'node:crypto';
import { expect, type Page } from '@playwright/test';

// RFC 6238 code from the fictional demo staff account's TOTP secret (kept only in .env.demo.local).
function base32(secret: string) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = '';
  for (const c of secret.replace(/=+$/, '').toUpperCase()) bits += alphabet.indexOf(c).toString(2).padStart(5, '0');
  const bytes: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) bytes.push(parseInt(bits.slice(i, i + 8), 2));
  return Buffer.from(bytes);
}

export function totpCode(secret: string, at = Date.now()) {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(at / 30_000)));
  const hash = createHmac('sha1', base32(secret)).update(counter).digest();
  const offset = hash[hash.length - 1] & 15;
  return String((hash.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).padStart(6, '0');
}

// Raise the session to two-step level through the app's own /keamanan page.
export async function verifyStaffMfa(page: Page, back = '/sekolah/akun-siswa') {
  const secret = process.env.DEMO_GURU_BK_TOTP_SECRET;
  if (!secret) throw new Error('DEMO_GURU_BK_TOTP_SECRET belum disiapkan.');
  await page.goto(`/keamanan?kembali=${encodeURIComponent(back)}`);
  await page.getByLabel('Kode 6 angka').fill(totpCode(secret));
  await page.getByRole('button', { name: 'Verifikasi' }).click();
  await expect(page).toHaveURL((url) => url.pathname === back, { timeout: 30_000 });
}
