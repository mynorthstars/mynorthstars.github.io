// Phase 4.6.3 – the actual React booking wizard.
import { expect, test, type Page } from '@playwright/test';

const OFF_SEASON = '2027-02-10';

async function fillToReview(page: Page, date = OFF_SEASON) {
  await page.goto('/');
  await page.getByRole('button', { name: 'التالي' }).click(); // step 1 → 2 (package preselected)
  await page.locator('#wizDate').fill(date);
  await page.getByRole('button', { name: 'التالي' }).click(); // → 3
  await page.locator('#wizName').fill('React Tester');
  await page.locator('#wizPhone').fill('+60123456789');
  await page.locator('#wizEmail').fill('react@example.com');
  await page.getByRole('button', { name: 'التالي' }).click(); // → 4
}

test('starts on step 1 with a preselected package and 26 cards', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: /^1/ })).toHaveAttribute('aria-current', 'step');
  await expect(page.locator('#wizPackage')).not.toHaveValue('');
  await expect(page.getByTestId('wizard-package-cards').getByRole('button')).toHaveCount(26);
  await expect(page.getByTestId('wizard-package-info')).toContainText('4,900');
});

test('preselects package and date from the URL', async ({ page }) => {
  await page.goto('/?package=malaysia-2&date=' + OFF_SEASON);
  await expect(page.locator('#wizPackage')).toHaveValue('malaysia-2');
  await page.getByRole('button', { name: 'التالي' }).click();
  await expect(page.locator('#wizDate')).toHaveValue(OFF_SEASON);
});

test('validates the date step', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'التالي' }).click();
  await page.getByRole('button', { name: 'التالي' }).click();
  await expect(page.locator('p[role="alert"]')).toContainText('الرجاء تحديد تاريخ السفر');

  await page.locator('#wizDate').fill('2020-01-01');
  await page.getByRole('button', { name: 'التالي' }).click();
  await expect(page.locator('p[role="alert"]')).toContainText('لا يمكن اختيار تاريخ في الماضي');
});

test('validates contact details', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'التالي' }).click();
  await page.locator('#wizDate').fill(OFF_SEASON);
  await page.getByRole('button', { name: 'التالي' }).click();

  await page.getByRole('button', { name: 'التالي' }).click();
  await expect(page.locator('p[role="alert"]')).toContainText('اسم صحيح');

  await page.locator('#wizName').fill('React Tester');
  await page.locator('#wizPhone').fill('abc');
  await page.getByRole('button', { name: 'التالي' }).click();
  await expect(page.locator('p[role="alert"]')).toContainText('رقم جوال');

  await page.locator('#wizPhone').fill('+60123456789');
  await page.locator('#wizEmail').fill('nope');
  await page.getByRole('button', { name: 'التالي' }).click();
  await expect(page.locator('p[role="alert"]')).toContainText('بريد إلكتروني');
});

test('reaches the review with the summary rows', async ({ page }) => {
  await fillToReview(page);
  const summary = page.getByTestId('wizard-summary');
  await expect(summary).toContainText('React Tester');
  await expect(summary).toContainText('react@example.com');
  await expect(summary).toContainText('السعر التقديري');
  await expect(summary).toContainText('4,900');
  await expect(page.locator('#wizConsent')).toBeVisible();
  await expect(page.locator('#wizMarketing')).toBeVisible();
});

test('deposit plan and add-ons update the totals', async ({ page }) => {
  await fillToReview(page);
  await page.locator('input[name="payMode"][value="deposit"]').check();
  await expect(page.getByTestId('wizard-summary')).toContainText('دفعة حجز');
  await page.locator('input[name="addon-insurance"]').check();
  await expect(page.getByTestId('wizard-summary')).toContainText('الخدمات الإضافية');
  await expect(page.getByTestId('wizard-summary')).toContainText('120');
});

test('transfer shows bank details and call updates the hint', async ({ page }) => {
  await fillToReview(page);
  await page.locator('input[name="payChannel"][value="transfer"]').check();
  await expect(page.getByTestId('wizard-summary')).toContainText('Maybank');
  await page.locator('input[name="payChannel"][value="call"]').check();
  await expect(page.getByTestId('wizard-summary')).toContainText('اتصلوا بنا');
});

test('back preserves the entered values and the stepper only allows completed steps', async ({
  page
}) => {
  await fillToReview(page);
  await page.getByRole('button', { name: 'السابق' }).click();
  await expect(page.locator('#wizName')).toHaveValue('React Tester');
  await page.getByRole('button', { name: 'السابق' }).click();
  await expect(page.locator('#wizDate')).toHaveValue(OFF_SEASON);

  // Stepper: step 1 is completed and clickable, step 3 is not reachable
  const stepper = page.getByTestId('booking-stepper').getByRole('button');
  await stepper.nth(0).click();
  await expect(page.locator('#wizPackage')).toBeVisible();
  await expect(stepper.nth(2)).toBeDisabled();
  await expect(page.locator('#wizName')).toBeHidden();
});

test('the draft survives a reload', async ({ page }) => {
  await fillToReview(page);
  await page.reload();
  // Draft restores the step and the review data
  await expect(page.getByTestId('booking-stepper').getByRole('button').nth(3)).toHaveAttribute(
    'aria-current',
    'step'
  );
  await expect(page.getByTestId('wizard-summary')).toContainText('React Tester');
});

test('language switching keeps the booking data', async ({ page }) => {
  await fillToReview(page);
  await page.locator('header select').selectOption('en');
  await expect(page).toHaveURL(/\/en\/$/);
  await expect(page.getByTestId('wizard-summary')).toContainText('React Tester');
  await expect(page.getByRole('button', { name: 'Back', exact: true })).toBeVisible();
});

test('consent is required before submitting', async ({ page }) => {
  await fillToReview(page);
  await page.getByRole('button', { name: 'ادفع الآن' }).click();
  await expect(page.locator('p[role="alert"]')).toContainText('الشروط والأحكام');
  await expect(page.getByTestId('booking-reference')).toHaveCount(0);
});

test('submits: fixed Stripe link, reference format and an explicit unpaid status', async ({
  page
}) => {
  await page.addInitScript(() => {
    window.__opened = [];
    window.open = (url) => {
      window.__opened.push(String(url));
      return null;
    };
  });
  await fillToReview(page);
  await page.locator('#wizConsent').check();
  await page.getByRole('button', { name: 'ادفع الآن' }).click();

  const reference = await page.getByTestId('booking-reference').innerText();
  expect(reference).toMatch(/^NS-\d{6}-[A-Z0-9]{3}$/);
  await expect(page.getByTestId('booking-status')).toContainText('بانتظار الدفع');

  const opened = await page.evaluate(() => window.__opened);
  expect(opened[0]).toContain('buy.stripe.com');
  expect(decodeURIComponent(opened[0])).toContain(reference);

  // The local order history keeps the same reference
  const orders = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('northstar-orders') || '[]')
  );
  expect(orders[0].ref).toBe(reference);
});

test('the MYR charge note appears when displaying another currency', async ({ page }) => {
  await fillToReview(page);
  await page.getByTestId('travel-header').locator('select').selectOption('USD');
  await expect(page.getByTestId('wizard-summary')).toContainText('الدفع النهائي عبر Stripe');
});

test('restart clears the booking', async ({ page }) => {
  await fillToReview(page);
  await page.locator('#wizConsent').check();
  await page.getByRole('button', { name: 'ادفع الآن' }).click();
  await page.getByRole('button', { name: 'حجز جديد' }).click();
  await expect(page.locator('#wizPackage')).toBeVisible();
  await expect(page.locator('#wizName')).toHaveCount(0); // back on step 1
});
