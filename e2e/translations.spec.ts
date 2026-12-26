import { expect, test } from '@playwright/test';

const localeRoutes = [
  '/en/',
  '/en/ecommerce/',
  '/en/ventures/',
  '/en/group/',
  '/en/restaurant/',
  '/en/privacy/',
  '/en/terms/',
  '/en/travel-guide/',
  '/ms/',
  '/ms/ecommerce/',
  '/ms/ventures/',
  '/ms/group/',
  '/ms/restaurant/',
  '/ms/privacy/',
  '/ms/terms/',
  '/ms/travel-guide/'
];

for (const route of localeRoutes) {
  test(`no Arabic fallback content on ${route}`, async ({ page }) => {
    await page.goto(route);
    const arabic = await page.evaluate(() => {
      const found = new Set<string>();
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let node: Node | null;
      while ((node = walker.nextNode())) {
        const text = node.nodeValue?.trim();
        if (!text || !/[\u0600-\u06FF]/.test(text)) continue;
        const el = node.parentElement;
        // Not visible text: script payload, decorative glyphs, language names (shown in their own language)
        if (
          !el ||
          el.closest('script') ||
          el.closest('style') ||
          el.closest('select') ||
          el.closest('[aria-hidden="true"]')
        )
          continue;
        found.add(text.slice(0, 90));
      }
      return [...found];
    });
    expect(arabic).toEqual([]);
  });
}

test('page metadata is translated on locale routes', async ({ page }) => {
  await page.goto('/en/ecommerce/');
  expect(await page.title()).not.toMatch(/[\u0600-\u06FF]/);
  const description = await page.locator('meta[name="description"]').getAttribute('content');
  expect(description ?? '').not.toMatch(/[\u0600-\u06FF]/);
});

for (const route of ['/en/', '/ms/']) {
  test(`interactive states stay translated on ${route}`, async ({ page }) => {
    await page.goto(route);

    // Pricing summary after choosing a package
    await page.locator('[data-product-id="malaysia-0"] button').click();
    const summary = await page.locator('#book').evaluate((root) => {
      const found = new Set<string>();
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      let node: Node | null;
      while ((node = walker.nextNode())) {
        const text = node.nodeValue?.trim();
        if (text && /[\u0600-\u06FF]/.test(text)) found.add(text.slice(0, 90));
      }
      return [...found];
    });
    expect(summary).toEqual([]);

    // Quote-form validation message (guests only need a valid email)
    await page.locator('#qEmail').fill('not-an-email');
    await page.locator('#qSubmit').click();
    const error = await page.locator('#qError').innerText();
    expect(error).not.toMatch(/[\u0600-\u06FF]/);
  });
}
