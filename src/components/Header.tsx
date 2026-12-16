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
          Inglês <span>Descomplicado</span>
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
