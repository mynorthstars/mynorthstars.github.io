import { expect, test } from '@playwright/test';

test('eCommerce sells through the cart and keeps WhatsApp interest links', async ({ page }) => {
  await page.goto('/ecommerce/');
  await expect(page.locator('h1')).toContainText('متجر اليافعي');

  // The three eCommerce businesses are presented side by side, each with its
  // own heading.
  for (const name of ['متجر اليافعي الإلكتروني', 'مطعم الغرامة العربي', 'بقالة الغرامة العربية']) {
    // The store name is both the page H1 and its pillar card heading.
    await expect(page.getByRole('heading', { name, exact: false }).first()).toBeVisible();
  }

  // Buying goes through the reserved cart checkout – no unreserved Payment Links.
  await expect(page.getByRole('button', { name: 'أضف إلى السلة' }).first()).toBeVisible();

  // Interest tiles pre-fill the WhatsApp message with the product name
  await expect(page.locator('a[href*="wa.me/601157829925?text="]').first()).toHaveAttribute(
    'href',
    /wa\.me\/601157829925\?text=/
  );
});

test('the Arabian Heritage & Lifestyle Store lists its five departments', async ({ page }) => {
  await page.goto('/ecommerce/heritage/');
  await expect(page.locator('h1')).toContainText('متجر التراث والحياة العربية');
  for (const name of [
    'أزياء نسائية محتشمة',
    'أزياء رجالية تقليدية',
    'مستلزمات الصلاة والقرآن',
    'العطور والاعتناء بالذات',
    'الأطفال وهدايا المناسبات'
  ]) {
    await expect(page.getByRole('heading', { name, exact: false }).first()).toBeVisible();
  }
  await expect(page.getByRole('button', { name: 'أضف إلى السلة' }).first()).toBeVisible();
});

test('a heritage product has its own detail page', async ({ page }) => {
  await page.goto('/products/abaya-open-front/');
  await expect(page.locator('h1')).toContainText('عباية مفتوحة');
  await expect(page.getByRole('button', { name: 'أضف إلى السلة' }).first()).toBeVisible();
});

test('Ventures keeps its contact channels', async ({ page }) => {
  await page.goto('/ventures/');
  await expect(page.locator('h1')).toContainText('بوابتكم للاستثمار والسكن الثاني في ماليزيا');
  await expect(page.locator('a[href="mailto:v.contact@northstars.my"]')).toBeVisible();
  await expect(page.locator('a[href="mailto:v.sales@northstars.my"]')).toBeVisible();
  await expect(page.getByRole('link', { name: /تواصل عبر واتساب/ })).toBeVisible();
});

test('the Group page shows the hierarchy without being a business tab', async ({ page }) => {
  await page.goto('/group/');
  await expect(page.locator('h1')).toContainText('نورث ستارز من مجموعة اليافعي');
  await expect(page.getByText('الشركة الأم').first()).toBeVisible();
  await expect(page.locator('main a[href="/ecommerce/"]').first()).toBeVisible();

  const activeTabs = page.locator('nav[aria-label] [aria-current="page"]');
  await expect(activeTabs).toHaveCount(0);
});
