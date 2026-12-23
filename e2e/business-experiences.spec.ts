import { expect, test } from '@playwright/test';

test('eCommerce sells through the cart and keeps WhatsApp interest links', async ({ page }) => {
  await page.goto('/ecommerce/');
  await expect(page.locator('h1')).toContainText('متجر اليافعي');

  // The three eCommerce businesses are presented side by side, each with its
  // own heading.
  for (const name of [
    'متجر اليافعي الإلكتروني',
    'مطعم البنجرامة العربي',
    'بقالة البنجرامة العربية'
  ]) {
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

test('Ventures keeps its contact channels', async ({ page }) => {
  await page.goto('/ventures/');
  await expect(page.locator('h1')).toContainText('بوابتكم للأعمال');
  await expect(page.locator('a[href="mailto:v.contact@northstars.my"]')).toBeVisible();
  await expect(page.locator('a[href="mailto:v.sales@northstars.my"]')).toBeVisible();
  await expect(page.getByRole('link', { name: /تواصل عبر واتساب/ })).toBeVisible();
});

test('the Group page shows the hierarchy without being a business tab', async ({ page }) => {
  await page.goto('/group/');
  await expect(page.locator('h1')).toContainText('مجموعة نورث ستار');
  await expect(page.getByText('الشركة الأم').first()).toBeVisible();
  await expect(page.locator('main a[href="/ecommerce/"]').first()).toBeVisible();

  const activeTabs = page.locator('nav[aria-label] [aria-current="page"]');
  await expect(activeTabs).toHaveCount(0);
});
