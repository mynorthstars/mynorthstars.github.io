import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // The whole site is static: it is exported to ./out and hosted on Cloudflare Pages.
  // Dynamic behaviour (payments, leads, analytics) stays in the Cloudflare Worker at /api/*.
  output: 'export',
  trailingSlash: true,
  images: {
    unoptimized: true
  },
  transpilePackages: [
    '@northstars/branding',
    '@northstars/i18n',
    '@northstars/travel-core',
    '@northstars/ui'
  ]
};

export default nextConfig;
