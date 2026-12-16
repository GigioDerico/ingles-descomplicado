'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { persistUtmsFromSearch } from '@/lib/analytics';

/**
 * Captures UTM parameters on initial load and client-side navigations
 * without wiping previously stored session UTMs when a URL lacks query params.
 */
export function UtmCapture() {
  const pathname = usePathname();

  useEffect(() => {
    persistUtmsFromSearch(window.location.search);
  }, [pathname]);

  return null;
}
