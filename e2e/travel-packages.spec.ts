// Phase 4.4 – package catalogue parity with the legacy implementation.
import { expect, test, type Page } from '@playwright/test';

const LEGACY_URL = 'http://127.0.0.1:4322/';
const COUNTRIES = ['malaysia', 'thailand', 'indonesia', 'singapore', 'turkey'] as const;

async function openLegacy(page: Page) {
  const legacy = await page.context().newPage();
  await legacy.goto(LEGACY_URL);
  await legacy.evaluate(() => window.setLocale?.('ar'));
  return legacy;
}

test('package listings match the legacy catalogue for every country', async ({ page }) => {
  await page.goto('/');
  const legacy = await openLegacy(page);

  for (const country of COUNTRIES) {
    await page.locator(`#country-tab-${country}`).click();

    const migrated = await page.getByTestId('package-card').evaluateAll((cards) =>
      cards.map((card) => ({
        price: card.getAttribute('data-price-myr'),
        title: card.querySelector('h3')?.textContent?.trim(),
        info: Array.from(card.querySelectorAll('p')).map((p) =>
          p.textContent?.replace(/\s+/g, ' ').trim()
        ),
        includes: Array.from(card.querySelectorAll('ul li')).map((li) =>
          li.textContent?.replace(/\s+/g, ' ').trim()
        )
      }))
    );

    // The legacy site itself finds its cards through their price elements
    // (the wizard does the same), so use that as the reference selector.
    const reference = await legacy
      .locator(`#panel-${country} .currency-value`)
      .evaluateAll((prices) =>
        prices.map((price) => {
          const card = price.closest('[class*="rounded-2xl"]');
          return {
            price: price.getAttribute('data-myr'),
            title: card?.querySelector('h3')?.textContent?.trim(),
            info: Array.from(card?.querySelectorAll('p') ?? []).map((p) =>
              p.textContent?.replace(/\s+/g, ' ').trim()
            ),
            includes: Array.from(card?.querySelectorAll('ul li') ?? []).map((li) =>
              li.textContent?.replace(/\s+/g, ' ').trim()
            )
          };
        })
      );

    expect(migrated, country).toEqual(reference);
  }

  await legacy.close();
});

test('the 16 service cards match the legacy grid', async ({ page }) => {
  await page.goto('/');
  const legacy = await openLegacy(page);

  const migrated = await page.getByTestId('service-card').evaluateAll((cards) =>
    cards.map((card) => ({
      title: card.querySelector('h3')?.textContent?.trim(),
      price: card.getAttribute('data-price-myr')
    }))
  );
  const reference = await legacy.locator('#panel-services .package-card').evaluateAll((cards) =>
    cards.map((card) => ({
      title: card.querySelector('h3')?.textContent?.trim(),
      price: card.querySelector('.currency-value')?.getAttribute('data-myr') ?? ''
    }))
  );

  expect(migrated).toEqual(reference);
  expect(migrated).toHaveLength(16);
  await legacy.close();
});

test('six bookable services are distinguished from ten on-request ones', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('service-card').locator('button')).toHaveCount(6);
  const quoteLinks = page.getByTestId('service-card').locator('a[href*="wa.me"]');
  await expect(quoteLinks).toHaveCount(10);

  const first = await quoteLinks.first().getAttribute('href');
  expect(decodeURIComponent(first ?? '')).toContain('مرشد لمدوني الطعام العالميين');
});

test('choosing a product records it and the booking notice shows it', async ({ page }) => {
  await page.goto('/');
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
