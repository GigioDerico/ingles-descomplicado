'use client';

import Link from 'next/link';
import {
  WhatsappCtaLink,
  type WhatsappCtaLinkProps,
} from '@/components/WhatsappCtaLink';
import { launchConfig } from '@/config/launch';
import { trackEvent } from '@/lib/analytics';

export { WhatsappCtaLink, type WhatsappCtaLinkProps };

export interface EnrollmentOfferCtasProps {
  isPreLaunch: boolean;
  kiwifyCheckoutUrl: string;
  supportWhatsapp: string;
  priceNumeric?: number;
}

/**
 * Renders either the pre-launch challenge redirect notice or the live Kiwify
 * checkout CTA (with safe fallback) plus optional WhatsApp support button.
 */
export function EnrollmentOfferCtas({
  isPreLaunch,
  kiwifyCheckoutUrl,
  supportWhatsapp,
  priceNumeric = launchConfig.offer.priceNumeric,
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
                value: priceNumeric,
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
