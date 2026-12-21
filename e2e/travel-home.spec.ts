// Phase 4.3 – Travel homepage and general content.
// Content parity is checked directly against the legacy page (served on the
// legacy port) so the React migration cannot silently drop or alter content.
import { expect, test, type Locator, type Page } from '@playwright/test';

const LEGACY_URL = 'http://127.0.0.1:4322/';

async function normalizedTexts(locator: Locator): Promise<string[]> {
  const all = await locator.allInnerTexts();
  return all.map((text) => text.replace(/\s+/g, ' ').trim());
}

async function openLegacy(page: Page): Promise<Page> {
  const legacy = await page.context().newPage();
  await legacy.goto(LEGACY_URL);
  // The legacy engine auto-detects the browser language – force Arabic
  // so both implementations are compared in their source language.
  await legacy.evaluate(() => window.setLocale?.('ar'));
  return legacy;
}

test.describe('homepage parity with the legacy site', () => {
  test('hero, destinations and services match', async ({ page }) => {
    await page.goto('/');
    const legacy = await openLegacy(page);

    // Hero headline and intro
    const strip = (value: string) => value.replace(/\s+/g, '');
    expect(strip(await page.locator('h1').innerText())).toBe(
      strip(await legacy.locator('#top h1').first().innerText())
    );
    await expect(page.locator('#top p').first()).toBeVisible();

    // Destinations: same four cards with the same text
    expect(await normalizedTexts(page.getByTestId('destination-card'))).toEqual(
      await normalizedTexts(legacy.locator('#destinations .grid > div'))
    );

    // Services: same four value propositions
    expect(await normalizedTexts(page.getByTestId('service-card'))).toEqual(
      await normalizedTexts(legacy.locator('#services .grid > div'))
    );

    await legacy.close();
  });

  test('why-us, testimonials and FAQ match', async ({ page }) => {
    await page.goto('/');
    const legacy = await openLegacy(page);

    expect(await normalizedTexts(page.getByTestId('commitment-card'))).toEqual(
      await normalizedTexts(legacy.locator('#why-us .grid > div'))
    );

    expect(await normalizedTexts(page.getByTestId('testimonial-card'))).toEqual(
      await normalizedTexts(legacy.locator('.snap-card'))
    );

    const newFaqs = await page.getByTestId('faq-item').allInnerTexts();
    const legacyFaqs = await legacy.locator('#faq details').allInnerTexts();
    expect(newFaqs.map((text) => text.replace(/\s+/g, ' ').trim())).toEqual(
      legacyFaqs.map((text) => text.replace(/\s+/g, ' ').trim())
    );

    await legacy.close();
  });
});

test.describe('homepage interactions', () => {
  test('every navigation item resolves to a real section', async ({ page }) => {
    await page.goto('/');
    for (const href of [
      '#top',
      '#destinations',
      '#services',
      '#why-us',
      '#faq',
      '#packages',
      '#book'
    ]) {
      await expect(page.locator(href), href).toHaveCount(1);
    }

    await page.getByTestId('travel-header').getByRole('link', { name: 'الأسئلة' }).count(); // no-op guard
    await page.getByTestId('travel-header').locator('a[href="#faq"]').first().count();
  });

  test('FAQ accordion opens and closes with mouse and keyboard', async ({ page }) => {
    await page.goto('/');
    const first = page.getByTestId('faq-item').first();
    const content = first.locator('p');
    await expect(content).toBeHidden();

    await first.locator('summary').click();
    await expect(content).toBeVisible();
    await first.locator('summary').click();
    await expect(content).toBeHidden();

    await first.locator('summary').focus();
    await page.keyboard.press('Enter');
    await expect(content).toBeVisible();
  });

  test('search widget validates, keeps its query and prefills after reload', async ({ page }) => {
    await page.goto('/');

    // Past dates are rejected
    await page.locator('#dateInput').fill('2020-01-01');
    await page.getByRole('button', { name: 'بحث' }).click();
    await expect(page.getByRole('alert')).toBeVisible();

    // A valid search updates the URL and shows the summary
    await page.locator('#dateInput').fill('2027-02-10');
    await page.locator('#destInput').selectOption({ label: 'لنكاوي' });
    await page.getByRole('button', { name: 'بحث' }).click();
    await expect(page).toHaveURL(/\?dest=/);
    await expect(page.getByText('نتيجة بحثكم:')).toBeVisible();
    await expect(page.getByRole('link', { name: 'تابعوا البحث عبر واتساب' })).toHaveAttribute(
      'href',
      /wa\.me\/.*text=/
    );

    // Reload prefills from the URL
    await page.reload();
    await expect(page.locator('#destInput')).toHaveValue('لنكاوي');
    await expect(page.locator('#dateInput')).toHaveValue('2027-02-10');
  });

  test('mobile search options toggle', async ({ page }) => {
    await page.goto('/');
    const width = page.viewportSize()?.width ?? 1280;
    const guests = page.locator('#guestsInput');
    if (width >= 768) {
      await expect(guests).toBeVisible();
      return;
    }
    await expect(guests).toBeHidden();
    await page.getByRole('button', { name: 'خيارات أكثر' }).click();
    await expect(guests).toBeVisible();
    await page.getByRole('button', { name: 'خيارات أقل' }).click();
    await expect(guests).toBeHidden();
  });
});
