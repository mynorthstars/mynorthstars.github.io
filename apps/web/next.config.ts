import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // The whole site is static: it is exported to ./out and hosted on Cloudflare Pages.
  // Dynamic behaviour (payments, leads, analytics) stays in the Cloudflare Worker at /api/*.
  output: 'export',
  trailingSlash: true,
  images: {
    unoptimized: true
  },
  async redirects() {
    return [
      // Legacy URL redirects preserved after cutover
      { source: '/products.html', destination: '/ecommerce/', permanent: true },
      { source: '/partnership.html', destination: '/ventures/', permanent: true },
      { source: '/group.html', destination: '/group/', permanent: true },
      // Stripe return URL – keep working after cutover
      { source: '/booking-confirmed.html', destination: '/booking-confirmed/', permanent: true },
      // Legal pages keep legacy URLs working
      { source: '/privacy.html', destination: '/privacy/', permanent: true },
      { source: '/terms.html', destination: '/terms/', permanent: true },
      { source: '/travel-guide.html', destination: '/travel-guide/', permanent: true }
    ];
  },
  transpilePackages: [
    '@northstars/branding',
    '@northstars/i18n',
    '@northstars/travel-core',
    '@northstars/ui'
  ],
  experimental: {
    // Custom 404 document with a proper <html> root (multiple root layouts)
    globalNotFound: true
  }
};

export default nextConfig;
