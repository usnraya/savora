import 'server-only';

import { createHash, createPublicKey, randomBytes, verify, type JsonWebKeyInput } from 'node:crypto';

// Google OpenID Connect, authorization code flow with PKCE, verified entirely on the server.
// No Google password is seen, no Google token is stored, and Supabase's Google provider is not
// used, so nothing is created or linked automatically by email.
export const googleIssuer = 'https://accounts.google.com';
const issuers = new Set([googleIssuer, 'accounts.google.com']);
const authorizeEndpoint = 'https://accounts.google.com/o/oauth2/v2/auth';
const tokenEndpoint = 'https://oauth2.googleapis.com/token';
const jwksEndpoint = 'https://www.googleapis.com/oauth2/v3/certs';

export type GoogleConfig = { clientId: string; clientSecret: string };
export function googleConfig(): GoogleConfig | null {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret || !/\.apps\.googleusercontent\.com$/.test(clientId)) return null;
  return { clientId, clientSecret };
}

export function appOrigin(requestOrigin: string) {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  try {
    return configured ? new URL(configured).origin : requestOrigin;
  } catch {
    return requestOrigin;
  }
}

export function newTransaction() {
  const verifier = randomBytes(32).toString('base64url');
  return {
    state: randomBytes(24).toString('base64url'),
    nonce: randomBytes(24).toString('base64url'),
    verifier,
    challenge: createHash('sha256').update(verifier).digest('base64url'),
  };
}

export function authorizeUrl(config: GoogleConfig, redirectUri: string, tx: { state: string; nonce: string; challenge: string }) {
  const url = new URL(authorizeEndpoint);
  url.search = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid email',
    state: tx.state,
    nonce: tx.nonce,
    code_challenge: tx.challenge,
    code_challenge_method: 'S256',
    prompt: 'select_account',
  }).toString();
  return url.toString();
}

export async function exchangeCode(config: GoogleConfig, redirectUri: string, code: string, verifier: string, fetcher: typeof fetch = fetch) {
  const response = await fetcher(tokenEndpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code, code_verifier: verifier, client_id: config.clientId, client_secret: config.clientSecret,
      redirect_uri: redirectUri, grant_type: 'authorization_code',
    }),
    cache: 'no-store',
  });
  if (!response.ok) throw new Error('token_exchange');
  const data = await response.json() as { id_token?: unknown };
  if (typeof data.id_token !== 'string') throw new Error('token_exchange');
  return data.id_token; // Access and refresh tokens are discarded.
}

type Jwk = JsonWebKeyInput['key'] & { kid?: string; alg?: string; use?: string };
export type KeyLookup = (kid: string) => Promise<Jwk | null>;

let cachedKeys: { keys: Jwk[]; until: number } | null = null;
export const googleKeys: KeyLookup = async (kid) => {
  const find = () => cachedKeys?.keys.find((key) => key.kid === kid) ?? null;
  if (cachedKeys && cachedKeys.until > Date.now() && find()) return find();
  const response = await fetch(jwksEndpoint, { cache: 'no-store' });
  if (!response.ok) throw new Error('jwks');
  const data = await response.json() as { keys?: Jwk[] };
  cachedKeys = { keys: Array.isArray(data.keys) ? data.keys : [], until: Date.now() + 60 * 60 * 1000 };
  return find();
};

export type GoogleIdentity = {
  issuer: string;
  subject: string;
  email: string | null;
  emailVerified: boolean;
  hostedDomain: string | null;
  kind: 'personal' | 'institution';
};

function decodePart(part: string) {
  return JSON.parse(Buffer.from(part, 'base64url').toString('utf8')) as Record<string, unknown>;
}

// Checks signature (RS256, Google key), issuer, audience, expiry, issue time and nonce.
export async function verifyIdToken(idToken: string, opts: { clientId: string; nonce: string; keys?: KeyLookup; now?: number }): Promise<GoogleIdentity> {
  const parts = idToken.split('.');
  if (parts.length !== 3) throw new Error('id_token_format');
  const header = decodePart(parts[0]);
  const claims = decodePart(parts[1]);
  if (header.alg !== 'RS256' || typeof header.kid !== 'string') throw new Error('id_token_alg');
  const jwk = await (opts.keys ?? googleKeys)(header.kid);
  if (!jwk) throw new Error('id_token_key');
  const valid = verify('RSA-SHA256', Buffer.from(`${parts[0]}.${parts[1]}`), createPublicKey({ key: jwk, format: 'jwk' }), Buffer.from(parts[2], 'base64url'));
  if (!valid) throw new Error('id_token_signature');

  const now = Math.floor((opts.now ?? Date.now()) / 1000);
  const audience = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
  if (typeof claims.iss !== 'string' || !issuers.has(claims.iss)) throw new Error('id_token_issuer');
  if (!audience.includes(opts.clientId) || (audience.length > 1 && claims.azp !== opts.clientId)) throw new Error('id_token_audience');
  if (typeof claims.exp !== 'number' || claims.exp <= now - 30) throw new Error('id_token_expired');
  if (typeof claims.iat !== 'number' || claims.iat > now + 300) throw new Error('id_token_iat');
  if (typeof claims.nonce !== 'string' || claims.nonce !== opts.nonce) throw new Error('id_token_nonce');
  if (typeof claims.sub !== 'string' || !/^[A-Za-z0-9_-]{1,255}$/.test(claims.sub)) throw new Error('id_token_subject');

  const hostedDomain = typeof claims.hd === 'string' && claims.hd ? claims.hd.toLowerCase() : null;
  return {
    issuer: googleIssuer,
    subject: claims.sub,
    email: typeof claims.email === 'string' ? claims.email.toLowerCase() : null,
    emailVerified: claims.email_verified === true,
    hostedDomain,
    // Only Google's managed-domain claim marks an institution account; an email suffix never does.
    kind: hostedDomain ? 'institution' : 'personal',
  };
}
