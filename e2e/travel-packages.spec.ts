// Travel package catalogue.
import { expect, test } from '@playwright/test';

const COUNTRIES = ['malaysia', 'thailand', 'indonesia', 'singapore', 'turkey'] as const;

test('every country tab shows package cards', async ({ page }) => {
  await page.goto('/');
  for (const country of COUNTRIES) {
    await page.locator(`#country-tab-${country}`).click();
    await expect(page.getByTestId('package-card').first()).toBeVisible();
  }
});

test('the services grid shows 15 service cards', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('service-card')).toHaveCount(15);
});

test('six bookable services are distinguished from nine on-request ones', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('service-card').locator('button')).toHaveCount(6);
  const quoteLinks = page.getByTestId('service-card').locator('a[href*="wa.me"]');
  await expect(quoteLinks).toHaveCount(9);

  const first = await quoteLinks.first().getAttribute('href');
  expect(decodeURIComponent(first ?? '')).toContain('مرشد لمدوني الطعام العالميين');
});

test('choosing a product records it and the booking notice shows it', async ({ page }) => {
  await page.goto('/');
  // Wait for client hydration so the click is not lost under parallel load.
  await expect(page.locator('[data-ready="true"]')).toBeVisible();
  await page
    .locator('[data-product-id="malaysia-2"]')
    .getByRole('button', { name: 'اختر هذه الباقة' })
    .click();

  await expect(page).toHaveURL(/package=malaysia-2/);
  await expect(page.locator('[data-product-id="malaysia-2"]')).toHaveAttribute(
    'data-selected',
    'true'
  );
  // Choosing a card advances to the details step; jump back to confirm the selection.
  await expect(page.locator('#wizDate')).toBeVisible();
  await page.getByTestId('booking-stepper').getByRole('button', { name: 'الباقة' }).click();
  await expect(page.locator('#wizPackage')).toHaveValue('malaysia-2');
});

test('the search preselects the matching packages', async ({ page }) => {
  await page.goto('/');
  const width = page.viewportSize()?.width ?? 1280;
  if (width < 768) await page.getByRole('button', { name: 'خيارات أكثر' }).click();
  await page.locator('#destInput').selectOption({ label: 'تايلاند' });
  await page.locator('#packageInput').selectOption({ label: '7 أيام / 6 ليالٍ' });
  await page.getByRole('button', { name: 'بحث' }).click();

  await expect(page.locator('#country-tab-thailand')).toHaveAttribute('aria-selected', 'true');
  const matches = page.locator('[data-testid="package-card"][data-match="true"]');
  await expect(matches).toHaveCount(1);
  await expect(matches).toHaveAttribute('data-product-id', 'thailand-0');

  // The query survives a reload
  await page.reload();
  await expect(page.locator('#country-tab-thailand')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('[data-match="true"]')).toHaveCount(1);
});

test('package content is translated on the English route', async ({ page }) => {
  await page.goto('/en/');
  await expect(page.locator('#country-tab-malaysia')).toContainText('Malaysia');
  await expect(page.getByTestId('package-card').first()).toContainText('7 days / 6 nights');
});

test('no horizontal overflow on any migrated page at this viewport', async ({ page }) => {
  for (const path of ['/', '/en/', '/ms/ventures/', '/ecommerce/']) {
    await page.goto(path);
    const overflow = await page.evaluate(() => {
      const doc = document.documentElement;
      // Classic scrollbars are counted in scrollWidth by this engine, so
      // subtract their width before measuring real content overflow.
      const scrollbar = window.innerWidth - doc.clientWidth;
      return doc.scrollWidth - doc.clientWidth - scrollbar;
    });
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
});
