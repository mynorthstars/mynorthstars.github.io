import { expect, test } from '@playwright/test';

test('language switching navigates to the locale routes and persists', async ({ page }) => {
  await page.goto('/');

  await page.locator('header select').selectOption('en');
  await expect(page).toHaveURL(/\/en\/$/);
  await expect(page.getByRole('link', { name: /NorthStar Travel/ }).first()).toHaveAttribute(
    'href',
    '/en/'
  );
  expect(await page.evaluate(() => localStorage.getItem('northstar-locale'))).toBe('en');

  await page.locator('header select').selectOption('ms');
  await expect(page).toHaveURL(/\/ms\/$/);
  await expect(page.getByRole('link', { name: /NorthStar Travel/ }).first()).toHaveAttribute(
    'href',
    '/ms/'
  );

  await page.locator('header select').selectOption('ar');
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('link', { name: /NorthStar Travel/ }).first()).toHaveAttribute(
    'href',
    '/'
  );
});

test('locale pages are directly reachable with hreflang alternates', async ({ page }) => {
  await page.goto('/en/ecommerce/');
  await expect(page.getByRole('link', { name: /NorthStar eCommerce/ }).first()).toHaveAttribute(
    'aria-current',
    'page'
  );
  await expect(page.locator('link[rel="alternate"][hreflang="ms"]')).toHaveAttribute(
    'href',
    /\/ms\/ecommerce\//
  );
  await expect(page.locator('link[rel="alternate"][hreflang="ar"]')).toHaveAttribute(
    'href',
    /\/ecommerce\//
  );
});
