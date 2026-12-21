// Complete booking-journey baseline for the LEGACY wizard.
// These tests are the parity reference for the Phase 4.6 React port.
import { expect, test, type Page } from '@playwright/test';

const OFF_SEASON_DATE = '2027-02-10';

async function goToReview(page: Page, date = OFF_SEASON_DATE) {
  await page.goto('/');
  await page.locator('#wizNext').click(); // step 1 → 2
  await page.locator('#wizDate').fill(date);
  await page.locator('#wizNext').click(); // → 3
  await page.locator('#wizName').fill('Parity Tester');
  await page.locator('#wizPhone').fill('+60123456789');
  await page.locator('#wizEmail').fill('parity@example.com');
  await page.locator('#wizNext').click(); // → 4
}

test.describe('wizard step 1 – package', () => {
  test('starts on step 1 with all 26 products and package info', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#wizardStepper [data-step="1"]')).toHaveClass(/border-emerald-500/);
    await expect(page.locator('#wizPackageCards [role="button"]')).toHaveCount(26);
    await expect(page.locator('#wizPackageInfo')).toContainText('7 أيام / 6 ليالٍ');
    await expect(page.locator('#wizPackageInfo')).toContainText('4,900');
  });

  test('changing the package updates the info', async ({ page }) => {
    await page.goto('/');
    await page.locator('#wizPackage').selectOption('thailand-0');
    // The info shows the rounded quote total (5,199 → 5,200), not the raw price
    await expect(page.locator('#wizPackageInfo')).toContainText('5,200');
    await expect(page.locator('#wizPackageInfo')).toContainText('بانكوك');
  });

  test('a package card preselects the package and jumps to step 2', async ({ page }) => {
    await page.goto('/');
    await page.locator('#panel-malaysia .package-card a[href="#book"]').nth(2).click();
    await expect(page.locator('#wizDate')).toBeVisible();
    await expect(page.locator('#wizPackage')).toHaveValue('malaysia-2');
  });
});

test.describe('wizard step 2 – details', () => {
  test('an empty date shows an error and cannot advance', async ({ page }) => {
    await page.goto('/');
    await page.locator('#wizNext').click();
    await page.locator('#wizNext').click();
    await expect(page.locator('#wizError')).toBeVisible();
    await expect(page.locator('#wizDate')).toBeVisible();
  });

  test('a past date is rejected', async ({ page }) => {
    await page.goto('/');
    await page.locator('#wizNext').click();
    await page.locator('#wizDate').fill('2020-01-01');
    await page.locator('#wizNext').click();
    await expect(page.locator('#wizError')).toBeVisible();
    await expect(page.locator('#wizName')).toBeHidden();
  });

  test('a valid date advances to step 3', async ({ page }) => {
    await page.goto('/');
    await page.locator('#wizNext').click();
    await page.locator('#wizDate').fill(OFF_SEASON_DATE);
    await page.locator('#wizNext').click();
    await expect(page.locator('#wizName')).toBeVisible();
  });
});

test.describe('wizard step 3 – contact', () => {
  test('native validation blocks empty or invalid fields', async ({ page }) => {
    await page.goto('/');
    await page.locator('#wizNext').click();
    await page.locator('#wizDate').fill(OFF_SEASON_DATE);
    await page.locator('#wizNext').click();

    await page.locator('#wizNext').click(); // empty
    await expect(page.locator('#wizName')).toBeVisible();
    expect(
      await page.locator('#wizName').evaluate((el: HTMLInputElement) => el.validity.valid)
    ).toBe(false);

    await page.locator('#wizName').fill('A B');
    await page.locator('#wizPhone').fill('+60123456789');
    await page.locator('#wizEmail').fill('not-an-email');
    await page.locator('#wizNext').click();
    expect(
      await page.locator('#wizEmail').evaluate((el: HTMLInputElement) => el.validity.valid)
    ).toBe(false);
  });

  test('valid contact details reach the review', async ({ page }) => {
    await goToReview(page);
    await expect(page.locator('#wizSummary')).toContainText('Parity Tester');
    await expect(page.locator('#wizSummary')).toContainText('parity@example.com');
    await expect(page.locator('#wizSummary')).toContainText('السعر التقديري');
  });
});

test.describe('wizard step 4 – review', () => {
  test('deposit plan updates the amount due today', async ({ page }) => {
    await goToReview(page);
    await page.locator('#wizSummary input[name="payMode"][value="deposit"]').check();
    await expect(page.locator('#wizSummary')).toContainText('دفعة اليوم');
    await expect(page.locator('#wizSummary')).toContainText('980');
  });

  test('add-ons change the total', async ({ page }) => {
    await goToReview(page);
    await page.locator('#wizSummary input[name="addon-insurance"]').check();
    await expect(page.locator('#wizSummary')).toContainText('الخدمات الإضافية');
    await expect(page.locator('#wizSummary')).toContainText('5,020');
  });

  test('transfer channel shows bank details, call channel updates the hint', async ({ page }) => {
    await goToReview(page);
    await page.locator('#wizSummary input[name="payChannel"][value="transfer"]').check();
    await expect(page.locator('#wizSummary')).toContainText('Maybank');
    await page.locator('#wizSummary input[name="payChannel"][value="call"]').check();
    await expect(page.locator('#wizSummary')).toContainText('اتصلوا بنا');
  });

  test('consent is required to submit', async ({ page }) => {
    await goToReview(page);
    await page.locator('#wizSubmit').click();
    await expect(page.locator('#wizError')).toBeVisible();
    await expect(page.locator('#wizardSuccess')).toBeHidden();
  });
});

test.describe('navigation and persistence', () => {
  test('back keeps the entered values', async ({ page }) => {
    await goToReview(page);
    await page.locator('#wizBack').click();
    await expect(page.locator('#wizName')).toHaveValue('Parity Tester');
    await page.locator('#wizBack').click();
    await expect(page.locator('#wizDate')).toHaveValue(OFF_SEASON_DATE);
  });

  test('the stepper only allows completed steps', async ({ page }) => {
    await page.goto('/');
    await page.locator('#wizNext').click(); // now on step 2
    await page.locator('#wizardStepper [data-step="1"]').click(); // allowed
    await expect(page.locator('#wizPackageCards')).toBeVisible();
    await page.locator('#wizardStepper [data-step="3"]').click(); // not completed
    await expect(page.locator('#wizPackageCards')).toBeVisible();
    await expect(page.locator('#wizName')).toBeHidden();
  });

  test('the draft survives a reload', async ({ page }) => {
    await page.goto('/');
    await page.locator('#wizNext').click();
    await page.locator('#wizDate').fill(OFF_SEASON_DATE);
    await page.locator('#wizNotes').fill('draft note');
    await page.locator('#wizNext').click(); // the legacy saves the draft on navigation
    await page.reload();
    await expect(page.locator('#wizDate')).toHaveValue(OFF_SEASON_DATE);
    await expect(page.locator('#wizNotes')).toHaveValue('draft note');
  });

  test('language switching re-renders the wizard without losing data', async ({ page }) => {
    await goToReview(page);
    await page.selectOption('#langSwitcher', 'en');
    await expect(page.locator('#wizardStepper')).toContainText('Package');
    await expect(page.locator('#wizSummary')).toContainText('Parity Tester');
  });
});

test.describe('submission and reference', () => {
  test('the reference has the legacy format and is used in the WhatsApp follow-up', async ({
    page
  }) => {
    await goToReview(page);
    await page.locator('#wizConsent').check();
    await page.locator('#wizSubmit').click();

    await expect(page.locator('#wizardSuccess')).toBeVisible();
    const reference = await page.locator('#wizRef').innerText();
    expect(reference).toMatch(/^NS-\d{6}-[A-Z0-9]{3}$/);

    const whatsapp = decodeURIComponent(
      (await page.locator('#wizWhatsApp').getAttribute('href')) ?? ''
    );
    expect(whatsapp).toContain(reference);
    // The success panel is a request confirmation, not a payment confirmation
    await expect(page.locator('#wizSuccessNote')).toContainText('سيتواصل');
  });

  test('a fixed Stripe link is opened with the same reference', async ({ page }) => {
    await page.addInitScript(() => {
      window.__opened = [];
      window.open = (url) => {
        window.__opened.push(String(url));
        return null;
      };
    });
    await goToReview(page);
    await page.locator('#wizConsent').check();
    await page.locator('#wizSubmit').click();

    const reference = await page.locator('#wizRef').innerText();
    const opened = await page.evaluate(() => window.__opened);
    expect(opened[0]).toContain('buy.stripe.com');
    expect(decodeURIComponent(opened[0])).toContain(reference);
  });
});
