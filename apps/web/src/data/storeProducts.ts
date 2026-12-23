// NorthStar eCommerce product catalogue – the build-time fallback snapshot.
//
// D1 is the source of truth at runtime: the storefront reads GET /api/products
// and only falls back to this list when the API is unreachable. Ids must match
// the Stripe metadata ids (stripe-packages.json) and the stock item ids.
// Regenerate with: node scripts/generate-catalogue.mjs

export interface StoreProduct {
  id: string;
  /** URL-safe product family slug (detail pages use it once D3 lands). */
  slug: string;
  /** Arabic display name. */
  name: string;
  /** English display name. */
  nameEn: string;
  /** Malay display name (falls back to English when empty). */
  nameMs: string;
  category: string;
  tags: string[];
  freeShipping: boolean;
  priceMyr: number;
  /** Stripe payment link. */
  link: string;
  summary: string;
  summaryEn: string;
  summaryMs: string;
}

export const STORE_PRODUCTS: readonly StoreProduct[] = [
  {
    id: 'soya-250',
    slug: 'soya-milk',
    name: 'حليب الصويا – 250 مل',
    nameEn: 'Soy milk – 250 ml',
    nameMs: 'Susu soya – 250 ml',
    category: 'food',
    tags: [],
    freeShipping: false,
    priceMyr: 3,
    link: 'https://buy.stripe.com/6oU4gBcv70RvfoAb6wcjS0K',
    summary: 'حليب صويا طازج 100% نباتي، بدون مواد حافظة.',
    summaryEn: 'Fresh 100% plant-based soy milk, no preservatives.',
    summaryMs: 'Susu soya segar 100% berasaskan tumbuhan, tanpa bahan pengawet.'
  },
  {
    id: 'soya-500',
    slug: 'soya-milk',
    name: 'حليب الصويا – 500 مل',
    nameEn: 'Soy milk – 500 ml',
    nameMs: 'Susu soya – 500 ml',
    category: 'food',
    tags: [],
    freeShipping: false,
    priceMyr: 6,
    link: 'https://buy.stripe.com/4gM00ldzbdEhfoA2A0cjS0L',
    summary: 'حليب صويا طازج 100% نباتي، بدون مواد حافظة.',
    summaryEn: 'Fresh 100% plant-based soy milk, no preservatives.',
    summaryMs: 'Susu soya segar 100% berasaskan tumbuhan, tanpa bahan pengawet.'
  },
  {
    id: 'soya-1000',
    slug: 'soya-milk',
    name: 'حليب الصويا – 1 لتر',
    nameEn: 'Soy milk – 1 litre',
    nameMs: 'Susu soya – 1 liter',
    category: 'food',
    tags: [],
    freeShipping: false,
    priceMyr: 12,
    link: 'https://buy.stripe.com/6oU00l7aNbw94JW8YocjS0M',
    summary: 'حليب صويا طازج 100% نباتي، بدون مواد حافظة.',
    summaryEn: 'Fresh 100% plant-based soy milk, no preservatives.',
    summaryMs: 'Susu soya segar 100% berasaskan tumbuhan, tanpa bahan pengawet.'
  }
];

/** One line per product for the assistant's system prompt. */
export function storeProductsPrompt(locale: 'ar' | 'en' = 'ar'): string {
  return STORE_PRODUCTS.map((p) =>
    locale === 'ar'
      ? `- ${p.name} | ${p.priceMyr} RM | ${p.link}`
      : `- ${p.nameEn} | ${p.priceMyr} RM | ${p.link}`
  ).join('\n');
}

/** "Soy milk – 250 ml (3 RM), …" for prompt examples. */
export function storeProductsShort(locale: 'ar' | 'en' = 'ar'): string {
  const separator = locale === 'ar' ? '، ' : ', ';
  return STORE_PRODUCTS.map((p) =>
    locale === 'ar' ? `${p.name} (${p.priceMyr} RM)` : `${p.nameEn} (${p.priceMyr} RM)`
  ).join(separator);
}

/** One bullet line per product, e.g. "• Soy milk – 250 ml: 3 RM". */
export function storeProductsLines(locale: 'ar' | 'en' = 'ar'): string[] {
  return STORE_PRODUCTS.map((p) =>
    locale === 'ar' ? `• ${p.name}: ${p.priceMyr} RM` : `• ${p.nameEn}: ${p.priceMyr} RM`
  );
}

/** One-line pitch for the store range (from the first product's summary). */
export function storePitch(locale: 'ar' | 'en' = 'ar'): string {
  const first = STORE_PRODUCTS[0];
  if (!first) return '';
  return locale === 'ar' ? first.summary : first.summaryEn;
}

/**
 * Store products mentioned in a text. "soya"/"صويا" matches the whole soy range
 * so a vague "buy soya" still offers every size.
 */
export function findStoreProductsInText(text: string): StoreProduct[] {
  if (!text) return [];
  const haystack = text.toLowerCase();
  const named = STORE_PRODUCTS.filter(
    (p) =>
      haystack.includes(p.name.toLowerCase()) ||
      haystack.includes(p.nameEn.toLowerCase()) ||
      (p.nameMs && haystack.includes(p.nameMs.toLowerCase()))
  );
  if (named.length) return named;
  return /(soya|soy|صويا|susu)/i.test(text) ? [...STORE_PRODUCTS] : [];
}
