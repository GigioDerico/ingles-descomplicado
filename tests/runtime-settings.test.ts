import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getDefaultRuntimeSettings } from '@/config/launch';
import {
  getRuntimeSettings,
  loadRuntimeSettings,
  readFromUpstashStrict,
  runtimeSettingsSchema,
  saveRuntimeSettings,
} from '@/lib/runtime-settings';

const UPSTASH_URL = 'https://example-redis.upstash.io';
const UPSTASH_TOKEN = 'secret-upstash-token';
const ENCODED_KEY = 'ingles-descomplicado%3Aruntime-settings';
const DEV_FILE_PATH = path.join(process.cwd(), '.data', 'runtime-settings.json');

describe('runtime-settings', () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    if (existsSync(DEV_FILE_PATH)) {
      rmSync(DEV_FILE_PATH, { force: true });
    }
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    if (existsSync(DEV_FILE_PATH)) {
      rmSync(DEV_FILE_PATH, { force: true });
    }
  });

  it('merges partial JSON from Upstash Redis REST over getDefaultRuntimeSettings()', async () => {
    vi.stubEnv('UPSTASH_REDIS_REST_URL', UPSTASH_URL);
    vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', UPSTASH_TOKEN);

    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          result: JSON.stringify({ launchPhase: 'matricula', filledSeats: 12 }),
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    const settings = await loadRuntimeSettings(fetchMock);
    const defaults = getDefaultRuntimeSettings();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      `${UPSTASH_URL}/get/${ENCODED_KEY}`,
      expect.objectContaining({
        method: 'GET',
        headers: { Authorization: `Bearer ${UPSTASH_TOKEN}` },
        cache: 'no-store',
      })
    );
    expect(settings).toEqual({
      ...defaults,
      launchPhase: 'matricula',
      filledSeats: 12,
    });
  });

  it('saveRuntimeSettings writes merged JSON to Upstash REST', async () => {
    vi.stubEnv('UPSTASH_REDIS_REST_URL', `${UPSTASH_URL}/`);
    vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', UPSTASH_TOKEN);

    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            result: JSON.stringify({ launchPhase: 'matricula', totalSeats: 30 }),
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ result: 'OK' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      );

    const saved = await saveRuntimeSettings(
      { filledSeats: 18, showPriceOnChallenge: true },
      fetchMock
    );

    const expected = {
      ...getDefaultRuntimeSettings(),
      launchPhase: 'matricula',
      totalSeats: 30,
      filledSeats: 18,
      showPriceOnChallenge: true,
    };

    expect(saved).toEqual(expected);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      `${UPSTASH_URL}/set/${ENCODED_KEY}`,
      expect.objectContaining({
        method: 'POST',
        headers: {
          Authorization: `Bearer ${UPSTASH_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(expected),
      })
    );
  });

  it('falls back gracefully to getDefaultRuntimeSettings() on Upstash HTTP 500', async () => {
    vi.stubEnv('UPSTASH_REDIS_REST_URL', UPSTASH_URL);
    vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', UPSTASH_TOKEN);

    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response('Internal Server Error', { status: 500 }));

    const loaded = await loadRuntimeSettings(fetchMock);
    expect(loaded).toEqual(getDefaultRuntimeSettings());

    const cachedLoaded = await getRuntimeSettings();
    expect(cachedLoaded).toEqual(getDefaultRuntimeSettings());
  });

  it('falls back gracefully to getDefaultRuntimeSettings() when fetch rejects', async () => {
    vi.stubEnv('UPSTASH_REDIS_REST_URL', UPSTASH_URL);
    vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', UPSTASH_TOKEN);

    const fetchMock = vi
      .fn<typeof fetch>()
      .mockRejectedValue(new Error('Network failure'));

    await expect(loadRuntimeSettings(fetchMock)).resolves.toEqual(
      getDefaultRuntimeSettings()
    );
  });

  it('aborts saveRuntimeSettings and does NOT call POST /set when Upstash GET returns HTTP 500', async () => {
    vi.stubEnv('UPSTASH_REDIS_REST_URL', UPSTASH_URL);
    vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', UPSTASH_TOKEN);

    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response('Internal Server Error', { status: 500 }));

    await expect(readFromUpstashStrict(fetchMock)).rejects.toThrow(
      'Upstash GET failed with status 500'
    );

    fetchMock.mockClear();
    await expect(
      saveRuntimeSettings({ filledSeats: 18 }, fetchMock)
    ).rejects.toThrow('Upstash GET failed with status 500');

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      `${UPSTASH_URL}/get/${ENCODED_KEY}`,
      expect.objectContaining({ method: 'GET' })
    );
  });

  it('uses dev local file fallback when Upstash env vars are absent in non-production', async () => {
    vi.stubEnv('NODE_ENV', 'test');
    vi.stubEnv('UPSTASH_REDIS_REST_URL', '');
    vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', '');

    mkdirSync(path.dirname(DEV_FILE_PATH), { recursive: true });
    writeFileSync(
      DEV_FILE_PATH,
      JSON.stringify({ launchPhase: 'encerrado', showReviewBar: true }),
      'utf8'
    );

    const loaded = await loadRuntimeSettings();
    expect(loaded).toEqual({
      ...getDefaultRuntimeSettings(),
      launchPhase: 'encerrado',
      showReviewBar: true,
    });

    const updated = await saveRuntimeSettings({ filledSeats: 5 });
    expect(updated.filledSeats).toBe(5);
    expect(updated.launchPhase).toBe('encerrado');

    const reloaded = await loadRuntimeSettings();
    expect(reloaded).toEqual(updated);
  });

  it('validates fields with runtimeSettingsSchema', () => {
    const valid = runtimeSettingsSchema.partial().safeParse({
      launchPhase: 'matricula',
      filledSeats: null,
      totalSeats: 30,
      showPriceOnChallenge: true,
    });
    expect(valid.success).toBe(true);

    const invalid = runtimeSettingsSchema.partial().safeParse({
      totalSeats: 0,
      filledSeats: -1,
    });
    expect(invalid.success).toBe(false);
  });
});
