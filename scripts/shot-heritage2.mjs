import { chromium } from '@playwright/test';

const base = 'http://127.0.0.1:4399';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 950 } });
await page.goto(base + '/en/ecommerce/heritage/', { waitUntil: 'networkidle' });
for (const id of ['home', 'kids']) {
  await page.locator('#' + id).scrollIntoViewIfNeeded();
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `review/heritage-${id}.png` });
  console.log('captured', id);
}
await browser.close();
