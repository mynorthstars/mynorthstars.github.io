import { expect, test } from '@playwright/test';

test.describe('Al-Gharamah Medical Tourism', () => {
  test('has its own tab and dedicated offers and hospitals', async ({ page }) => {
    await page.goto('/medical/');

    await expect(
      page.getByRole('link', { name: /Al-Gharamah Medical Tourism/ }).first()
    ).toHaveAttribute('aria-current', 'page');
    await expect(page.locator('main h1')).toContainText('سياحتكم العلاجية');
    await expect(page.locator('#packages article')).toHaveCount(6);
    await expect(page.locator('#hospitals article')).toHaveCount(6);
  });

  test('medical tourism has moved out of the Travel extras list', async ({ page }) => {
    await page.goto('/#extra-services');
    await expect(page.locator('#extra-services')).not.toContainText('السياحة العلاجية');
  });
});
