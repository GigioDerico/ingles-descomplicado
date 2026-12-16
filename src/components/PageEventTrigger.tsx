'use client';

import { useEffect, useRef } from 'react';
import { trackEvent } from '@/lib/analytics';

export interface PageEventTriggerProps {
  eventName: string;
  params?: Record<string, unknown>;
}

/**
 * Fires a single analytics tracking event on mount (guarded against React
 * StrictMode double-invocation in development).
 */
export function PageEventTrigger({ eventName, params }: PageEventTriggerProps) {
  const firedRef = useRef(false);

  useEffect(() => {
    if (firedRef.current) {
      return;
    }
    firedRef.current = true;
    trackEvent(eventName, params);
  }, [eventName, params]);

  return null;
}
