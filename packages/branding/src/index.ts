// NorthStars by Alyafie Group brand definitions.
//
// The corporate hierarchy lives here, once:
//   NorthStars by Alyafie Group (parent)
//   ├── NorthStar Travel
//   ├── Al-Gharamah Medical Tourism
//   ├── NorthStar eCommerce
//   └── NorthStar Ventures
//
// Colours come from the brand palette; `accent` is the per-business highlight colour.

export type BusinessKey = 'travel' | 'medical' | 'ecommerce' | 'ventures';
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
  /** Public path of the brand's logo. */
  logo: string;
}

export const GROUP: Brand = {
  key: 'group',
  name: 'NorthStars by Alyafie Group',
  descriptor: 'الشركة الأم',
  tagline: 'TRAVEL · MEDICAL · ECOMMERCE · VENTURES',
  href: '/group/',
  icon: 'landmark',
  accent: '#f7941d',
  logo: '/brand/alyafie-group-mark.png'
};

// ---------- Email architecture ----------
//
// Each business owns its own mailboxes so staff only see mail for the
// business they belong to. The parent (group) keeps the shared inbox:
//
//   NorthStars by Alyafie Group   group@
//   NorthStar Travel   t.info@  t.sales@  t.contact@
//   Al-Gharamah Medical Tourism   m.info@  m.sales@  m.contact@
//   NorthStar eCommerce e.info@ e.sales@  e.contact@
//   NorthStar Ventures v.info@  v.sales@  v.contact@
//
// The old generic addresses (info@, sales@, contact@, travel@, ecommerce@,
// venture@) are retired.

export type EmailKind = 'info' | 'sales' | 'contact';

export interface BrandEmails {
  readonly info: string;
  readonly sales: string;
  readonly contact: string;
}

export const EMAIL_DOMAIN = 'northstars.my';

/** Shared inbox for group-level mail and automated reports. */
export const GROUP_EMAIL = 'group@northstars.my';

export const EMAILS: Record<BrandKey, BrandEmails> = {
  group: {
    info: GROUP_EMAIL,
    sales: GROUP_EMAIL,
    contact: 'contact@northstars.my'
  },
  travel: {
    info: 't.info@northstars.my',
    sales: 't.sales@northstars.my',
    contact: 't.contact@northstars.my'
  },
  medical: {
    info: 'm.info@northstars.my',
    sales: 'm.sales@northstars.my',
    contact: 'm.contact@northstars.my'
  },
  ecommerce: {
    info: 'e.info@northstars.my',
    sales: 'e.sales@northstars.my',
    contact: 'e.contact@northstars.my'
  },
  ventures: {
    info: 'v.info@northstars.my',
    sales: 'v.sales@northstars.my',
    contact: 'v.contact@northstars.my'
  }
};

/** The mailbox for a brand and purpose, e.g. emailFor('travel', 'sales'). */
export function emailFor(key: BrandKey, kind: EmailKind): string {
  return EMAILS[key][kind];
}

export const BUSINESSES: Record<BusinessKey, Brand> = {
  travel: {
    key: 'travel',
    name: 'NorthStar Travel',
    descriptor: 'السياحة والسفر',
    tagline: 'رحلات فاخرة حول العالم',
    href: '/',
    icon: 'plane',
    accent: '#29abe2',
    logo: '/brand/travel-mark.png'
  },
  medical: {
    key: 'medical',
    name: 'Al-Gharamah Medical Tourism',
    descriptor: 'السياحة العلاجية',
    tagline: 'علاج موثوق في ماليزيا',
    href: '/medical/',
    icon: 'stethoscope',
    accent: '#0f766e',
    logo: '/brand/medical-mark.png'
  },
  ecommerce: {
    key: 'ecommerce',
    name: 'NorthStar eCommerce',
    descriptor: 'المتجر الإلكتروني',
    tagline: 'Yusof Product',
    href: '/ecommerce/',
    icon: 'shopping-bag',
    accent: '#146a8e',
    logo: '/brand/ecommerce-mark.png'
  },
  ventures: {
    key: 'ventures',
    name: 'NorthStar Ventures',
    descriptor: 'الاستثمار والأعمال',
    tagline: 'Yusof Business Partnership',
    href: '/ventures/',
    icon: 'briefcase',
    // AA-contrast adjusted (matches --color-gold-600); the original #b86408 fails.
    accent: '#a85a07',
    logo: '/brand/venture-mark.png'
  }
};

/** Sibling order – NorthStar Travel is the default business. */
export const BUSINESS_ORDER: readonly BusinessKey[] = [
  'travel',
  'medical',
  'ecommerce',
  'ventures'
];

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
  const match = (['medical', 'ecommerce', 'ventures'] as const).find(
    (key) => path === `/${key}` || path.startsWith(`/${key}/`)
  );
  if (match) return match;
  // Travel owns the home page; other pages (privacy, terms, guide…) belong to none.
  return path === '/' ? DEFAULT_BUSINESS : null;
}
