// Chin-Chao package-selector assistant.
// The live test downloads a real ~500MB model from the Hugging Face Hub and
// runs WebGPU inference – it needs the system Chrome (channel: 'chrome') and
// a GPU. It runs only in the dedicated `chin-chao` Playwright project.
//
// A persistent Chrome profile is reused so the model cache (Cache API)
// survives between runs instead of downloading the model every time.
import os from 'node:os';
import path from 'node:path';

import { chromium, expect, test as base } from '@playwright/test';
import type { BrowserContext, Page } from '@playwright/test';

const PROFILE_DIR = path.join(os.tmpdir(), 'chin-chao-chrome-profile');

const test = base.extend<{ page: Page }>({
  // Playwright requires the fixtures argument to be destructured (even unused).
  // eslint-disable-next-line no-empty-pattern
  context: async ({}, use, testInfo) => {
    const context: BrowserContext = await chromium.launchPersistentContext(PROFILE_DIR, {
      channel: 'chrome',
      headless: false,
      viewport: { width: 1280, height: 720 },
      baseURL: testInfo.project.use.baseURL
    });
    await use(context);
    await context.close();
  },
  page: async ({ context }, use) => {
    const page = context.pages()[0] ?? (await context.newPage());
    page.on('console', (msg) => {
      if (msg.type() === 'error') console.log('[browser console]', msg.text());
    });
    await use(page);
  }
});

test('stays a plain website – no PWA manifest or service worker', async ({ page }) => {
  await page.goto('/');
  expect(await page.locator('link[rel="manifest"]').count()).toBe(0);
  const hasController = await page.evaluate(() =>
    'serviceWorker' in navigator ? Boolean(navigator.serviceWorker.controller) : false
  );
  expect(hasController).toBe(false);
});

test('Chin-Chao loads the model and recommends a package', async ({ page }) => {
  await page.goto('/');

  await page.getByTestId('chin-chao-launcher').click();
  await page.getByTestId('chin-chao-start').click();

  // Either the model becomes ready (input appears) or the fallback screen shows.
  const input = page.getByTestId('chin-chao-input');
  const fallback = page.getByTestId('chin-chao-fallback');
  await expect(input.or(fallback)).toBeVisible({ timeout: 20 * 60 * 1000 });
  // For the live test the model MUST load – no silent fallback.
  await expect(fallback).toHaveCount(0);

  await input.fill(
    'أريد باقة عائلية إلى ماليزيا لمدة أسبوع تقريبًا، ميزانيتي حول 5000 رنجت. ماذا تنصح؟'
  );
  await page.getByTestId('chin-chao-send').click();

  // The greeting is message #1; the answer is only appended when generation ends.
  await expect(page.getByTestId('assistant-message')).toHaveCount(2, {
    timeout: 10 * 60 * 1000
  });

  const answer = page.getByTestId('assistant-message').last();
  await expect(answer).not.toBeEmpty();
  // It must talk about one of the catalogue destinations or a price.
  await expect(answer).toContainText(/ماليزيا|تايلاند|إندونيسيا|سنغافورة|تركيا|RM|رنجت/);

  // Recommendation chips are rendered when the reply names a catalogue package.
  const chips = await page.getByTestId('package-chip').count();
  test.info().annotations.push({ type: 'package chips', description: String(chips) });
});
