import Link from 'next/link';
import { launchConfig } from '@/config/launch';

export interface FooterProps {
  linkHref?: string;
  linkLabel?: string;
  teacherName?: string;
}

/**
 * Global site footer with brand copyright and navigation link.
 */
export function Footer({
  linkHref = '/privacidade',
  linkLabel = 'Política de privacidade',
  teacherName,
}: FooterProps) {
  const copyrightText = teacherName
    ? `© 2027 ${launchConfig.brand.name} · ${teacherName}`
    : launchConfig.brand.copyright;

  return (
    <footer>
      <div className="wrap">
        <span>{copyrightText}</span>
        <span>
          <Link href={linkHref}>{linkLabel}</Link>
        </span>
      </div>
    </footer>
  );
}
