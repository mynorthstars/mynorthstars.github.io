import type { Metadata } from 'next';
import { Cairo, Manrope, Sora, Tajawal } from 'next/font/google';
import type { ReactNode } from 'react';

import '@/app/globals.css';

import { ChinChaoChat } from '@/components/chin-chao/chin-chao-chat';

import { ErrorBeacon } from './error-beacon';

// Site-wide typography: Sora for display/headings, Manrope for body/UI text.
// Both are Latin-only, so Arabic glyphs fall back to Cairo (display) and
// Tajawal (body) – the full stacks live in the `@theme` block of globals.css.
const sora = Sora({
  subsets: ['latin'],
  variable: '--font-sora',
  display: 'swap'
});

const manrope = Manrope({
  subsets: ['latin'],
  variable: '--font-manrope',
  display: 'swap'
});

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

/** Font variable class names – shared by every root layout (Ar/En/Ms/Admin). */
export const fontClassName = `${sora.variable} ${manrope.variable} ${cairo.variable} ${tajawal.variable}`;

export const rootMetadata: Metadata = {
  metadataBase: new URL('https://northstars.my'),
  title: { default: 'NorthStars by Alyafie Group', template: '%s · NorthStars by Alyafie Group' },
  description:
    'NorthStars by Alyafie Group – the parent company of NorthStar Travel, NorthStar eCommerce and NorthStar Ventures.'
};

/**
 * Web Analytics is injected automatically by Cloudflare (auto-install is on
 * for the northstars.my zone), so no manual beacon or token is added here –
 * pasting a second snippet would double-count page views.
 */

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
    <html lang={lang} dir={dir} className={fontClassName}>
      <body className="bg-sand-50 font-body text-ink antialiased">
        <ErrorBeacon />
        {children}
        <ChinChaoChat />
      </body>
    </html>
  );
}
