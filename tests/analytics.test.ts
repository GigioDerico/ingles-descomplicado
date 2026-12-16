import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CONSENT_KEY,
  PURCHASE_GUARD_PREFIX,
  UTMS_KEY,
  getAnalyticsConsent,
  hasAnalyticsConsent,
  persistUtmsFromSearch,
  readStoredUtms,
  runWithAnalyticsConsent,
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
    vi.unstubAllEnvs();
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

  it('does not write purchase session guard if gtag is unavailable and GA4 ID is absent', () => {
    vi.stubEnv('NEXT_PUBLIC_GA4_ID', '');
    vi.stubGlobal('window', {
      localStorage: localStorageMock,
      sessionStorage: sessionStorageMock,
      dispatchEvent: dispatchEventMock,
    });
    setAnalyticsConsent('accepted');

    const params = new URLSearchParams('transaction_id=kw-retry&value=1182');
    trackWelcomePurchase(params, 1182);

    expect(
      sessionStorageMock.getItem(`${PURCHASE_GUARD_PREFIX}kw-retry`)
    ).toBeNull();

    // Once gtag becomes available, retry succeeds and sets guard
    const lateWindow = globalThis.window as Window;
    lateWindow.gtag = gtagMock;
    trackWelcomePurchase(params, 1182);

    expect(gtagMock).toHaveBeenCalledTimes(1);
    expect(gtagMock).toHaveBeenCalledWith('event', 'purchase', {
      transaction_id: 'kw-retry',
      value: 1182,
      currency: 'BRL',
    });
    expect(
      sessionStorageMock.getItem(`${PURCHASE_GUARD_PREFIX}kw-retry`)
    ).toBe('1');
  });

  it('queues welcome purchase via dataLayer/gtag stub when NEXT_PUBLIC_GA4_ID is set before gtag.js loads', () => {
    vi.stubEnv('NEXT_PUBLIC_GA4_ID', 'G-TEST12345');
    vi.stubGlobal('window', {
      localStorage: localStorageMock,
      sessionStorage: sessionStorageMock,
      dispatchEvent: dispatchEventMock,
    });
    setAnalyticsConsent('accepted');

    const params = new URLSearchParams('transaction_id=kw-mount&value=1182');
    trackWelcomePurchase(params, 1182);

    const win = globalThis.window as Window;
    expect(typeof win.gtag).toBe('function');
    expect(Array.isArray(win.dataLayer)).toBe(true);
    expect(win.dataLayer).toHaveLength(3);

    const entries = win.dataLayer!.map((entry) =>
      Array.from(entry as ArrayLike<unknown>)
    );
    expect(entries[0]?.[0]).toBe('js');
    expect(entries[0]?.[1]).toBeInstanceOf(Date);
    expect(entries[1]).toEqual(['config', 'G-TEST12345']);
    expect(entries[2]).toEqual([
      'event',
      'purchase',
      {
        transaction_id: 'kw-mount',
        value: 1182,
        currency: 'BRL',
      },
    ]);
    expect(
      sessionStorageMock.getItem(`${PURCHASE_GUARD_PREFIX}kw-mount`)
    ).toBe('1');

    // Reload with same transaction_id must not queue a duplicate purchase
    trackWelcomePurchase(params, 1182);
    expect(win.dataLayer).toHaveLength(3);
  });

  it('queues trackEvent into fbq and dataLayer stubs after init/config when IDs are set before scripts execute', () => {
    vi.stubEnv('NEXT_PUBLIC_GA4_ID', 'G-TEST12345');
    vi.stubEnv('NEXT_PUBLIC_META_PIXEL_ID', '123456789');
    vi.stubGlobal('window', {
      localStorage: localStorageMock,
      sessionStorage: sessionStorageMock,
      dispatchEvent: dispatchEventMock,
    });
    setAnalyticsConsent('accepted');

    trackEvent('ViewContent', { content_name: 'Turma Básico 1' });
    trackEvent('Contact', { channel: 'whatsapp' });

    const win = globalThis.window as Window;
    expect(typeof win.gtag).toBe('function');
    expect(typeof win.fbq).toBe('function');
    expect(win.dataLayer).toHaveLength(4);

    const gaEntries = win.dataLayer!.map((entry) =>
      Array.from(entry as ArrayLike<unknown>)
    );
    expect(gaEntries[0]?.[0]).toBe('js');
    expect(gaEntries[0]?.[1]).toBeInstanceOf(Date);
    expect(gaEntries[1]).toEqual(['config', 'G-TEST12345']);
    expect(gaEntries[2]).toEqual([
      'event',
      'view_item',
      { content_name: 'Turma Básico 1' },
    ]);
    expect(gaEntries[3]).toEqual([
      'event',
      'contact',
      { channel: 'whatsapp' },
    ]);

    expect(win.fbq?.queue).toHaveLength(4);
    const fbqEntries = win.fbq!.queue!.map((entry) =>
      Array.from(entry as ArrayLike<unknown>)
    );
    expect(fbqEntries[0]).toEqual(['init', '123456789']);
    expect(fbqEntries[1]).toEqual(['track', 'PageView']);
    expect(fbqEntries[2]).toEqual([
      'track',
      'ViewContent',
      { content_name: 'Turma Básico 1' },
    ]);
    expect(fbqEntries[3]).toEqual([
      'track',
      'Contact',
      { channel: 'whatsapp' },
    ]);
  });

  it('defers conversion event until consent is accepted on the page and fires once without double-firing', () => {
    vi.stubEnv('NEXT_PUBLIC_GA4_ID', 'G-TEST12345');
    vi.stubEnv('NEXT_PUBLIC_META_PIXEL_ID', '123456789');

    const bus = new EventTarget();
    vi.stubGlobal('window', {
      localStorage: localStorageMock,
      sessionStorage: sessionStorageMock,
      addEventListener: bus.addEventListener.bind(bus),
      removeEventListener: bus.removeEventListener.bind(bus),
      dispatchEvent: bus.dispatchEvent.bind(bus),
    });

    const firedRef = { current: false };
    const cleanup = runWithAnalyticsConsent(
      () => trackEvent('Lead', { content_name: 'desafio_5_dias' }),
      firedRef
    );

    const win = globalThis.window as Window;
    expect(firedRef.current).toBe(false);
    expect(win.dataLayer).toBeUndefined();
    expect(win.fbq).toBeUndefined();

    // Rejecting consent must not fire the deferred event
    setAnalyticsConsent('rejected');
    expect(firedRef.current).toBe(false);
    expect(win.dataLayer).toBeUndefined();

    // Accepting consent later on the same page immediately initializes queues & fires
    setAnalyticsConsent('accepted');
    expect(firedRef.current).toBe(true);
    expect(win.dataLayer).toHaveLength(3);
    expect(Array.from(win.dataLayer![2] as ArrayLike<unknown>)).toEqual([
      'event',
      'generate_lead',
      { content_name: 'desafio_5_dias' },
    ]);
    expect(win.fbq?.queue).toHaveLength(3);
    expect(Array.from(win.fbq!.queue![2] as ArrayLike<unknown>)).toEqual([
      'track',
      'Lead',
      { content_name: 'desafio_5_dias' },
    ]);

    // Subsequent consent events or re-invocations with firedRef.current=true do not double-fire
    setAnalyticsConsent('accepted');
    const cleanupSecond = runWithAnalyticsConsent(
      () => trackEvent('Lead', { content_name: 'desafio_5_dias' }),
      firedRef
    );
    expect(win.dataLayer).toHaveLength(3);
    expect(win.fbq?.queue).toHaveLength(3);

    cleanup();
    cleanupSecond();
  });

  it('defers welcome purchase until consent is accepted and cleans up listener on unmount', () => {
    vi.stubEnv('NEXT_PUBLIC_GA4_ID', 'G-TEST12345');

    const bus = new EventTarget();
    vi.stubGlobal('window', {
      localStorage: localStorageMock,
      sessionStorage: sessionStorageMock,
      addEventListener: bus.addEventListener.bind(bus),
      removeEventListener: bus.removeEventListener.bind(bus),
      dispatchEvent: bus.dispatchEvent.bind(bus),
    });

    const firedUnmountedRef = { current: false };
    const cleanupUnmounted = runWithAnalyticsConsent(
      () =>
        trackWelcomePurchase(
          new URLSearchParams('transaction_id=kw-unmount&value=1182'),
          1182
        ),
      firedUnmountedRef
    );
    cleanupUnmounted();

    const firedActiveRef = { current: false };
    const cleanupActive = runWithAnalyticsConsent(
      () =>
        trackWelcomePurchase(
          new URLSearchParams('transaction_id=kw-defer&value=1182'),
          1182
        ),
      firedActiveRef
    );

    setAnalyticsConsent('accepted');
    expect(firedUnmountedRef.current).toBe(false);
    expect(firedActiveRef.current).toBe(true);
    expect(
      sessionStorageMock.getItem(`${PURCHASE_GUARD_PREFIX}kw-unmount`)
    ).toBeNull();
    expect(
      sessionStorageMock.getItem(`${PURCHASE_GUARD_PREFIX}kw-defer`)
    ).toBe('1');

    cleanupActive();
  });
});
