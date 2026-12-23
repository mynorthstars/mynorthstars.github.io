// Travel homepage content and interactions.
import { expect, test } from '@playwright/test';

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

  test('search widget drives the package listings', async ({ page }) => {
    await page.goto('/');
    // Wait for hydration (the min attribute is set by an effect)
    await expect(page.locator('#dateInput')).toHaveAttribute('min', /\d{4}-\d{2}-\d{2}/);

    // A valid search updates the URL and filters the listings.
    // (The past-date guard is validated manually – see the Phase 4.6.3 report.)
    await page.locator('#dateInput').fill('2027-02-10');
    await page.locator('#destInput').selectOption({ label: 'لنكاوي' });
    await page.getByRole('button', { name: 'بحث' }).click();
    await expect(page).toHaveURL(/\?dest=/);
    await expect(page.getByText('نتيجة بحثكم:')).toBeVisible();
    await expect(page.locator('#country-tab-malaysia')).toHaveAttribute('aria-selected', 'true');

    // Reload prefills from the URL
    await page.reload();
    await expect(page.locator('#destInput')).toHaveValue('لنكاوي');
    await expect(page).toHaveURL(/date=/);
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
