'use client';

import { useEffect, useRef } from 'react';
import { runWithAnalyticsConsent, trackEvent } from '@/lib/analytics';

export interface PageEventTriggerProps {
  eventName: string;
  params?: Record<string, unknown>;
}

/**
 * Fires a single analytics tracking event on mount (or as soon as cookie
 * consent is accepted on the page), guarded against duplicate invocation.
 */
export function PageEventTrigger({ eventName, params }: PageEventTriggerProps) {
  const firedRef = useRef(false);

  useEffect(() => {
    return runWithAnalyticsConsent(
      () => trackEvent(eventName, params),
      firedRef
    );
  }, [eventName, params]);

  return null;
}
