import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import '@/app/globals.css';

import { fontClassName } from '@/components/corporate/root-document';

import { StaffPwa } from '@/components/admin/staff-pwa';

export const metadata: Metadata = {
  title: 'Northstar Admin',
  description: 'NorthStar Travel administration panel',
  robots: { index: false, follow: false },
  // Staff app PWA – scoped to /admin/ only, never the public website.
  manifest: '/staff-manifest.webmanifest'
};

/**
 * Admin shell layout. Wraps all /admin/* pages.
 * Authentication state is managed client-side via session token in localStorage.
 * The layout itself is public; individual pages guard their own data.
 */
export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className={fontClassName}>
      <body className="bg-sand-50 text-ink font-body antialiased min-h-screen">
        <StaffPwa />
        {children}
      </body>
    </html>
  );
}
