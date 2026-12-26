// Opt-in Stripe sandbox checkout smoke test (test mode, no real money).
// Run with:  E2E_STRIPE=1 pnpm test:stripe-sandbox
// The sandbox Payment Link + test card are documented in agent.md / PENDING.md.
import { expect, test } from '@playwright/test';

const SANDBOX_LINK = 'https://buy.stripe.com/test_28E14oaGj4IM4iH4cH0x200';

test.describe('Stripe sandbox', () => {
  test.skip(process.env.E2E_STRIPE !== '1', 'set E2E_STRIPE=1 to run the sandbox purchase');

  test('the sandbox payment link completes with the test card', async ({ page }) => {
    test.setTimeout(150_000);
    await page.goto(SANDBOX_LINK, { waitUntil: 'domcontentloaded' });

    // Hosted checkout renders the card fields either in-page or in an iframe.
    const card = page.locator('input[autocomplete="cc-number"], input[name="cardnumber"]').first();
    const frame = page.frameLocator('iframe[title*="card" i], iframe[title*="Card" i]').first();
    let inPage = true;
    try {
      await card.waitFor({ state: 'visible', timeout: 30_000 });
    } catch {
      inPage = false;
    }

    // The email field is re-rendered with the payment form, so fill it only
    // after the card field is present.
    const email = page.locator('input[type="email"], input[name="email"]').first();
    if (await email.count()) await email.fill('sandbox-test@example.com');

    if (inPage) {
      await card.fill('4242424242424242');
      await page
        .locator('input[autocomplete="cc-exp"], input[name="exp-date"]')
        .first()
        .fill('12/34');
      await page.locator('input[autocomplete="cc-csc"], input[name="cvc"]').first().fill('123');
      const name = page
        .locator('input[autocomplete="cc-name"], input[name="cardholderName"]')
        .first();
      if (await name.count()) await name.fill('Sandbox Tester');
    } else {
      await frame.locator('input[name="cardnumber"]').fill('4242424242424242');
      await frame.locator('input[name="exp-date"]').fill('12/34');
      await frame.locator('input[name="cvc"]').fill('123');
    }

    await page
      .getByRole('button', { name: /pay|subscribe|complete|place order/i })
      .first()
      .click();
    await expect(page.getByText(/thanks for your payment/i)).toBeVisible({ timeout: 60_000 });
    await expect(page.locator('body')).toContainText('4242');
  });
});
