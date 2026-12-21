import type { Metadata } from 'next';
import { Cairo, Tajawal } from 'next/font/google';
import type { ReactNode } from 'react';

import '@/app/globals.css';

import { ErrorBeacon } from './error-beacon';

const cairo = Cairo({
  subsets: ['arabic', 'latin'],
  variable: '--font-cairo',
  display: 'swap'
});

const tajawal = Tajawal({
  subsets: ['arabic', 'latin'],
  weight: ['300', '400', '500', '700'],
  variable: '--font-tajawal',
  display: 'swap'
});

export const rootMetadata: Metadata = {
  title: { default: 'NorthStars Group', template: '%s · NorthStars Group' },
  description:
    'NorthStars Group – the parent company of NorthStar Travel, NorthStar eCommerce and NorthStar Ventures.'
};

/**
 * The document element for one root layout. Every locale group has its own
 * root layout, so lang/dir are correct in the exported HTML itself.
 */
export function RootDocument({
  lang,
  dir,
  children
}: {
  lang: string;
  dir: 'rtl' | 'ltr';
  children: ReactNode;
}) {
  return (
    <html lang={lang} dir={dir} className={`${cairo.variable} ${tajawal.variable}`}>
      <body className="bg-sand-50 font-body text-ink antialiased">
        <ErrorBeacon />
        {children}
      </body>
    </html>
  );
}
