import type { Metadata } from 'next';
import { Anton, Caveat, Figtree } from 'next/font/google';
import type { ReactNode } from 'react';
import { launchConfig } from '@/config/launch';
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
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      className={`${anton.variable} ${figtree.variable} ${caveat.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
