'use client';

import { useSearchParams } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { launchConfig } from '@/config/launch';
import { trackWelcomePurchase } from '@/lib/analytics';

/**
 * Triggers the session-guarded GA4 `purchase` event once on mount when
 * analytics consent has been granted.
 */
export function WelcomePurchaseTracker() {
  const searchParams = useSearchParams();
  const firedRef = useRef(false);

  useEffect(() => {
    if (firedRef.current) {
      return;
    }
    firedRef.current = true;
    trackWelcomePurchase(searchParams, launchConfig.offer.priceNumeric);
  }, [searchParams]);

  return null;
}
