'use client';

import { useSearchParams } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { launchConfig } from '@/config/launch';
import { runWithAnalyticsConsent, trackWelcomePurchase } from '@/lib/analytics';

/**
 * Triggers the session-guarded GA4 `purchase` event once on mount or as soon
 * as analytics consent is granted on the page.
 */
export function WelcomePurchaseTracker({
  defaultPriceNumeric = launchConfig.offer.priceNumeric,
}: {
  defaultPriceNumeric?: number;
}) {
  const searchParams = useSearchParams();
  const firedRef = useRef(false);

  useEffect(() => {
    return runWithAnalyticsConsent(
      () => trackWelcomePurchase(searchParams, defaultPriceNumeric),
      firedRef
    );
  }, [searchParams, defaultPriceNumeric]);

  return null;
}
