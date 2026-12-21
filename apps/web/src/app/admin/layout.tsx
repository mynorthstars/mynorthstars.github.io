import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'Northstar Admin',
  description: 'NorthStar Travel administration panel',
  robots: { index: false, follow: false }
};

/**
 * Admin shell layout. Wraps all /admin/* pages.
 * Authentication state is managed client-side via session token in localStorage.
 * The layout itself is public; individual pages guard their own data.
 */
export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800&family=Tajawal:wght@300;400;500;700&display=swap"
          rel="stylesheet"
          crossOrigin=""
        />
      </head>
      <body className="bg-sand-50 text-ink font-body antialiased min-h-screen">
        {children}
      </body>
    </html>
  );
}
