'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  CONSENT_CHANGE_EVENT,
  getAnalyticsConsent,
  setAnalyticsConsent,
} from '@/lib/analytics';
import styles from './CookieBanner.module.css';

/**
 * LGPD cookie consent banner that gates Meta Pixel and GA4 loading.
 */
export function CookieBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const syncVisibility = () => {
      setVisible(getAnalyticsConsent() === null);
    };

    syncVisibility();
    window.addEventListener(CONSENT_CHANGE_EVENT, syncVisibility);
    return () => {
      window.removeEventListener(CONSENT_CHANGE_EVENT, syncVisibility);
    };
  }, []);

  if (!visible) {
    return null;
  }

  const handleChoice = (choice: 'accepted' | 'rejected') => {
    setAnalyticsConsent(choice);
    setVisible(false);
  };

  return (
    <aside
      className={styles.banner}
      role="region"
      aria-label="Preferências de cookies"
    >
      <p className={styles.text}>
        Usamos cookies essenciais para o funcionamento do site e cookies de
        medição para avaliar páginas e anúncios.
        <Link className={styles.link} href="/privacidade">
          Política de privacidade
        </Link>
      </p>
      <div className={styles.actions}>
        <button
          type="button"
          className={styles.reject}
          onClick={() => handleChoice('rejected')}
        >
          Recusar cookies de medição
        </button>
        <button
          type="button"
          className={styles.accept}
          onClick={() => handleChoice('accepted')}
        >
          Aceitar
        </button>
      </div>
    </aside>
  );
}
