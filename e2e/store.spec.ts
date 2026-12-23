import { expect, test } from '@playwright/test';

// Fixture shaped like GET /api/products – the static export has no Worker in
// e2e, so the store API is mocked at the network level.
interface FixtureVariant {
  id: string;
  nameAr: string;
  nameEn: string;
  sku: string;
  priceCents: number;
  priceMyr: number;
  compareAtPriceCents: number | null;
  link: string;
  stockItemId: string;
  stockName: string;
  stockQuantity: number;
  availability: 'in_stock' | 'low_stock' | 'out_of_stock' | 'untracked';
  available: number;
  status: string;
}
interface FixtureProduct {
  id: string;
  slug: string;
  nameAr: string;
  nameEn: string;
  nameMs: string;
  descriptionAr: string;
  descriptionEn: string;
  descriptionMs: string;
  tags: string[];
  freeShipping: boolean;
  category: string;
  status: string;
  sortOrder: number;
  images: Array<{ url: string; altAr: string; altEn: string }>;
  ratingAverage: number | null;
  ratingCount: number;
  reviews: Array<{ rating: number; title: string; body: string; at: string }>;
  variants: FixtureVariant[];
}

const variant = (overrides: Partial<FixtureVariant> & { id: string }): FixtureVariant => ({
  nameAr: '',
  nameEn: '',
  sku: overrides.id,
  priceCents: 300,
  priceMyr: 3,
  compareAtPriceCents: null,
  link: 'https://buy.stripe.com/test_' + overrides.id,
  stockItemId: overrides.id,
  stockName: overrides.id,
  stockQuantity: 10,
  availability: 'in_stock',
  available: 10,
  status: 'active',
  ...overrides
});

const product = (overrides: Partial<FixtureProduct> & { id: string }): FixtureProduct => ({
  slug: overrides.id,
  nameAr: 'حليب الصويا',
  nameEn: 'Soy milk',
  nameMs: '',
  descriptionAr: 'حليب صويا طازج 100% نباتي، بدون مواد حافظة.',
  descriptionEn: 'Fresh soy milk.',
  descriptionMs: '',
  tags: [],
  freeShipping: false,
  category: 'food',
  status: 'active',
  sortOrder: 0,
  images: [],
  ratingAverage: null,
  ratingCount: 0,
  reviews: [],
  variants: [],
  ...overrides
});

const API_PRODUCTS = {
  products: [
    product({
      id: 'soya',
      category: 'food',
      variants: [
        variant({
          id: 'soya-250',
          nameAr: '250 مل',
          availability: 'out_of_stock',
          stockQuantity: 0,
          available: 0
        }),
        variant({ id: 'soya-500', nameAr: '500 مل', priceCents: 600, priceMyr: 6 })
      ]
    }),
    product({
      id: 'gift',
      slug: 'gift-box',
      nameAr: 'صندوق هدايا',
      nameEn: 'Gift box',
      category: 'souvenirs',
      tags: ['gift-ideas'],
      freeShipping: true,
      ratingAverage: 5,
      ratingCount: 2,
      reviews: [{ rating: 5, title: '', body: 'رائع', at: '' }],
      variants: [variant({ id: 'gift-1', nameAr: 'علبة', priceCents: 5000, priceMyr: 50 })]
    })
  ],
  total: 2,
  limit: 50,
  offset: 0,
  sort: 'default',
  facets: {
    categories: [
      { key: 'food', count: 1 },
      { key: 'souvenirs', count: 1 }
    ],
    tags: [{ key: 'gift-ideas', count: 1 }]
  },
  shipping: { my: 1000, intl: 3000, freeOver: 15000 }
};

test('the store supports category filters, sorting and stock states', async ({ page }) => {
  await page.route('**/api/products*', async (route) => {
    const url = new URL(route.request().url());
    const category = url.searchParams.get('category') || '';
    const tag = url.searchParams.get('tag') || '';
    const freeShipping = url.searchParams.get('freeShipping') === '1';
    const sort = url.searchParams.get('sort') || '';
    let products = API_PRODUCTS.products as FixtureProduct[];
    if (category) products = products.filter((p) => p.category === category);
    if (tag) products = products.filter((p) => p.tags.includes(tag));
    if (freeShipping) products = products.filter((p) => p.freeShipping);
    if (sort === 'price_asc') {
      products = [...products].sort((a, b) => a.variants[0].priceCents - b.variants[0].priceCents);
    }
    await route.fulfill({
      json: {
        ...API_PRODUCTS,
        products,
        total: products.length,
        sort: sort || 'default'
      }
    });
  });

  await page.goto('/ecommerce/');
  await expect(page.getByPlaceholder('ابحث عن منتج...')).toBeVisible();

  // Stock state from the API: the sold-out variant is disabled + badged.
  await expect(page.getByText('نفد المخزون')).toHaveCount(1);

  // Category facet filters the grid.
  await page.getByRole('button', { name: 'souvenirs (1)' }).click();
  await expect(page.getByText('صندوق هدايا – علبة')).toBeVisible();
  await expect(page.getByText('حليب الصويا – 250 مل')).toHaveCount(0);

  // Clear, then sort by price.
  await page.getByRole('button', { name: 'الكل', exact: true }).click();
  await page.getByRole('combobox', { name: 'الترتيب' }).selectOption('price_asc');
  await expect(page.locator('#products h3')).toHaveText([
    'حليب الصويا – 250 مل',
    'حليب الصويا – 500 مل',
    'صندوق هدايا – علبة'
  ]);

  // The shipping line comes from the API config.
  await expect(page.getByText(/مجانًا فوق/)).toBeVisible();

  // Free shipping: badge on the card and the filter.
  await expect(page.getByTestId('free-shipping-badge')).toHaveCount(1);
  await page.getByRole('checkbox', { name: 'شحن مجاني' }).check();
  await expect(page.locator('#products h3')).toHaveText(['صندوق هدايا – علبة']);
  await page.getByRole('checkbox', { name: 'شحن مجاني' }).uncheck();
  await expect(page.locator('#products h3')).toHaveCount(3);

  // Saved items: save one product, then switch the grid to saved only.
  await page.getByRole('button', { name: 'أضف إلى المفضلة' }).first().click();
  await page.getByTestId('wishlist-toggle').click();
  await expect(page.locator('#products h3')).toHaveText(['حليب الصويا – 250 مل']);
});
