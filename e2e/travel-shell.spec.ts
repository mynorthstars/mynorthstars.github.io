// Phase 4.2 – Travel layout, navigation and shared shell.
// Runs at desktop, tablet and mobile viewports (projects).
import { expect, test } from '@playwright/test';

const TRAVEL_NAV = [
  ['الرئيسية', '#top'],
  ['وجهاتنا', '#destinations'],
  ['باقات السفر', '#packages'],
  ['خدماتنا', '#services'],
  ['لماذا نحن؟', '#why-us'],
  ['اتصل بنا', '#book']
] as const;

test.describe('Travel shell', () => {
  test('keeps the corporate header and the active Travel tab', async ({ page }) => {
    await page.goto('/');
    const parent = page.locator('header').first();
    await expect(parent.getByText('NorthStars Group')).toBeVisible();
    await expect(page.getByRole('link', { name: /NorthStar Travel/ }).first()).toHaveAttribute(
      'aria-current',
      'page'
    );
  });

  test('renders the Travel header with the legacy navigation', async ({ page }) => {
    await page.goto('/');
    const travelHeader = page.getByTestId('travel-header');
    await expect(travelHeader.getByText('NorthStar Travel')).toBeVisible();
    for (const [label, href] of TRAVEL_NAV) {
      await expect(travelHeader.locator(`a[href="${href}"]`).first()).toContainText(label);
    }
    // Below md the CTA lives in the mobile menu (the header button is hidden).
    const width = page.viewportSize()?.width ?? 1280;
    if (width < 768) await page.getByRole('button', { name: 'فتح القائمة' }).click();
    await expect(travelHeader.getByRole('link', { name: 'احجز الآن' }).first()).toHaveAttribute(
      'href',
      '#book'
    );
  });

  test('adapts the navigation to this viewport', async ({ page }) => {
    await page.goto('/');
    const width = page.viewportSize()?.width ?? 1280;
    const travelHeader = page.getByTestId('travel-header');

    if (width >= 1024) {
      await expect(travelHeader.locator('ul').first()).toBeVisible();
      await expect(page.getByRole('button', { name: 'فتح القائمة' })).toBeHidden();
    } else {
      await expect(page.getByRole('button', { name: 'فتح القائمة' })).toBeVisible();
    }

    const mobileCta = page.getByRole('navigation', { name: 'إجراءات سريعة' });
    if (width < 768) {
      await expect(mobileCta).toBeVisible();
    } else {
      await expect(mobileCta).toBeHidden();
    }
  });

  test('opens and closes the mobile menu', async ({ page }) => {
    await page.goto('/');
    const width = page.viewportSize()?.width ?? 1280;
    test.skip(width >= 1024, 'the mobile menu only exists below lg');

    await page.getByRole('button', { name: 'فتح القائمة' }).click();
    await expect(page.locator('#travel-mobile-menu')).toBeVisible();
    await expect(page.locator('#travel-mobile-menu a[href="#packages"]')).toBeVisible();

    await page.getByRole('button', { name: 'إغلاق القائمة' }).click();
    await expect(page.locator('#travel-mobile-menu')).toHaveCount(0);
  });

  test('renders the Travel footer with contacts and legal links', async ({ page }) => {
    await page.goto('/');
    const footer = page.locator('footer').last();
    await expect(footer.getByText('روابط سريعة')).toBeVisible();
    await expect(footer.getByText('وجهات شهيرة')).toBeVisible();
    await expect(footer.getByText('تواصلوا معنا')).toBeVisible();
    await expect(footer.locator('a[href="tel:+601157829925"]')).toBeVisible();
    await expect(footer.locator('a[href="mailto:info@northstars.my"]').first()).toBeVisible();
    await expect(footer.locator('a[href="/privacy/"]')).toBeVisible();
    await expect(footer.locator('a[href="/terms/"]')).toBeVisible();
  });

  test('language switching keeps the current Travel page', async ({ page }) => {
    await page.goto('/');

    await page.locator('header select').selectOption('en');
    await expect(page).toHaveURL(/\/en\/$/);
    await expect(
      page.getByTestId('travel-header').locator('a[href="#packages"]').first()
    ).toHaveText('Travel packages');
    await expect(page.locator('footer').last().getByText('Quick links')).toBeVisible();

    await page.locator('header select').selectOption('ms');
    await expect(page).toHaveURL(/\/ms\/$/);
    await expect(
      page.getByTestId('travel-header').locator('a[href="#packages"]').first()
    ).toHaveText('Pakej perjalanan');

    await page.locator('header select').selectOption('ar');
    await expect(page).toHaveURL(/\/$/);
    await expect(
      page.getByTestId('travel-header').locator('a[href="#packages"]').first()
    ).toHaveText('باقات السفر');
  });

  test('survives refresh and back/forward navigation', async ({ page }) => {
    await page.goto('/');
    await page.reload();
    await expect(page.getByRole('link', { name: /NorthStar Travel/ }).first()).toHaveAttribute(
      'aria-current',
      'page'
    );

    await page
      .getByRole('link', { name: /NorthStar eCommerce/ })
      .first()
      .click();
    await expect(page).toHaveURL(/\/ecommerce\/$/);
    await page.goBack();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('link', { name: /NorthStar Travel/ }).first()).toHaveAttribute(
      'aria-current',
      'page'
    );
  });
});
