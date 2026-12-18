// Prints the current 6-digit two-step code for the fictional demo Guru BK account.
// The TOTP secret is read from .env.demo.local (never committed) and is never printed.
// Usage: npm run demo:kode
import { createHmac } from 'node:crypto';
import { readFileSync } from 'node:fs';

let secret = process.env.DEMO_GURU_BK_TOTP_SECRET;
if (!secret) {
  try {
    for (const line of readFileSync('.env.demo.local', 'utf8').split(/\r?\n/)) {
      const match = /^DEMO_GURU_BK_TOTP_SECRET=(.*)$/.exec(line.trim());
      if (match) secret = match[1].trim().replace(/^["']|["']$/g, '');
    }
  } catch {
    // Handled below.
  }
}
if (!secret) {
  console.error('DEMO_GURU_BK_TOTP_SECRET belum ada di .env.demo.local.');
  process.exit(1);
}

function base32(value) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = '';
  for (const c of value.replace(/=+$/, '').replace(/\s/g, '').toUpperCase()) bits += alphabet.indexOf(c).toString(2).padStart(5, '0');
  const bytes = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) bytes.push(parseInt(bits.slice(i, i + 8), 2));
  return Buffer.from(bytes);
}

const now = Date.now();
const counter = Buffer.alloc(8);
counter.writeBigUInt64BE(BigInt(Math.floor(now / 30_000)));
const hash = createHmac('sha1', base32(secret)).update(counter).digest();
const offset = hash[hash.length - 1] & 15;
const code = String((hash.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).padStart(6, '0');
const left = 30 - Math.floor((now / 1000) % 30);
console.log(`Kode Guru BK: ${code}  (berlaku ${left} detik lagi)`);
