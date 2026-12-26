// Admin panel smoke tests: login page accessibility, the unauthenticated
// redirect, and a logged-in page render with a mocked admin API.
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const SUPER_ADMIN = {
  id: 'u1',
  email: 'boss@northstars.my',
  role: 'super_admin',
  business: 'group',
  permissions: []
};

test('admin login page renders with no accessibility violations', async ({ page }) => {
  await page.goto('/admin/login/');
  await expect(page.locator('#adminEmail')).toBeVisible();
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
});

test('an unauthenticated admin page redirects to the login screen', async ({ page }) => {
  await page.route('**/api/admin/auth/me', (route) =>
    route.fulfill({
      status: 401,
      contentType: 'application/json',
      body: JSON.stringify({ error: 'unauthenticated' })
    })
  );
  await page.goto('/admin/dashboard/');
  await expect(page).toHaveURL(/\/admin\/login\/?$/);
});

test('a signed-in admin sees the users page (cookie session path)', async ({ page }) => {
  await page.addInitScript((user) => {
    localStorage.setItem('ns_admin_user', JSON.stringify(user));
  }, SUPER_ADMIN);
  await page.route('**/api/admin/users', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        users: [
          {
            id: 'u1',
            email: 'boss@northstars.my',
            name: 'Boss',
            role: 'super_admin',
            business: 'group',
            is_active: 1,
            created_at: '2026-01-01'
          }
        ]
      })
    })
  );
  await page.route('**/api/admin/security/ip-allowlist', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ allowlist: '', current_ip: '127.0.0.1' })
    })
  );
  await page.route('**/api/admin/permissions', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '{}' })
  );
  await page.goto('/admin/users/');
  await expect(page.getByText('boss@northstars.my')).toBeVisible();
});
