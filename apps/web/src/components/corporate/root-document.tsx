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

/** Font variable class names – shared by every root layout (Ar/En/Ms/Admin). */
export const fontClassName = `${cairo.variable} ${tajawal.variable}`;

export const rootMetadata: Metadata = {
  metadataBase: new URL('https://northstars.my'),
  title: { default: 'NorthStars Group', template: '%s · NorthStars Group' },
  description:
    'NorthStars Group – the parent company of NorthStar Travel, NorthStar eCommerce and NorthStar Ventures.'
};

/**
 * Cloudflare Web Analytics beacon. Token must be set via
 * NEXT_PUBLIC_CF_WEB_ANALYTICS_TOKEN or configured in Cloudflare dashboard.
 * Cookie-free, privacy-friendly analytics at zero cost.
 */
const WEB_ANALYTICS_TOKEN = process.env.NEXT_PUBLIC_CF_WEB_ANALYTICS_TOKEN || '';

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
        {WEB_ANALYTICS_TOKEN && (
          <script
            defer
            src="https://static.cloudflareinsights.com/beacon.min.js"
            data-cf-beacon={`{"token": "${WEB_ANALYTICS_TOKEN}"}`}
          />
        )}
      </body>
    </html>
  );
}
