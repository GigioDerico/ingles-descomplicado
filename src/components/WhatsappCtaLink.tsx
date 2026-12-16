'use client';

import type { CSSProperties } from 'react';
import { trackEvent } from '@/lib/analytics';

export interface WhatsappCtaLinkProps {
  href: string;
  label: string;
  contentName: string;
  className?: string;
  style?: CSSProperties;
}

/**
 * WhatsApp CTA link that fires a `Contact` tracking event on click and
 * renders nothing when no URL is configured.
 */
export function WhatsappCtaLink({
  href,
  label,
  contentName,
  className = 'btn wa',
  style,
}: WhatsappCtaLinkProps) {
  const trimmedHref = href.trim();
  if (!trimmedHref) {
    return null;
  }

  return (
    <a
      className={className}
      href={trimmedHref}
      target="_blank"
      rel="noopener noreferrer"
      style={style}
      onClick={() => trackEvent('Contact', { content_name: contentName })}
    >
      <i aria-hidden="true" />
      {label}
    </a>
  );
}
