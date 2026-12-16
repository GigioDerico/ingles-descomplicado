'use client';

import Script from 'next/script';
import { useEffect, useState } from 'react';
import {
  CONSENT_CHANGE_EVENT,
  ensureAnalyticsQueues,
  hasAnalyticsConsent,
} from '@/lib/analytics';

const META_PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID?.trim() ?? '';
const GA4_ID = process.env.NEXT_PUBLIC_GA4_ID?.trim() ?? '';
const GTM_ID = process.env.NEXT_PUBLIC_GTM_ID?.trim() || 'GTM-P99L5VNV';

/**
 * Lazily injects Meta Pixel and GA4 scripts only after explicit cookie consent.
 */
export function AnalyticsProvider() {
  const [hasConsent, setHasConsent] = useState(false);

  useEffect(() => {
    const syncConsent = () => {
      const granted = hasAnalyticsConsent();
      if (granted) {
        ensureAnalyticsQueues();
      }
      setHasConsent(granted);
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
        <Script id="meta-pixel" strategy="afterInteractive">
          {`!function(f,b,e,v,n,t,s){if(!f.fbq){n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];}if(!f.__idMetaInitialized){f.fbq('init',${JSON.stringify(META_PIXEL_ID)});f.fbq('track','PageView');f.__idMetaInitialized=!0;}if(!b.getElementById('id-meta-pixel-sdk')){t=b.createElement(e);t.id='id-meta-pixel-sdk';t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s);}}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');`}
        </Script>
      ) : null}

      {GTM_ID ? (
        <>
          <Script id="gtm-init" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];if(typeof window.gtag!=='function'){window.gtag=function(){window.dataLayer.push(arguments);};}if(!window.__idGa4Configured){window.gtag('js',new Date());window.__idGa4Configured=!0;}`}
          </Script>
          <Script
            src={`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(GTM_ID)}`}
            strategy="afterInteractive"
          />
        </>
      ) : null}

      {GA4_ID ? (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA4_ID)}`}
            strategy="afterInteractive"
          />
          <Script id="ga4-init" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];if(typeof window.gtag!=='function'){window.gtag=function(){window.dataLayer.push(arguments);};}if(!window.__idGa4Configured){window.gtag('js',new Date());window.gtag('config',${JSON.stringify(GA4_ID)});window.__idGa4Configured=!0;}`}
          </Script>
        </>
      ) : null}
    </>
  );
}
