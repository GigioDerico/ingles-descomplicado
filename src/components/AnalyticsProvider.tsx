'use client';

import Script from 'next/script';
import { useEffect, useState } from 'react';
import { CONSENT_CHANGE_EVENT, hasAnalyticsConsent } from '@/lib/analytics';

const META_PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID?.trim() ?? '';
const GA4_ID = process.env.NEXT_PUBLIC_GA4_ID?.trim() ?? '';

/**
 * Lazily injects Meta Pixel and GA4 scripts only after explicit cookie consent.
 */
export function AnalyticsProvider() {
  const [hasConsent, setHasConsent] = useState(false);

  useEffect(() => {
    const syncConsent = () => {
      setHasConsent(hasAnalyticsConsent());
    };

    syncConsent();
    window.addEventListener(CONSENT_CHANGE_EVENT, syncConsent);
    return () => {
      window.removeEventListener(CONSENT_CHANGE_EVENT, syncConsent);
    };
  }, []);

  if (!hasConsent) {
    return null;
  }

  return (
    <>
      {META_PIXEL_ID ? (
        <>
          <Script
            src="https://connect.facebook.net/en_US/fbevents.js"
            strategy="afterInteractive"
          />
          <Script id="meta-pixel" strategy="afterInteractive">
            {`if(!window.fbq){var n=window.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!window._fbq)window._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];}window.fbq('init',${JSON.stringify(META_PIXEL_ID)});window.fbq('track','PageView');`}
          </Script>
        </>
      ) : null}

      {GA4_ID ? (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA4_ID)}`}
            strategy="afterInteractive"
          />
          <Script id="ga4-init" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config',${JSON.stringify(GA4_ID)});`}
          </Script>
        </>
      ) : null}
    </>
  );
}
