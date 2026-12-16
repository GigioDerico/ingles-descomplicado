'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';

const REVIEW_PAGES = [
  { href: '/', label: '1. Inscrição no desafio' },
  { href: '/obrigado', label: '2. Obrigado' },
  { href: '/matricula', label: '3. Matrícula' },
  { href: '/boas-vindas', label: '4. Boas-vindas' },
  { href: '/encerrado', label: '5. Matrículas encerradas' },
  { href: '/links', label: 'Links da bio' },
  { href: '/privacidade', label: 'Privacidade' },
] as const;

export interface ReviewBarProps {
  show: boolean;
}

/**
 * Sticky review navigation bar shown only when showReviewBar is enabled.
 * Syncs --swh on documentElement so the sticky header stacks cleanly below it.
 */
export function ReviewBar({ show }: ReviewBarProps) {
  const pathname = usePathname();
  const barRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (!show || !barRef.current) {
      root.style.setProperty('--swh', '0px');
      return;
    }

    const element = barRef.current;
    const updateHeight = () => {
      root.style.setProperty('--swh', `${element.offsetHeight}px`);
    };

    updateHeight();

    if (typeof ResizeObserver === 'undefined') {
      return () => {
        root.style.setProperty('--swh', '0px');
      };
    }

    const observer = new ResizeObserver(updateHeight);
    observer.observe(element);

    return () => {
      observer.disconnect();
      root.style.setProperty('--swh', '0px');
    };
  }, [show]);

  if (!show) {
    return null;
  }

  return (
    <div className="switch" ref={barRef}>
      <div className="wrap">
        <p>Modo de revisão, com as 7 páginas. Escolha uma:</p>
        <nav aria-label="Páginas do lançamento">
          {REVIEW_PAGES.map((page) => (
            <Link
              key={page.href}
              href={page.href}
              aria-current={pathname === page.href ? 'page' : undefined}
            >
              {page.label}
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}
