import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getDefaultRuntimeSettings } from '@/config/launch';
import { ADMIN_COOKIE_NAME, createSessionToken, verifySessionToken } from '@/lib/admin-auth';

const mockCookiesGet = vi.fn();
const mockRevalidatePath = vi.fn();
const mockSaveRuntimeSettings = vi.fn();

vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: mockCookiesGet,
  }),
}));

vi.mock('next/cache', () => ({
  revalidatePath: (...args: unknown[]) => mockRevalidatePath(...args),
}));

vi.mock('@/lib/runtime-settings', async () => {
  const actual = await vi.importActual<typeof import('@/lib/runtime-settings')>(
    '@/lib/runtime-settings'
  );
  return {
    ...actual,
    saveRuntimeSettings: (...args: unknown[]) => mockSaveRuntimeSettings(...args),
  };
});

function makeJsonRequest(url: string, body: unknown): Request {
  return new Request(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

describe('Admin API routes (/api/admin/*)', () => {
  const envBackup = { ...process.env };

  beforeEach(() => {
    process.env = {
      ...envBackup,
      ADMIN_PASSWORD: 'super-secret-password',
      ADMIN_SESSION_SECRET: 'test-session-secret',
    };
    mockCookiesGet.mockReset();
    mockRevalidatePath.mockReset();
    mockSaveRuntimeSettings.mockReset();
  });

  afterEach(() => {
    process.env = envBackup;
    vi.clearAllMocks();
  });

  describe('POST /api/admin/login', () => {
    it('returns 503 when ADMIN_PASSWORD is not configured', async () => {
      delete process.env.ADMIN_PASSWORD;
      const { POST } = await import('@/app/api/admin/login/route');

      const res = await POST(
        makeJsonRequest('http://localhost:3000/api/admin/login', {
          password: 'any',
        })
      );

      expect(res.status).toBe(503);
      await expect(res.json()).resolves.toMatchObject({ ok: false });
    });

    it('returns 401 on wrong password without setting session cookie', async () => {
      const { POST } = await import('@/app/api/admin/login/route');

      const res = await POST(
        makeJsonRequest('http://localhost:3000/api/admin/login', {
          password: 'wrong-password',
        })
      );

      expect(res.status).toBe(401);
      await expect(res.json()).resolves.toEqual({
        ok: false,
        error: 'Senha incorreta.',
      });
      expect(res.headers.get('set-cookie')).toBeNull();
    });

    it('returns 200 and sets an HttpOnly signed session cookie on valid password', async () => {
      const { POST } = await import('@/app/api/admin/login/route');

      const res = await POST(
        makeJsonRequest('http://localhost:3000/api/admin/login', {
          password: 'super-secret-password',
        })
      );

      expect(res.status).toBe(200);
      await expect(res.json()).resolves.toEqual({ ok: true });

      const setCookieHeader = res.headers.get('set-cookie') ?? '';
      expect(setCookieHeader).toContain(`${ADMIN_COOKIE_NAME}=`);
      expect(setCookieHeader).toMatch(/HttpOnly/i);
      expect(setCookieHeader).toMatch(/SameSite=lax/i);

      const match = setCookieHeader.match(new RegExp(`${ADMIN_COOKIE_NAME}=([^;]+)`));
      expect(match?.[1]).toBeDefined();
      expect(verifySessionToken(decodeURIComponent(match![1]))).toBe(true);
    });
  });

  describe('POST /api/admin/logout', () => {
    it('returns 200 and clears the admin session cookie', async () => {
      const { POST } = await import('@/app/api/admin/logout/route');

      const res = await POST();

      expect(res.status).toBe(200);
      await expect(res.json()).resolves.toEqual({ ok: true });

      const setCookieHeader = res.headers.get('set-cookie') ?? '';
      expect(setCookieHeader).toContain(`${ADMIN_COOKIE_NAME}=;`);
      expect(setCookieHeader).toContain('Max-Age=0');
    });
  });

  describe('POST /api/admin/settings', () => {
    it('returns 401 when session cookie is absent or tampered', async () => {
      const { POST } = await import('@/app/api/admin/settings/route');

      mockCookiesGet.mockReturnValueOnce(undefined);
      const missingRes = await POST(
        makeJsonRequest('http://localhost:3000/api/admin/settings', {
          launchPhase: 'matricula',
        })
      );
      expect(missingRes.status).toBe(401);

      const validToken = createSessionToken();
      const tamperedToken = `${validToken.slice(0, -1)}${validToken.endsWith('a') ? 'b' : 'a'}`;
      mockCookiesGet.mockReturnValueOnce({ value: tamperedToken });
      const tamperedRes = await POST(
        makeJsonRequest('http://localhost:3000/api/admin/settings', {
          launchPhase: 'matricula',
        })
      );
      expect(tamperedRes.status).toBe(401);
      expect(mockSaveRuntimeSettings).not.toHaveBeenCalled();
      expect(mockRevalidatePath).not.toHaveBeenCalled();
    });

    it('returns 400 on invalid settings body when authenticated', async () => {
      const { POST } = await import('@/app/api/admin/settings/route');
      mockCookiesGet.mockReturnValue({ value: createSessionToken() });

      const invalidBodyRes = await POST(
        makeJsonRequest('http://localhost:3000/api/admin/settings', {
          totalSeats: 0,
          filledSeats: -2,
        })
      );
      expect(invalidBodyRes.status).toBe(400);
      const json = await invalidBodyRes.json();
      expect(json.ok).toBe(false);
      expect(json.fieldErrors).toBeDefined();
      expect(mockSaveRuntimeSettings).not.toHaveBeenCalled();
      expect(mockRevalidatePath).not.toHaveBeenCalled();
    });

    it('saves validated settings, revalidates layout, and returns 200', async () => {
      const { POST } = await import('@/app/api/admin/settings/route');
      mockCookiesGet.mockReturnValue({ value: createSessionToken() });

      const savedSettings = {
        ...getDefaultRuntimeSettings(),
        launchPhase: 'matricula' as const,
        filledSeats: 14,
      };
      mockSaveRuntimeSettings.mockResolvedValueOnce(savedSettings);

      const res = await POST(
        makeJsonRequest('http://localhost:3000/api/admin/settings', {
          launchPhase: 'matricula',
          filledSeats: 14,
        })
      );

      expect(res.status).toBe(200);
      await expect(res.json()).resolves.toEqual({
        ok: true,
        settings: savedSettings,
      });
      expect(mockSaveRuntimeSettings).toHaveBeenCalledWith({
        launchPhase: 'matricula',
        filledSeats: 14,
      });
      expect(mockRevalidatePath).toHaveBeenCalledWith('/', 'layout');
    });

    it('returns 500 without revalidating when saveRuntimeSettings throws', async () => {
      const { POST } = await import('@/app/api/admin/settings/route');
      mockCookiesGet.mockReturnValue({ value: createSessionToken() });
      mockSaveRuntimeSettings.mockRejectedValueOnce(new Error('Upstash GET failed with status 500'));

      const res = await POST(
        makeJsonRequest('http://localhost:3000/api/admin/settings', {
          filledSeats: 14,
        })
      );

      expect(res.status).toBe(500);
      await expect(res.json()).resolves.toMatchObject({ ok: false });
      expect(mockRevalidatePath).not.toHaveBeenCalled();
    });
  });
});
