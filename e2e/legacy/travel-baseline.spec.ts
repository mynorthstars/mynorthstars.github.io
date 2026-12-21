// Baseline regression tests for the LEGACY Travel site.
//
// These run against the current static implementation (the reference) before
// any section is migrated. They protect the catalogue, pricing, wizard,
// payment handoff, WhatsApp handoff, i18n, SEO and URLs described in
// docs/travel-inventory.md. They must stay green while Phase 4 proceeds.

import { expect, test } from '@playwright/test';

const CATALOGUE_PRICES = [
  4900,
  5900,
  7900,
  180,
  150,
  1200,
  10, // Malaysia
  5199,
  5999,
  9599,
  2200, // Thailand
  5299,
  6199,
  8599,
  2400, // Indonesia
  5699,
  1800, // Singapore
  4799,
  4799,
  3200 // Turkey
];

// Dates in the future (the wizard refuses past dates) outside the seasonal rules
const OFF_SEASON_DATE = '2027-02-10';
const PEAK_SEASON_DATE = '2027-12-24'; // Christmas/New Year peak +30%

test.describe('catalogue', () => {
  test('lists every package with its price', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.tab-btn')).toHaveCount(5);
    await expect(page.locator('.tab-panel .currency-value')).toHaveCount(20);
    await expect(page.locator('#wizPackage option')).toHaveCount(26); // 20 packages + 6 services

    const prices = await page
      .locator('.tab-panel .currency-value')
      .evaluateAll((elements) => elements.map((el) => Number(el.getAttribute('data-myr'))));
    expect(prices).toEqual(CATALOGUE_PRICES);
  });

  test('country tabs switch panels', async ({ page }) => {
    await page.goto('/');
    await page.locator('.tab-btn[data-tab="turkey"]').click();
    await expect(page.locator('#panel-turkey')).toBeVisible();
    await expect(page.locator('#panel-malaysia')).toBeHidden();
  });

  test('currency toggle converts the displayed prices', async ({ page }) => {
    await page.goto('/');
    const price = page.locator('#panel-malaysia .currency-value').first();

    await page.locator('#currSAR').click();
    await expect(price.locator('.curr-amount')).toHaveText('4,165 ');
    await expect(price.locator('.curr-label')).toHaveText('ر.س');

    await page.locator('#currUSD').click();
    await expect(price.locator('.curr-amount')).toHaveText('1,107 ');

    await page.locator('#currMYR').click();
    await expect(price.locator('.curr-amount')).toHaveText('4,900 ');
  });
});

test.describe('booking wizard', () => {
  test('validates dates and contact details step by step', async ({ page }) => {
    await page.goto('/');
    await page.locator('#wizNext').click(); // step 1 → 2 (package preselected)
    await page.locator('#wizNext').click(); // step 2 without date
    await expect(page.locator('#wizError')).toBeVisible();

    await page.locator('#wizDate').fill(OFF_SEASON_DATE);
    await page.locator('#wizNext').click(); // → step 3
    await page.locator('#wizNext').click(); // empty contact fields – native validation blocks
    await expect(page.locator('#wizName')).toBeVisible();
    await expect(page.locator('#wizSummary')).toBeHidden();

    await page.locator('#wizName').fill('Baseline Tester');
    await page.locator('#wizPhone').fill('+60123456789');
    await page.locator('#wizEmail').fill('tester@example.com');
    await page.locator('#wizNext').click(); // → step 4 review
    await expect(page.locator('#wizSummary')).toContainText('Baseline Tester');
    await expect(page.locator('#wizSummary')).toContainText('4,900');
  });

  test('applies the seasonal multiplier in the review', async ({ page }) => {
    await page.goto('/');
    await page.locator('#wizNext').click();
    await page.locator('#wizDate').fill(PEAK_SEASON_DATE);
    await page.locator('#wizNext').click();
    await page.locator('#wizName').fill('Season Tester');
    await page.locator('#wizPhone').fill('+60123456789');
    await page.locator('#wizEmail').fill('season@example.com');
    await page.locator('#wizNext').click();

    await expect(page.locator('#wizSummary')).toContainText('موسم الذروة');
    await expect(page.locator('#wizSummary')).toContainText('6,370');
  });

  test('calculates the 20% deposit and add-ons', async ({ page }) => {
    await page.goto('/');
    await page.locator('#wizNext').click();
    await page.locator('#wizDate').fill(OFF_SEASON_DATE);
    await page.locator('#wizNext').click();
    await page.locator('#wizName').fill('Deposit Tester');
    await page.locator('#wizPhone').fill('+60123456789');
    await page.locator('#wizEmail').fill('deposit@example.com');
    await page.locator('#wizNext').click();

    await expect(page.locator('#wizSummary')).toContainText('دفعة حجز 20% (980 ر.م)');
    await page.locator('#wizSummary input[name="payMode"][value="deposit"]').check();
    await expect(page.locator('#wizSummary')).toContainText('دفعة اليوم');
    await expect(page.locator('#wizSummary')).toContainText('980');

    await page.locator('#wizSummary input[name="addon-insurance"]').check();
    await expect(page.locator('#wizSummary')).toContainText('الخدمات الإضافية');
  });

  test('hands a fixed Stripe link to the browser with the booking reference', async ({ page }) => {
    await page.addInitScript(() => {
      window.__opened = [];
      window.open = (url) => {
        window.__opened.push(String(url));
        return null;
      };
    });
    await page.goto('/');
    await page.locator('#wizNext').click();
    await page.locator('#wizDate').fill(OFF_SEASON_DATE);
    await page.locator('#wizNext').click();
    await page.locator('#wizName').fill('Stripe Tester');
    await page.locator('#wizPhone').fill('+60123456789');
    await page.locator('#wizEmail').fill('stripe@example.com');
    await page.locator('#wizNext').click();
    await page.locator('#wizConsent').check();
    await page.locator('#wizSubmit').click();

    // The success screen appears after the handoff completes: NS-YYMMDD-XXX
    await expect(page.locator('#wizRef')).toHaveText(/^NS-\d{6}-[A-Z0-9]{3}$/);

    const opened = await page.evaluate(() => window.__opened);
    expect(opened.length).toBeGreaterThan(0);
    expect(opened[0]).toMatch(/^https:\/\/buy\.stripe\.com\//);
    expect(opened[0]).toContain('client_reference_id=NS-');
  });

  test('falls back to WhatsApp with the full order message in peak season', async ({ page }) => {
    await page.addInitScript(() => {
      window.__opened = [];
      window.open = (url) => {
        window.__opened.push(String(url));
        return null;
      };
    });
    await page.goto('/');
    await page.locator('#wizNext').click();
    await page.locator('#wizDate').fill(PEAK_SEASON_DATE); // no fixed link can price this
    await page.locator('#wizNext').click();
    await page.locator('#wizName').fill('WhatsApp Tester');
    await page.locator('#wizPhone').fill('+60123456789');
    await page.locator('#wizEmail').fill('wa@example.com');
    await page.locator('#wizNext').click();
    await page.locator('#wizConsent').check();
    await page.locator('#wizSubmit').click();

    await expect(page.locator('#wizRef')).toHaveText(/^NS-\d{6}-[A-Z0-9]{3}$/);

    const opened = await page.evaluate(() => window.__opened);
    const last = opened[opened.length - 1];
    expect(last).toMatch(/^https:\/\/wa\.me\/601157829925\?text=/);
    const message = decodeURIComponent(last.split('text=')[1]);
    expect(message).toContain('رقم الطلب');
    expect(message).toContain('موسم الذروة');
  });
});

test.describe('quote form', () => {
  test('validates name, phone and email', async ({ page }) => {
    await page.goto('/');
    await page.locator('#qName').fill('A');
    await page.locator('#qPhone').fill('abc');
    await page.locator('#qEmail').fill('bad');
    await page.locator('#qSubmit').click();
    await expect(page.locator('#qError')).toBeVisible();

    await page.locator('#qName').fill('Quote Tester');
    await page.locator('#qSubmit').click();
    await expect(page.locator('#qError')).toContainText('رقم جوال');

    await page.locator('#qPhone').fill('+60123456789');
    await page.locator('#qSubmit').click();
    await expect(page.locator('#qError')).toContainText('بريد');
  });
});

test.describe('languages', () => {
  test('switches AR → EN → MS and persists the choice', async ({ page }) => {
    await page.goto('/');
    const firstNav = page.locator('#mainHeader nav a').first();
    await expect(firstNav).toHaveText('الرئيسية');

    await page.selectOption('#langSwitcher', 'en');
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    await expect(firstNav).toHaveText('Home');

    await page.reload();
    await expect(firstNav).toHaveText('Home'); // preference persisted

    await page.selectOption('#langSwitcher', 'ms');
    await expect(firstNav).toHaveText('Utama');
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  });
});

test.describe('SEO and URLs', () => {
  test('keeps the home metadata', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/Northstar Travel/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      'https://northstars.my/'
    );
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /Northstar/);
    await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(1);
  });

  test('serves every public page and the legacy redirects', async ({ page }) => {
    for (const path of [
      '/privacy.html',
      '/terms.html',
      '/travel-guide.html',
      '/booking-confirmed.html',
      '/group.html',
      '/ecommerce/',
      '/ventures/',
      '/admin.html'
    ]) {
      const response = await page.goto(path);
      expect(response?.status(), path).toBe(200);
    }

    await page.goto('/products.html');
    await expect(page).toHaveURL(/\/ecommerce\/$/);
    await page.goto('/partnership.html');
    await expect(page).toHaveURL(/\/ventures\/$/);
  });
});
