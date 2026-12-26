import { expect, test, type Page } from '@playwright/test';

// Public-site admin mode: verified admins see editing controls, visitors never
// do, and the admin bar links go to the matching admin screen in every locale.

const ADMIN = {
  id: 'u1',
  email: 'boss@northstars.my',
  role: 'super_admin',
  permissions: []
};

const PRODUCT = {
  id: 'soya',
  slug: 'soya-milk',
  nameAr: 'حليب الصويا',
  nameEn: 'Soya Milk',
  nameMs: 'Susu Soya',
  descriptionAr: 'حليب صويا طبيعي',
  descriptionEn: 'Natural soy milk',
  descriptionMs: 'Susu soya semula jadi',
  tags: ['drinks'],
  freeShipping: true,
  storefront: 'northstar',
  sample: false,
  originCountry: 'MY',
  category: 'food',
  status: 'active',
  sortOrder: 0,
  images: [{ id: 'img-1', url: '/brand/logo.png', altAr: '', altEn: '' }],
  ratingAverage: null,
  ratingCount: 0,
  reviews: [],
  variants: [
    {
      id: 'soya-250',
      nameAr: '250 مل',
      nameEn: '250 ml',
      sku: 'soya-250',
      priceCents: 300,
      priceMyr: 3,
      compareAtPriceCents: null,
      link: '',
      stockItemId: null,
      availability: 'in_stock',
      available: 5,
      status: 'active'
    }
  ]
};

async function asAdmin(page: Page) {
  await page.addInitScript((user) => {
    // The session itself is an HttpOnly cookie; this is the UI cache hint.
    localStorage.setItem('ns_admin_user', JSON.stringify(user));
  }, ADMIN);
  await page.route('**/api/admin/auth/me', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ ok: true, user: ADMIN })
    })
  );
}

test('visitors never see admin controls', async ({ page }) => {
  await page.goto('/ecommerce/');
  await expect(page.getByTestId('site-admin-bar')).toHaveCount(0);

  await page.goto('/products/soya-milk/');
  await expect(page.getByTestId('product-admin-controls')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /تعديل المنتج|Modify product/ })).toHaveCount(0);
});

test('admin bar edit links match the current page in every locale', async ({ page }) => {
  await asAdmin(page);
  const bar = page.getByTestId('site-admin-bar');

  await page.goto('/ventures/');
  await expect(bar).toBeVisible();
  await expect(bar.getByRole('link', { name: /تعديل محتوى الاستثمار/ })).toHaveAttribute(
    'href',
    '/admin/ecommerce/#site-settings'
  );

  await page.goto('/en/ecommerce/');
  await expect(bar.getByRole('link', { name: /Edit products/ })).toHaveAttribute(
    'href',
    '/admin/products/'
  );

  // The home page has no direct content editor – no dead-end button.
  await page.goto('/');
  await expect(bar).toBeVisible();
  await expect(
    bar.getByRole('link', { name: /تعديل المنتجات|Edit products|تعديل محتوى الاستثمار/ })
  ).toHaveCount(0);

  // Share sheet opens from the bar.
  await bar.getByRole('button', { name: /مشاركة/ }).click();
  await expect(bar.getByText('مشاركة الصفحة')).toBeVisible();
});

test('an admin edits a product inline from the public product page', async ({ page }) => {
  await asAdmin(page);
  await page.route('**/api/products/soya-milk*', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ products: [PRODUCT] })
    })
  );

  let saved: Record<string, unknown> | null = null;
  await page.route('**/api/admin/products/soya', async (route) => {
    if (route.request().method() === 'PUT') {
      saved = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true })
      });
      return;
    }
    await route.continue();
  });

  await page.goto('/products/soya-milk/');
  const controls = page.getByTestId('product-admin-controls');
  await expect(controls).toBeVisible();

  await controls.getByRole('button', { name: /تعديل المنتج/ }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('heading', { name: 'تعديل المنتج' })).toBeVisible();

  await dialog.locator('#spe-name-en').fill('Soya Milk Plus');
  await dialog.getByRole('button', { name: 'حفظ التعديلات' }).click();
  await expect.poll(() => saved?.nameEn).toBe('Soya Milk Plus');
  await expect(dialog.getByText('تم حفظ المنتج')).toBeVisible();
});

test('Edit page turns on visual editing and saves a text block', async ({ page }) => {
  await asAdmin(page);
  await page.route(
    (url) => url.pathname === '/api/content',
    (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ overrides: {} })
      })
  );
  let saved: Record<string, unknown> | null = null;
  await page.route(
    (url) => url.pathname === '/api/admin/content',
    async (route) => {
      if (route.request().method() === 'PUT') {
        saved = route.request().postDataJSON();
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ ok: true })
        });
        return;
      }
      await route.continue();
    }
  );

  await page.goto('/ventures/');
  const bar = page.getByTestId('site-admin-bar');
  await expect(bar).toBeVisible();
  await bar.getByRole('button', { name: /تحرير الصفحة/ }).click();
  await expect(page.locator('html')).toHaveClass(/content-edit-active/);

  const heading = page.locator('main h1').first();
  await heading.click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await dialog.locator('#page-content-text').fill('عنوان تجريبي من الموقع');
  await dialog.getByRole('button', { name: 'حفظ' }).click();

  await expect.poll(() => saved?.value).toBe('عنوان تجريبي من الموقع');
  await expect.poll(() => saved?.scope).toBe('/ventures');
  expect(String(saved?.selector)).toMatch(/^t:\d+$/);
  await expect(heading).toHaveText('عنوان تجريبي من الموقع');
});

test('saved page overrides are shown to visitors', async ({ page }) => {
  await page.route(
    (url) => url.pathname === '/api/content',
    (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ overrides: { 't:0': 'VISITOR OVERRIDE TEXT' } })
      })
  );
  await page.goto('/ventures/');
  await expect(page.getByText('VISITOR OVERRIDE TEXT')).toBeVisible();
});

test('an admin can replace a photo through the visual editor', async ({ page }) => {
  await asAdmin(page);
  await page.route(
    (url) => url.pathname === '/api/content',
    (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ overrides: {} })
      })
  );
  let saved: Record<string, unknown> | null = null;
  await page.route(
    (url) => url.pathname === '/api/admin/content',
    async (route) => {
      if (route.request().method() === 'PUT') {
        saved = route.request().postDataJSON();
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ ok: true })
        });
        return;
      }
      await route.continue();
    }
  );

  await page.goto('/');
  const bar = page.getByTestId('site-admin-bar');
  await expect(bar).toBeVisible();
  await bar.getByRole('button', { name: /تحرير الصفحة/ }).click();

  const photo = page.locator('main img').first();
  await expect(photo).toBeVisible();
  await photo.click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await dialog.locator('#page-content-image-url').fill('/brand/logo.png');
  await dialog.getByRole('button', { name: 'حفظ' }).click();

  await expect.poll(() => saved?.kind).toBe('image');
  expect(String(saved?.selector)).toMatch(/^i:\d+$/);
  await expect.poll(() => saved?.value).toBe('/brand/logo.png');
});
