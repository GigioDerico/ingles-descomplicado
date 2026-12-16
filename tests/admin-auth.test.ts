import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ADMIN_COOKIE_NAME,
  createSessionToken,
  isAdminConfigured,
  verifyAdminPassword,
  verifySessionToken,
} from '@/lib/admin-auth';

describe('admin-auth', () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('exposes ADMIN_COOKIE_NAME', () => {
    expect(ADMIN_COOKIE_NAME).toBe('id_admin_session');
  });

  it('verifyAdminPassword fails closed when ADMIN_PASSWORD is unset or empty', () => {
    vi.stubEnv('ADMIN_PASSWORD', '');
    expect(isAdminConfigured()).toBe(false);
    expect(verifyAdminPassword('anything')).toBe(false);
    expect(verifyAdminPassword('')).toBe(false);

    vi.stubEnv('ADMIN_PASSWORD', '   ');
    expect(isAdminConfigured()).toBe(false);
    expect(verifyAdminPassword('   ')).toBe(false);
  });

  it('verifyAdminPassword rejects wrong passwords including different lengths and accepts exact match', () => {
    vi.stubEnv('ADMIN_PASSWORD', 'super-secret-2027');
    expect(isAdminConfigured()).toBe(true);
    expect(verifyAdminPassword('wrong')).toBe(false);
    expect(verifyAdminPassword('super-secret-2027-extra-long')).toBe(false);
    expect(verifyAdminPassword('super-secret-2026')).toBe(false);
    expect(verifyAdminPassword('')).toBe(false);
    expect(verifyAdminPassword('super-secret-2027')).toBe(true);
  });

  it('createSessionToken and verifySessionToken validate signature, expiration, and config', () => {
    vi.stubEnv('ADMIN_PASSWORD', 'admin-pass-123');
    vi.stubEnv('ADMIN_SESSION_SECRET', 'session-secret-xyz');

    const now = 1_700_000_000_000;
    const token = createSessionToken(now);

    expect(verifySessionToken(token, now)).toBe(true);
    expect(verifySessionToken(token, now + 6 * 24 * 60 * 60 * 1000)).toBe(true);

    // Tampered signature fails
    const [payload, sig] = token.split('.');
    const tamperedSig = `${sig.slice(0, -1)}${sig.endsWith('a') ? 'b' : 'a'}`;
    expect(verifySessionToken(`${payload}.${tamperedSig}`, now)).toBe(false);

    // Malformed token fails
    expect(verifySessionToken(undefined, now)).toBe(false);
    expect(verifySessionToken('not-a-valid-token', now)).toBe(false);
    expect(verifySessionToken('abc.def', now)).toBe(false);

    // Expired token (past 7-day TTL) fails
    const pastTtl = now + 7 * 24 * 60 * 60 * 1000 + 1;
    expect(verifySessionToken(token, pastTtl)).toBe(false);

    // Missing ADMIN_PASSWORD fails closed even for previously signed token
    vi.stubEnv('ADMIN_PASSWORD', '');
    expect(verifySessionToken(token, now)).toBe(false);
  });

  it('derives deterministic session secret when ADMIN_SESSION_SECRET is omitted', () => {
    vi.stubEnv('ADMIN_PASSWORD', 'only-password-set');
    vi.stubEnv('ADMIN_SESSION_SECRET', '');

    const now = 1_700_000_000_000;
    const token = createSessionToken(now);
    expect(verifySessionToken(token, now)).toBe(true);

    vi.stubEnv('ADMIN_PASSWORD', 'different-password');
    expect(verifySessionToken(token, now)).toBe(false);
  });
});
