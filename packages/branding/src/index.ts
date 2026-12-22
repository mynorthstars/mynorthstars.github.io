// NorthStars Group brand definitions.
//
// The corporate hierarchy lives here, once:
//   NorthStars Group (parent)
//   ├── NorthStar Travel
//   ├── NorthStar eCommerce
//   └── NorthStar Ventures
//
// Colours come from the existing brand palette (see assets/js/tailwind-config.js
// in the legacy site); `accent` is the per-business highlight colour.

export type BusinessKey = 'travel' | 'ecommerce' | 'ventures';
export type BrandKey = 'group' | BusinessKey;

export interface Brand {
  key: BrandKey;
  /** English brand name, used in the header and tabs. */
  name: string;
  /** Arabic descriptor of the business. */
  descriptor: string;
  /** Short positioning line. */
  tagline: string;
  /** Route of the brand's home page. */
  href: string;
  /** Lucide icon name. */
  icon: string;
  /** Highlight colour (from the brand palette). */
  accent: string;
}

export const GROUP: Brand = {
  key: 'group',
  name: 'NorthStars Group',
  descriptor: 'الشركة الأم',
  tagline: 'TRAVEL · ECOMMERCE · VENTURES',
  href: '/group/',
  icon: 'landmark',
  accent: '#f7941d'
};

export const BUSINESSES: Record<BusinessKey, Brand> = {
  travel: {
    key: 'travel',
    name: 'NorthStar Travel',
    descriptor: 'السياحة والسفر',
    tagline: 'رحلات فاخرة حول العالم',
    href: '/',
    icon: 'plane',
    accent: '#29abe2'
  },
  ecommerce: {
    key: 'ecommerce',
    name: 'NorthStar eCommerce',
    descriptor: 'المتجر الإلكتروني',
    tagline: 'Yusof Product',
    href: '/ecommerce/',
    icon: 'shopping-bag',
    accent: '#146a8e'
  },
  ventures: {
    key: 'ventures',
    name: 'NorthStar Ventures',
    descriptor: 'الاستثمار والأعمال',
    tagline: 'Yusof Business Partnership',
    href: '/ventures/',
    icon: 'briefcase',
    // AA-contrast adjusted (matches --color-gold-600); the legacy #b86408 fails.
    accent: '#a85a07'
  }
};

/** Sibling order – NorthStar Travel is the default business. */
export const BUSINESS_ORDER: readonly BusinessKey[] = ['travel', 'ecommerce', 'ventures'];

export const DEFAULT_BUSINESS: BusinessKey = 'travel';

export function brandFor(key: BrandKey): Brand {
  return key === 'group' ? GROUP : BUSINESSES[key];
}

/**
 * The business a pathname belongs to. The URL is the source of truth for
 * the selected business; the group page and non-business pages belong to none.
 */
export function businessForPath(pathname: string): BusinessKey | null {
  const path = pathname.replace(/\/index\.html$/, '/');
  if (/^\/group(\.html)?(\/|$)/.test(path)) return null;
  const match = (['ecommerce', 'ventures'] as const).find(
    (key) => path === `/${key}` || path.startsWith(`/${key}/`)
  );
  if (match) return match;
  // Travel owns the home page; other pages (privacy, terms, guide…) belong to none.
  return path === '/' ? DEFAULT_BUSINESS : null;
}
