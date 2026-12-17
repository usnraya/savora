import 'server-only';

import { createHash, randomBytes } from 'node:crypto';

// Codes, card tokens and rate-limit keys are stored only as SHA-256 hex. Plain values never
// leave the server and must not be written to URLs, analytics or logs.
export function sha256Hex(value: string) {
  return createHash('sha256').update(value, 'utf8').digest('hex');
}

// Activation codes: 12 characters from an alphabet without look-alikes (≈ 60 bits).
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function generateCode(length = 12) {
  const bytes = randomBytes(length);
  return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join('');
}

// Users may type codes with spaces, dashes or lowercase letters.
export function normalizeCode(input: string) {
  return input.toUpperCase().replace(/[\s-]/g, '');
}

export function attemptKey(kind: string, value: string) {
  return sha256Hex(`${kind}:${value.trim().toLowerCase()}`);
}
