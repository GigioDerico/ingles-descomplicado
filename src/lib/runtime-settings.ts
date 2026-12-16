import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { cache } from 'react';
import { z } from 'zod';
import {
  getDefaultRuntimeSettings,
  type RuntimeSettings,
} from '@/config/launch';

const RUNTIME_SETTINGS_KEY = 'ingles-descomplicado:runtime-settings';
const DEV_FALLBACK_PATH = path.join(
  process.cwd(),
  '.data',
  'runtime-settings.json'
);

export const runtimeSettingsSchema = z.object({
  launchPhase: z.enum(['desafio', 'matricula', 'encerrado']),
  showPriceOnChallenge: z.boolean(),
  allowCheckoutDuringChallenge: z.boolean(),
  redirectEnrollmentWhenClosed: z.boolean(),
  filledSeats: z.number().int().min(0).nullable(),
  totalSeats: z.number().int().min(1),
  offerPriceNumeric: z.number().positive(),
  offerInstallmentText: z
    .string()
    .trim()
    .nullable()
    .transform((value) => (value && value.length > 0 ? value : null)),
  challengeWhatsappGroup: z.string().trim(),
  cohortWhatsappGroup: z.string().trim(),
  supportWhatsapp: z.string().trim(),
  kiwifyCheckoutUrl: z.string().trim(),
  showReviewBar: z.boolean(),
});

// Compile-time check ensuring schema stays aligned with RuntimeSettings
const _schemaCheck: z.ZodType<RuntimeSettings> = runtimeSettingsSchema;
void _schemaCheck;

interface UpstashConfig {
  url: string;
  token: string;
}

function getUpstashConfig(): UpstashConfig | null {
  const rawUrl =
    process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const rawToken =
    process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  const url = rawUrl?.trim().replace(/\/+$/, '');
  const token = rawToken?.trim();
  if (url && token) {
    return { url, token };
  }

  const redisUrl = (process.env.REDIS_URL || process.env.KV_URL)?.trim();
  if (redisUrl) {
    try {
      const parsed = new URL(redisUrl);
      if (parsed.hostname.endsWith('.upstash.io') && parsed.password) {
        return {
          url: `https://${parsed.hostname}`,
          token: decodeURIComponent(parsed.password),
        };
      }
    } catch {
      return null;
    }
  }

  return null;
}

function mergeWithDefaults(raw: unknown): RuntimeSettings {
  const defaults = getDefaultRuntimeSettings();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return defaults;
  }

  const parsed = runtimeSettingsSchema.partial().safeParse(raw);
  if (!parsed.success) {
    return defaults;
  }

  const merged: RuntimeSettings = { ...defaults };
  for (const [key, value] of Object.entries(parsed.data)) {
    if (value !== undefined) {
      (merged as unknown as Record<string, unknown>)[key] = value;
    }
  }
  return merged;
}

/**
 * Strictly reads and merges runtime settings from Upstash Redis REST, throwing
 * on missing credentials, non-OK HTTP status, or network/parse failure.
 */
export async function readFromUpstashStrict(
  fetchImpl: typeof fetch = fetch
): Promise<RuntimeSettings> {
  const config = getUpstashConfig();
  if (!config) {
    throw new Error('Upstash Redis credentials are not configured.');
  }

  const endpoint = `${config.url}/get/${encodeURIComponent(RUNTIME_SETTINGS_KEY)}`;
  const response = await fetchImpl(endpoint, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${config.token}`,
    },
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new Error(`Upstash GET failed with status ${response.status}`);
  }

  const payload = (await response.json()) as { result?: unknown };
  let raw: unknown = null;
  if (typeof payload.result === 'string' && payload.result.length > 0) {
    raw = JSON.parse(payload.result) as unknown;
  } else if (payload.result && typeof payload.result === 'object') {
    raw = payload.result;
  }

  return mergeWithDefaults(raw);
}

async function writeToUpstash(
  config: UpstashConfig,
  settings: RuntimeSettings,
  fetchImpl: typeof fetch
): Promise<void> {
  const endpoint = `${config.url}/set/${encodeURIComponent(RUNTIME_SETTINGS_KEY)}`;
  const response = await fetchImpl(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(settings),
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new Error(`Upstash SET failed with status ${response.status}`);
  }
}

async function readFromDevFile(): Promise<unknown> {
  const raw = await readFile(DEV_FALLBACK_PATH, 'utf8');
  return JSON.parse(raw) as unknown;
}

async function writeToDevFile(settings: RuntimeSettings): Promise<void> {
  await mkdir(path.dirname(DEV_FALLBACK_PATH), { recursive: true });
  await writeFile(DEV_FALLBACK_PATH, JSON.stringify(settings, null, 2), 'utf8');
}

/**
 * Loads runtime settings from Upstash Redis REST (or local dev file when Upstash
 * is not configured outside production), always falling back to launchConfig defaults.
 */
export async function loadRuntimeSettings(
  fetchImpl: typeof fetch = fetch
): Promise<RuntimeSettings> {
  try {
    if (getUpstashConfig()) {
      return await readFromUpstashStrict(fetchImpl);
    }

    if (process.env.NODE_ENV !== 'production') {
      const raw = await readFromDevFile();
      return mergeWithDefaults(raw);
    }

    return getDefaultRuntimeSettings();
  } catch {
    return getDefaultRuntimeSettings();
  }
}

const cachedLoadRuntimeSettings =
  typeof cache === 'function'
    ? cache(() => loadRuntimeSettings())
    : () => loadRuntimeSettings();

/**
 * Request-deduplicated runtime settings loader for React Server Components.
 */
export async function getRuntimeSettings(): Promise<RuntimeSettings> {
  return cachedLoadRuntimeSettings();
}

/**
 * Validates and persists a partial runtime settings patch, returning the merged settings.
 */
export async function saveRuntimeSettings(
  patch: Partial<RuntimeSettings>,
  fetchImpl: typeof fetch = fetch
): Promise<RuntimeSettings> {
  const parsedPatch = runtimeSettingsSchema.partial().parse(patch);
  const upstash = getUpstashConfig();
  const current = upstash
    ? await readFromUpstashStrict(fetchImpl)
    : await loadRuntimeSettings(fetchImpl);

  const merged: RuntimeSettings = { ...current };
  for (const [key, value] of Object.entries(parsedPatch)) {
    if (value !== undefined) {
      (merged as unknown as Record<string, unknown>)[key] = value;
    }
  }

  if (upstash) {
    await writeToUpstash(upstash, merged, fetchImpl);
    return merged;
  }

  if (process.env.NODE_ENV !== 'production') {
    await writeToDevFile(merged);
    return merged;
  }

  throw new Error(
    'Upstash Redis credentials are required to persist runtime settings in production.'
  );
}
