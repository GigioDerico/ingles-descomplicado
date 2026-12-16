import { launchConfig } from '@/config/launch';
import type { UtmParams } from '@/lib/lead-schema';

export const CONSENT_KEY = 'id_cookie_consent';
export const UTMS_KEY = 'id_utms';
export const PURCHASE_GUARD_PREFIX = 'id_purchase_tracked:';
export const CONSENT_CHANGE_EVENT = 'id-consent-change';

export type ConsentState = 'accepted' | 'rejected' | null;

type FbqFn = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void;
  queue?: unknown[];
  push?: FbqFn;
  loaded?: boolean;
  version?: string;
};
type GtagFn = (...args: unknown[]) => void;

declare global {
  interface Window {
    fbq?: FbqFn;
    _fbq?: FbqFn;
    gtag?: GtagFn;
    dataLayer?: unknown[];
    __idGa4Configured?: boolean;
    __idMetaInitialized?: boolean;
  }
}

const GA_EVENT_MAP: Record<string, string> = {
  ViewContent: 'view_item',
  InitiateCheckout: 'begin_checkout',
  Lead: 'generate_lead',
  Contact: 'contact',
  Purchase: 'purchase',
};

const UTM_KEYS: ReadonlyArray<keyof UtmParams> = [
  'source',
  'medium',
  'campaign',
  'content',
  'term',
];

function getStorage(kind: 'local' | 'session'): Storage | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    return kind === 'local' ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

function readStorageItem(kind: 'local' | 'session', key: string): string | null {
  try {
    return getStorage(kind)?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

function writeStorageItem(
  kind: 'local' | 'session',
  key: string,
  value: string
): void {
  try {
    getStorage(kind)?.setItem(key, value);
  } catch {
    // Ignore storage quota/security errors
  }
}

function toGaEventName(name: string): string {
  return GA_EVENT_MAP[name] ?? name;
}

/**
 * Reads the persisted analytics consent choice from localStorage.
 */
export function getAnalyticsConsent(): ConsentState {
  const stored = readStorageItem('local', CONSENT_KEY);
  if (stored === 'accepted' || stored === 'rejected') {
    return stored;
  }
  return null;
}

/**
 * Returns true only when the visitor explicitly accepted analytics cookies.
 */
export function hasAnalyticsConsent(): boolean {
  return getAnalyticsConsent() === 'accepted';
}

/**
 * Persists the visitor's cookie consent choice and notifies listeners on window.
 */
export function setAnalyticsConsent(choice: 'accepted' | 'rejected'): void {
  if (typeof window === 'undefined') {
    return;
  }
  writeStorageItem('local', CONSENT_KEY, choice);
  try {
    window.dispatchEvent(new Event(CONSENT_CHANGE_EVENT));
  } catch {
    // Ignore dispatch failures in restricted environments
  }
}

function sanitizeUtmObject(raw: unknown): UtmParams {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {};
  }
  const record = raw as Record<string, unknown>;
  const cleaned: UtmParams = {};
  for (const key of UTM_KEYS) {
    const value = record[key];
    if (typeof value === 'string') {
      const trimmed = value.trim();
      if (trimmed.length > 0) {
        cleaned[key] = trimmed;
      }
    }
  }
  return cleaned;
}

/**
 * Reads persisted UTM parameters from sessionStorage without throwing.
 */
export function readStoredUtms(): UtmParams {
  const raw = readStorageItem('session', UTMS_KEY);
  if (!raw) {
    return {};
  }
  try {
    return sanitizeUtmObject(JSON.parse(raw));
  } catch {
    return {};
  }
}

/**
 * Extracts UTM parameters from a URL search string and persists them in
 * sessionStorage without wiping previously captured UTMs when none are present.
 */
export function persistUtmsFromSearch(search: string): UtmParams {
  const existing = readStoredUtms();
  const normalized = search.startsWith('?') ? search.slice(1) : search;
  if (!normalized) {
    return existing;
  }

  const params = new URLSearchParams(normalized);
  const incoming: UtmParams = {};
  let hasIncoming = false;

  for (const key of UTM_KEYS) {
    const value = params.get(`utm_${key}`)?.trim();
    if (value) {
      incoming[key] = value;
      hasIncoming = true;
    }
  }

  if (!hasIncoming) {
    return existing;
  }

  const merged: UtmParams = { ...existing, ...incoming };
  writeStorageItem('session', UTMS_KEY, JSON.stringify(merged));
  return merged;
}

/**
 * Synchronously initializes gtag/fbq queue stubs and base init/config commands
 * when analytics consent is granted and tracking IDs are configured, preventing
 * mount-time event drops or out-of-order commands before external scripts load.
 */
export function ensureAnalyticsQueues(): void {
  if (typeof window === 'undefined' || !hasAnalyticsConsent()) {
    return;
  }

  const ga4Id = process.env.NEXT_PUBLIC_GA4_ID?.trim();
  const gtmId = process.env.NEXT_PUBLIC_GTM_ID?.trim();
  if (ga4Id || gtmId) {
    if (typeof window.gtag !== 'function') {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function gtag() {
        // gtag.js expects an Arguments object pushed onto window.dataLayer
        // eslint-disable-next-line prefer-rest-params
        window.dataLayer?.push(arguments);
      };
    }
    if (!window.__idGa4Configured) {
      window.gtag('js', new Date());
      if (ga4Id) {
        window.gtag('config', ga4Id);
      }
      window.__idGa4Configured = true;
    }
  }

  const metaPixelId = process.env.NEXT_PUBLIC_META_PIXEL_ID?.trim();
  if (metaPixelId) {
    if (typeof window.fbq !== 'function') {
      const fbqStub: FbqFn = (...args: unknown[]) => {
        if (fbqStub.callMethod) {
          fbqStub.callMethod(...args);
        } else {
          fbqStub.queue?.push(args);
        }
      };
      fbqStub.push = fbqStub;
      fbqStub.loaded = true;
      fbqStub.version = '2.0';
      fbqStub.queue = [];
      window.fbq = fbqStub;
      if (!window._fbq) {
        window._fbq = fbqStub;
      }
    }
    if (!window.__idMetaInitialized) {
      window.fbq('init', metaPixelId);
      window.fbq('track', 'PageView');
      window.__idMetaInitialized = true;
    }
  }
}

/**
 * Fires Meta Pixel and GA4 tracking events only after explicit cookie consent.
 */
export function trackEvent(
  name: string,
  params?: Record<string, unknown>
): void {
  if (typeof window === 'undefined' || !hasAnalyticsConsent()) {
    return;
  }
  ensureAnalyticsQueues();
  window.fbq?.('track', name, params);
  window.gtag?.('event', toGaEventName(name), params);
}

/**
 * Fires the /boas-vindas purchase event once per transaction/session when
 * analytics consent has been granted, respecting fireMetaPurchaseOnWelcome.
 */
export function trackWelcomePurchase(
  searchParams: Pick<URLSearchParams, 'get'>,
  defaultValue: number
): void {
  if (typeof window === 'undefined' || !hasAnalyticsConsent()) {
    return;
  }

  const orderId =
    searchParams.get('transaction_id')?.trim() ||
    searchParams.get('order_id')?.trim() ||
    'welcome-session';
  const guardKey = `${PURCHASE_GUARD_PREFIX}${orderId}`;

  if (readStorageItem('session', guardKey)) {
    return;
  }

  ensureAnalyticsQueues();

  const rawValue = searchParams.get('value');
  const numericValue =
    rawValue !== null && rawValue.trim() !== '' ? Number(rawValue) : NaN;
  const value =
    Number.isFinite(numericValue) && numericValue > 0
      ? numericValue
      : defaultValue;

  let dispatched = false;
  if (typeof window.gtag === 'function') {
    window.gtag('event', 'purchase', {
      transaction_id: orderId,
      value,
      currency: 'BRL',
    });
    dispatched = true;
  }

  if (
    launchConfig.analytics.fireMetaPurchaseOnWelcome &&
    typeof window.fbq === 'function'
  ) {
    window.fbq(
      'track',
      'Purchase',
      { value, currency: 'BRL' },
      { eventID: orderId }
    );
    dispatched = true;
  }

  if (dispatched) {
    writeStorageItem('session', guardKey, '1');
  }
}

/**
 * Fires `callback` immediately after ensuring analytics queues if consent is
 * already granted; otherwise subscribes to `CONSENT_CHANGE_EVENT` and fires
 * once as soon as consent is accepted on the page. Returns a cleanup function.
 */
export function runWithAnalyticsConsent(
  callback: () => void,
  firedRef?: { current: boolean }
): () => void {
  if (firedRef?.current || typeof window === 'undefined') {
    return () => {};
  }

  const tryFire = (): boolean => {
    if (firedRef?.current || !hasAnalyticsConsent()) {
      return false;
    }
    if (firedRef) {
      firedRef.current = true;
    }
    ensureAnalyticsQueues();
    callback();
    return true;
  };

  if (tryFire()) {
    return () => {};
  }

  const handleConsentChange = () => {
    if (tryFire()) {
      window.removeEventListener(CONSENT_CHANGE_EVENT, handleConsentChange);
    }
  };

  window.addEventListener(CONSENT_CHANGE_EVENT, handleConsentChange);
  return () => {
    window.removeEventListener(CONSENT_CHANGE_EVENT, handleConsentChange);
  };
}
