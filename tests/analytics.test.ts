import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CONSENT_KEY,
  PURCHASE_GUARD_PREFIX,
  UTMS_KEY,
  getAnalyticsConsent,
  hasAnalyticsConsent,
  persistUtmsFromSearch,
  readStoredUtms,
  setAnalyticsConsent,
  trackEvent,
  trackWelcomePurchase,
} from '@/lib/analytics';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? (store.get(key) ?? null) : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
}

describe('analytics', () => {
  let localStorageMock: Storage;
  let sessionStorageMock: Storage;
  let fbqMock: ReturnType<typeof vi.fn>;
  let gtagMock: ReturnType<typeof vi.fn>;
  let dispatchEventMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    localStorageMock = createMemoryStorage();
    sessionStorageMock = createMemoryStorage();
    fbqMock = vi.fn();
    gtagMock = vi.fn();
    dispatchEventMock = vi.fn();

    vi.stubGlobal('localStorage', localStorageMock);
    vi.stubGlobal('sessionStorage', sessionStorageMock);
    vi.stubGlobal('window', {
      localStorage: localStorageMock,
      sessionStorage: sessionStorageMock,
      fbq: fbqMock,
      gtag: gtagMock,
      dispatchEvent: dispatchEventMock,
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('does not call fbq or gtag when cookie consent is missing or rejected', () => {
    expect(getAnalyticsConsent()).toBeNull();
    expect(hasAnalyticsConsent()).toBe(false);

    trackEvent('Lead', { form: 'desafio' });
    expect(fbqMock).not.toHaveBeenCalled();
    expect(gtagMock).not.toHaveBeenCalled();

    setAnalyticsConsent('rejected');
    expect(localStorageMock.getItem(CONSENT_KEY)).toBe('rejected');
    expect(getAnalyticsConsent()).toBe('rejected');
    expect(hasAnalyticsConsent()).toBe(false);

    trackEvent('ViewContent', { page: 'matricula' });
    expect(fbqMock).not.toHaveBeenCalled();
    expect(gtagMock).not.toHaveBeenCalled();
  });

  it('calls both fbq and gtag when cookie consent is accepted and dispatches consent event', () => {
    setAnalyticsConsent('accepted');

    expect(localStorageMock.getItem(CONSENT_KEY)).toBe('accepted');
    expect(getAnalyticsConsent()).toBe('accepted');
    expect(hasAnalyticsConsent()).toBe(true);
    expect(dispatchEventMock).toHaveBeenCalledTimes(1);
    const dispatchedEvent = dispatchEventMock.mock.calls[0]?.[0] as Event;
    expect(dispatchedEvent.type).toBe('id-consent-change');

    trackEvent('Lead', { form_type: 'desafio' });
    trackEvent('ViewContent', { content_name: 'Turma Básico 1' });
    trackEvent('InitiateCheckout', { value: 1182 });
    trackEvent('Contact', { channel: 'whatsapp' });

    expect(fbqMock).toHaveBeenNthCalledWith(1, 'track', 'Lead', {
      form_type: 'desafio',
    });
    expect(gtagMock).toHaveBeenNthCalledWith(1, 'event', 'generate_lead', {
      form_type: 'desafio',
    });

    expect(fbqMock).toHaveBeenNthCalledWith(2, 'track', 'ViewContent', {
      content_name: 'Turma Básico 1',
    });
    expect(gtagMock).toHaveBeenNthCalledWith(2, 'event', 'view_item', {
      content_name: 'Turma Básico 1',
    });

    expect(fbqMock).toHaveBeenNthCalledWith(3, 'track', 'InitiateCheckout', {
      value: 1182,
    });
    expect(gtagMock).toHaveBeenNthCalledWith(3, 'event', 'begin_checkout', {
      value: 1182,
    });

    expect(fbqMock).toHaveBeenNthCalledWith(4, 'track', 'Contact', {
      channel: 'whatsapp',
    });
    expect(gtagMock).toHaveBeenNthCalledWith(4, 'event', 'contact', {
      channel: 'whatsapp',
    });
  });

  it('tracks welcome purchase once per transaction_id and skips Meta Purchase by default', () => {
    setAnalyticsConsent('accepted');

    const params = new URLSearchParams('transaction_id=kw-123&value=1182');
    trackWelcomePurchase(params, 999);

    expect(gtagMock).toHaveBeenCalledTimes(1);
    expect(gtagMock).toHaveBeenCalledWith('event', 'purchase', {
      transaction_id: 'kw-123',
      value: 1182,
      currency: 'BRL',
    });
    expect(fbqMock).not.toHaveBeenCalled();
    expect(sessionStorageMock.getItem(`${PURCHASE_GUARD_PREFIX}kw-123`)).toBe('1');

    // Simulated page reload with same transaction_id must not fire again
    trackWelcomePurchase(params, 999);
    expect(gtagMock).toHaveBeenCalledTimes(1);
    expect(fbqMock).not.toHaveBeenCalled();
  });

  it('supports order_id fallback and defaultValue when value is absent or invalid', () => {
    setAnalyticsConsent('accepted');

    const params = new URLSearchParams('order_id=ord-456&value=invalid');
    trackWelcomePurchase(params, 1182);

    expect(gtagMock).toHaveBeenCalledWith('event', 'purchase', {
      transaction_id: 'ord-456',
      value: 1182,
      currency: 'BRL',
    });

    // Without consent, welcome purchase does not fire or set guard
    setAnalyticsConsent('rejected');
    const freshParams = new URLSearchParams('transaction_id=kw-789');
    trackWelcomePurchase(freshParams, 1182);
    expect(gtagMock).toHaveBeenCalledTimes(1);
    expect(
      sessionStorageMock.getItem(`${PURCHASE_GUARD_PREFIX}kw-789`)
    ).toBeNull();
  });

  it('persists UTMs in sessionStorage and preserves them across navigations without query string', () => {
    const captured = persistUtmsFromSearch(
      '?utm_source=instagram&utm_medium=bio&utm_campaign=jan2027'
    );

    expect(captured).toEqual({
      source: 'instagram',
      medium: 'bio',
      campaign: 'jan2027',
    });
    expect(JSON.parse(sessionStorageMock.getItem(UTMS_KEY) ?? '{}')).toEqual({
      source: 'instagram',
      medium: 'bio',
      campaign: 'jan2027',
    });

    // Subsequent navigation with no UTMs must NOT wipe initial UTMs
    const afterEmptySearch = persistUtmsFromSearch('');
    expect(afterEmptySearch).toEqual({
      source: 'instagram',
      medium: 'bio',
      campaign: 'jan2027',
    });
    expect(readStoredUtms()).toEqual({
      source: 'instagram',
      medium: 'bio',
      campaign: 'jan2027',
    });
  });
});
