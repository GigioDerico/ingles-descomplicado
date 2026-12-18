import Link from 'next/link';

export interface HeaderProps {
  ctaLabel?: string;
  ctaHref?: string;
  logoHref?: string;
}

/**
 * Sticky site header with brand logo and optional primary action link.
 */
export function Header({
  ctaLabel,
  ctaHref,
  logoHref = '/',
}: HeaderProps) {
  const isAnchorOrExternal =
    typeof ctaHref === 'string' &&
    (ctaHref.startsWith('#') || /^https?:\/\//i.test(ctaHref));

  return (
    <header>
      <div className="wrap">
        <Link className="logo" href={logoHref}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/logo-cabecalho.svg"
            alt="Inglês Descomplicado"
            height={48}
            style={{ display: 'block', height: 48, width: 'auto' }}
          />
        </Link>
        {ctaLabel && ctaHref ? (
          isAnchorOrExternal ? (
            <a className="btn" href={ctaHref}>
              {ctaLabel}
            </a>
          ) : (
            <Link className="btn" href={ctaHref}>
              {ctaLabel}
            </Link>
          )
        ) : null}
      </div>
    </header>
  );
}
