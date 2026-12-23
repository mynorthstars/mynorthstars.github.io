import { chromium } from '@playwright/test';

const base = 'http://127.0.0.1:4399';
const browser = await chromium.launch();
const shots = [
  { name: 'heritage-ar', path: '/ecommerce/heritage/', w: 1440, h: 900 },
  { name: 'heritage-en', path: '/en/ecommerce/heritage/', w: 1440, h: 900 },
  { name: 'heritage-mobile', path: '/ecommerce/heritage/', w: 390, h: 844 },
  { name: 'group-ar', path: '/group/', w: 1440, h: 900 }
];
for (const shot of shots) {
  const page = await browser.newPage({ viewport: { width: shot.w, height: shot.h } });
  await page.goto(base + shot.path, { waitUntil: 'networkidle' });
  await page.screenshot({ path: `review/${shot.name}.png`, fullPage: shot.name !== 'heritage-ar' });
  await page.close();
  console.log('captured', shot.name);
}
await browser.close();
