import { expect, test } from '@playwright/test';

const localeRoutes = [
  '/en/',
  '/en/ecommerce/',
  '/en/ventures/',
  '/en/group/',
  '/ms/',
  '/ms/ecommerce/',
  '/ms/ventures/',
  '/ms/group/'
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
