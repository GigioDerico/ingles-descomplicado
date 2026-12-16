import crypto from 'node:crypto';

export const ADMIN_COOKIE_NAME = 'id_admin_session';

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const SESSION_FALLBACK_CONTEXT = 'id-admin-session-v1';

/**
 * Returns true when ADMIN_PASSWORD is configured with a non-empty value.
 */
export function isAdminConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD?.trim());
}

function sha256Digest(value: string): Buffer {
  return crypto.createHash('sha256').update(value, 'utf8').digest();
}

function getSessionSecret(): string | null {
  if (!isAdminConfigured()) {
    return null;
  }

  const configuredSecret = process.env.ADMIN_SESSION_SECRET?.trim();
  if (configuredSecret) {
    return configuredSecret;
  }

  return crypto
    .createHmac('sha256', SESSION_FALLBACK_CONTEXT)
    .update(process.env.ADMIN_PASSWORD!)
    .digest('hex');
}

function hmacSha256Hex(payload: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(payload, 'utf8').digest('hex');
}

/**
 * Verifies the candidate admin password in constant time via SHA-256 + timingSafeEqual.
 */
export function verifyAdminPassword(candidate: string): boolean {
  if (!isAdminConfigured() || typeof candidate !== 'string' || !candidate) {
    return false;
  }

  const expected = process.env.ADMIN_PASSWORD!;
  return crypto.timingSafeEqual(sha256Digest(candidate), sha256Digest(expected));
}

/**
 * Creates a signed HMAC-SHA256 session token valid for 7 days.
 */
export function createSessionToken(nowMs: number = Date.now()): string {
  const secret = getSessionSecret();
  if (!secret) {
    throw new Error('ADMIN_PASSWORD is not configured.');
  }

  const exp = nowMs + SESSION_TTL_MS;
  const payload = String(exp);
  const sig = hmacSha256Hex(payload, secret);
  return `${payload}.${sig}`;
}

/**
 * Verifies a session token's format, expiration, and HMAC-SHA256 signature.
 */
export function verifySessionToken(
  token: string | undefined,
  nowMs: number = Date.now()
): boolean {
  if (!token || typeof token !== 'string') {
    return false;
  }

  const secret = getSessionSecret();
  if (!secret) {
    return false;
  }

  const parts = token.split('.');
  if (parts.length !== 2) {
    return false;
  }

  const [payload, sig] = parts;
  if (!payload || !sig || !/^\d+$/.test(payload)) {
    return false;
  }

  const exp = Number(payload);
  if (!Number.isFinite(exp) || exp < nowMs) {
    return false;
  }

  if (!/^[0-9a-f]+$/i.test(sig)) {
    return false;
  }

  const expectedSig = hmacSha256Hex(payload, secret);
  const sigBuffer = Buffer.from(sig, 'hex');
  const expectedBuffer = Buffer.from(expectedSig, 'hex');

  if (sigBuffer.length !== expectedBuffer.length || sigBuffer.length === 0) {
    return false;
  }

  return crypto.timingSafeEqual(sigBuffer, expectedBuffer);
}
