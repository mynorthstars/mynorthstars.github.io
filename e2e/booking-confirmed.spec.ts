// Phase 4.6.5 – booking confirmation states.
// The API is INTERCEPTED: this verifies the UI logic, not a real payment.
import { expect, test } from '@playwright/test';

const paid = {
  paid: true,
  ref: 'NS-261221-ABC',
  amount: 490000,
  currency: 'myr'
};

test('shows success only for a verified paid backend response', async ({ page }) => {
  await page.route('**/api/order/session/**', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(paid) })
  );
  await page.goto('/booking-confirmed/?session_id=cs_test_123');
  await expect(page.getByTestId('confirmed-reference')).toHaveText('NS-261221-ABC');
  await expect(page.getByText('تم تأكيد الدفع')).toBeVisible();
  await expect(page.getByText('4,900 MYR')).toBeVisible();
});

test('an unknown session never shows success', async ({ page }) => {
  await page.route('**/api/order/session/**', (route) =>
    route.fulfill({
      status: 404,
      contentType: 'application/json',
      body: JSON.stringify({ paid: false })
    })
  );
  await page.goto('/booking-confirmed/?session_id=cs_unknown');
  await expect(page.getByText('لم نجد هذا الحجز')).toBeVisible();
  await expect(page.getByText('تم تأكيد الدفع')).toHaveCount(0);
});

test('a paid:false payload never shows success', async ({ page }) => {
  await page.route('**/api/order/session/**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ paid: false })
    })
  );
  await page.goto('/booking-confirmed/?session_id=cs_unpaid');
  await expect(page.getByText('تعذّر التحقق من حالة الدفع')).toBeVisible();
  await expect(page.getByText('تم تأكيد الدفع')).toHaveCount(0);
});

test('backend failures are reported, not treated as success', async ({ page }) => {
  await page.route('**/api/order/session/**', (route) => route.abort());
  await page.goto('/booking-confirmed/?session_id=cs_error');
  await expect(page.getByText('تعذّر التحقق من حالة الدفع')).toBeVisible();
  await expect(page.getByText('تم تأكيد الدفع')).toHaveCount(0);
});

test('a cancelled return is explicit', async ({ page }) => {
  await page.goto('/booking-confirmed/?cancelled=1');
  await expect(page.getByText('لم يكتمل الدفع')).toBeVisible();
});

test('direct access without a session id is safe', async ({ page }) => {
  await page.goto('/booking-confirmed/');
  await expect(page.getByText('حالة الحجز')).toBeVisible();
  await expect(page.getByText('تم تأكيد الدفع')).toHaveCount(0);
});

test('refresh re-verifies against the backend', async ({ page }) => {
  let calls = 0;
  await page.route('**/api/order/session/**', (route) => {
    calls += 1;
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(paid)
    });
  });
  await page.goto('/booking-confirmed/?session_id=cs_test_123');
  await expect(page.getByTestId('confirmed-reference')).toBeVisible();
  await page.reload();
  await expect(page.getByTestId('confirmed-reference')).toBeVisible();
  expect(calls).toBe(2);
});
