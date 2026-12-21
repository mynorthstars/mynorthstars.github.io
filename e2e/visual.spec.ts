// Visual review captures (not assertions): writes screenshots for each
// viewport project into ./review/ so the layouts can be inspected by eye.
import { test } from '@playwright/test';

const pages: Array<[string, string]> = [
  ['ar-home', '/'],
  ['ar-ecommerce', '/ecommerce/'],
  ['ar-ventures', '/ventures/'],
  ['ar-group', '/group/'],
  ['en-home', '/en/'],
  ['en-ecommerce', '/en/ecommerce/'],
  ['ms-home', '/ms/'],
  ['ms-ventures', '/ms/ventures/']
];

for (const [name, path] of pages) {
  test(`capture ${name}`, async ({ page }, testInfo) => {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    await page.screenshot({
      path: `review/${testInfo.project.name}-${name}.png`,
      fullPage: false
    });
  });
}
