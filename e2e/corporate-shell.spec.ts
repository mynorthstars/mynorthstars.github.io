import { expect, test } from '@playwright/test';

test.describe('parent company header', () => {
  test('is persistent, above the tabs and carries no subsidiary CTA', async ({ page }) => {
    await page.goto('/');

    const parent = page.locator('header').first();
    await expect(parent.getByText('NorthStars by Alyafie Group')).toBeVisible();

    // The parent header must not show a business-specific CTA
    await expect(
      parent.getByRole('link', { name: /احجز|تسوّق|ابدأ شراكتك|Book now|Shop now/ })
    ).toHaveCount(0);

    // Hierarchy: parent header comes before the business tabs in the document
    const parentBeforeTabs = await page.evaluate(() => {
      const header = document.querySelector('header');
      const tabs = document.querySelector('nav[aria-label]');
      return !!(
        header &&
        tabs &&
        header.compareDocumentPosition(tabs) & Node.DOCUMENT_POSITION_FOLLOWING
      );
    });
    expect(parentBeforeTabs).toBe(true);
  });
});

test.describe('business tabs', () => {
  test('NorthStar Travel is active by default', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('link', { name: /NorthStar Travel/ }).first()).toHaveAttribute(
      'aria-current',
      'page'
    );
  });

  test('switching updates URL, active tab and content without losing the parent', async ({
    page
  }) => {
    await page.goto('/');
    await page
      .getByRole('link', { name: /NorthStar eCommerce/ })
      .first()
      .click();

    await expect(page).toHaveURL(/\/ecommerce\/$/);
    await expect(page.getByRole('link', { name: /NorthStar eCommerce/ }).first()).toHaveAttribute(
      'aria-current',
      'page'
    );
    await expect(page.locator('main h1')).toContainText('متجر اليافعي');
    await expect(
      page.locator('header').first().getByText('NorthStars by Alyafie Group')
    ).toBeVisible();
  });

  test('direct navigation and refresh keep the active business', async ({ page }) => {
    await page.goto('/ventures/');
    await expect(page.getByRole('link', { name: /NorthStar Ventures/ }).first()).toHaveAttribute(
      'aria-current',
      'page'
    );
    await page.reload();
    await expect(page.getByRole('link', { name: /NorthStar Ventures/ }).first()).toHaveAttribute(
      'aria-current',
      'page'
    );
    await expect(page.locator('h1')).toContainText('بوابتكم للأعمال');
  });

  test('back and forward move between business experiences', async ({ page }) => {
    await page.goto('/');
    await page
      .getByRole('link', { name: /NorthStar eCommerce/ })
      .first()
      .click();
    await expect(page).toHaveURL(/\/ecommerce\/$/);
    await page
      .getByRole('link', { name: /NorthStar Ventures/ })
      .first()
      .click();
    await expect(page).toHaveURL(/\/ventures\/$/);

    await page.goBack();
    await expect(page).toHaveURL(/\/ecommerce\/$/);
    await expect(page.getByRole('link', { name: /NorthStar eCommerce/ }).first()).toHaveAttribute(
      'aria-current',
      'page'
    );

    await page.goForward();
    await expect(page).toHaveURL(/\/ventures\/$/);
  });

  test('all business tabs stay visible at this viewport', async ({ page }) => {
    await page.goto('/');
    for (const name of [
      /NorthStar Travel/,
      /Al-Gharamah Medical Tourism/,
      /NorthStar eCommerce/,
      /NorthStar Ventures/
    ]) {
      await expect(page.getByRole('link', { name }).first()).toBeVisible();
    }
  });
});
