import type { Metadata } from 'next';
import { Anton, Caveat, Figtree } from 'next/font/google';
import type { ReactNode } from 'react';
import { AnalyticsProvider } from '@/components/AnalyticsProvider';
import { CookieBanner } from '@/components/CookieBanner';
import { ReviewBar } from '@/components/ReviewBar';
import { UtmCapture } from '@/components/UtmCapture';
import { getDefaultRuntimeSettings, launchConfig } from '@/config/launch';
import { getRuntimeSettings } from '@/lib/runtime-settings';
import './globals.css';

const anton = Anton({
  weight: '400',
  subsets: ['latin'],
  variable: '--font-anton',
  display: 'swap',
});

const figtree = Figtree({
  weight: ['400', '500', '600', '700', '800'],
  subsets: ['latin'],
  variable: '--font-figtree',
  display: 'swap',
});

const caveat = Caveat({
  weight: ['600', '700'],
  subsets: ['latin'],
  variable: '--font-caveat',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: launchConfig.brand.siteTitle,
    template: `%s | ${launchConfig.brand.name}`,
  },
  description: launchConfig.brand.siteDescription,
  icons: {
    icon: [{ url: '/images/favicon-32.png', sizes: '32x32', type: 'image/png' }],
    apple: '/images/apple-touch-icon.png',
  },
  openGraph: {
    type: 'website',
    locale: 'pt_BR',
    siteName: launchConfig.brand.name,
    title: launchConfig.brand.siteTitle,
    description: launchConfig.brand.siteDescription,
  },
};

async function getSafeRuntimeSettings() {
  try {
    return await getRuntimeSettings();
  } catch {
    return getDefaultRuntimeSettings();
  }
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const runtime = await getSafeRuntimeSettings();

  return (
    <html
      lang="pt-BR"
      className={`${anton.variable} ${figtree.variable} ${caveat.variable}`}
    >
      <body suppressHydrationWarning>
        <ReviewBar show={runtime.showReviewBar} />
        <UtmCapture />
        <AnalyticsProvider />
        {children}
        <CookieBanner />
      </body>
    </html>
  );
}
