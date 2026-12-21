import type { Metadata } from 'next';
import { Cairo, Tajawal } from 'next/font/google';
import type { ReactNode } from 'react';

import './globals.css';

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

export const metadata: Metadata = {
  title: { default: 'NorthStars Group', template: '%s · NorthStars Group' },
  description:
    'NorthStars Group – the parent company of NorthStar Travel, NorthStar eCommerce and NorthStar Ventures.'
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className={`${cairo.variable} ${tajawal.variable}`}>
      <body className="bg-sand-50 font-body text-ink antialiased">{children}</body>
    </html>
  );
}
