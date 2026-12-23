import { expect, test } from '@playwright/test';

test('eCommerce keeps its Stripe links and WhatsApp interest links', async ({ page }) => {
  await page.goto('/ecommerce/');
  await expect(page.locator('h1')).toContainText('متجر نورث ستار');

  // The buy buttons get a booking reference after hydration
  await expect(page.locator('a[href*="buy.stripe.com"]').first()).toHaveAttribute(
    'href',
    /client_reference_id=NS-P-/
  );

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
