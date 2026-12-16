'use client';

import Link from 'next/link';
import type { CSSProperties } from 'react';
import { launchConfig } from '@/config/launch';
import { trackEvent } from '@/lib/analytics';

export interface WhatsappCtaLinkProps {
  href: string;
  label: string;
  contentName: string;
  style?: CSSProperties;
}

/**
 * WhatsApp support button that fires a `Contact` tracking event on click and
 * renders nothing when no URL is configured.
 */
export function WhatsappCtaLink({
  href,
  label,
  contentName,
  style,
}: WhatsappCtaLinkProps) {
  const trimmedHref = href.trim();
  if (!trimmedHref) {
    return null;
  }

  return (
    <a
      className="btn wa"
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

export interface EnrollmentOfferCtasProps {
  isPreLaunch: boolean;
  kiwifyCheckoutUrl: string;
  supportWhatsapp: string;
}

/**
 * Renders either the pre-launch challenge redirect notice or the live Kiwify
 * checkout CTA (with safe fallback) plus optional WhatsApp support button.
 */
export function EnrollmentOfferCtas({
  isPreLaunch,
  kiwifyCheckoutUrl,
  supportWhatsapp,
}: EnrollmentOfferCtasProps) {
  const trimmedCheckout = kiwifyCheckoutUrl.trim();
  const trimmedSupport = supportWhatsapp.trim();

  return (
    <>
      {isPreLaunch ? (
        <>
          <p
            style={{
              fontSize: 14,
              fontWeight: 700,
              color: 'var(--navy)',
              background: '#FFF4D1',
              border: '2px solid var(--navy)',
              borderRadius: 12,
              padding: '12px 14px',
              margin: '0 0 14px',
            }}
          >
            As matrículas abrem em 29 de janeiro, às 20h, ao final do desafio.
          </p>
          <Link className="btn" href="/" style={{ width: '100%' }}>
            Participar do desafio gratuito
          </Link>
        </>
      ) : trimmedCheckout ? (
        <>
          <a
            className="btn"
            href={trimmedCheckout}
            target="_blank"
            rel="noopener noreferrer"
            style={{ width: '100%' }}
            onClick={() =>
              trackEvent('InitiateCheckout', {
                value: launchConfig.offer.priceNumeric,
                currency: 'BRL',
              })
            }
          >
            Garantir minha vaga
          </a>
          <p
            style={{
              fontSize: 13,
              color: 'var(--gray)',
              margin: '10px 0 0',
              textAlign: 'center',
            }}
          >
            Pagamento seguro pela Kiwify.
          </p>
        </>
      ) : (
        <p
          style={{
            fontSize: 14,
            fontWeight: 700,
            color: 'var(--navy)',
            background: '#FFF4D1',
            border: '2px solid var(--navy)',
            borderRadius: 12,
            padding: '12px 14px',
            margin: 0,
          }}
        >
          Link de matrícula disponível em breve pelo WhatsApp.
        </p>
      )}

      {trimmedSupport ? (
        <WhatsappCtaLink
          href={trimmedSupport}
          label="Prefiro tirar dúvidas no WhatsApp"
          contentName="matricula_whatsapp"
          style={{ width: '100%', marginTop: 14 }}
        />
      ) : null}
    </>
  );
}
