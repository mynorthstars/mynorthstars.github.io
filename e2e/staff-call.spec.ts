// Staff WebRTC call media test.
// Runs in the `calls` Playwright project (system Chrome + fake media devices)
// against a LOCAL Worker (wrangler.e2e.toml, port 8787) and the local static
// export built with NEXT_PUBLIC_ADMIN_API=http://127.0.0.1:8787/api/admin.
//
// Prerequisites (see PENDING.md):
//   1. wrangler dev -c wrangler.e2e.toml --port 8787   (local D1/KV)
//   2. node scripts/seed-call-e2e.mjs + wrangler d1 execute ... --file=<sql>
//   3. NEXT_PUBLIC_ADMIN_API=... next build
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

const TOKEN_CALLER = 'e2e-caller-token';
const TOKEN_CALLEE = 'e2e-callee-token';
const TOKEN_CAROL = 'e2e-carol-token';
const USER_CALLER = { id: 'usr_caller', email: 'caller@test.local', role: 'staff' };
const USER_CALLEE = { id: 'usr_callee', email: 'callee@test.local', role: 'staff' };
const USER_CAROL = { id: 'usr_carol', email: 'carol@test.local', role: 'staff' };

async function signIn(page: Page, token: string, user: object) {
  await page.addInitScript(
    ([tok, usr]) => {
      localStorage.setItem('ns_admin_token', tok as string);
      localStorage.setItem('ns_admin_user', usr as string);
      localStorage.setItem('ns_admin_expires', new Date(Date.now() + 3600_000).toISOString());
      localStorage.setItem('ns_admin_lang', 'ar');
    },
    [token, JSON.stringify(user)]
  );
}

async function openThread(page: Page) {
  await page.goto('/admin/chat/');
  await page.getByRole('button', { name: /E2E Call Thread/ }).click();
}

test('staff video call connects and renders the remote video', async ({ browser }) => {
  test.setTimeout(240_000);

  const callerContext = await browser.newContext({ permissions: ['camera', 'microphone'] });
  const calleeContext = await browser.newContext({ permissions: ['camera', 'microphone'] });
  const callerPage = await callerContext.newPage();
  const calleePage = await calleeContext.newPage();

  await signIn(callerPage, TOKEN_CALLER, USER_CALLER);
  await signIn(calleePage, TOKEN_CALLEE, USER_CALLEE);
  await openThread(callerPage);
  await openThread(calleePage);

  // Caller starts a video call.
  await callerPage.getByRole('button', { name: 'مكالمة فيديو' }).click();

  // The callee is notified by polling and accepts.
  await expect(calleePage.getByText(/مكالمة واردة/)).toBeVisible({ timeout: 30_000 });
  await calleePage.getByRole('button', { name: /قبول/ }).click();

  // Both sides receive a remote video track with real frames.
  for (const [label, page] of [
    ['caller', callerPage],
    ['callee', calleePage]
  ] as const) {
    const video = page.getByTestId('remote-video');
    await expect(video, label).toBeAttached({ timeout: 60_000 });
    await expect
      .poll(async () => video.evaluate((v: HTMLVideoElement) => v.videoWidth), {
        timeout: 90_000,
        message: `${label} remote video frames`
      })
      .toBeGreaterThan(0);
  }

  // Hang up and the overlay disappears.
  await callerPage.getByRole('button', { name: /إنهاء/ }).click();
  await expect(callerPage.getByTestId('call-overlay')).toHaveCount(0);

  await callerContext.close();
  await calleeContext.close();
});

test('group video call connects three participants (mesh)', async ({ browser }) => {
  test.setTimeout(6 * 60 * 1000);

  const users = [
    { token: TOKEN_CALLER, user: USER_CALLER },
    { token: TOKEN_CALLEE, user: USER_CALLEE },
    { token: TOKEN_CAROL, user: USER_CAROL }
  ];
  const sessions: Array<{ page: Page; close: () => Promise<void> }> = [];
  for (const { token, user } of users) {
    const context = await browser.newContext({ permissions: ['camera', 'microphone'] });
    const page = await context.newPage();
    page.on('console', (msg) => {
      if (msg.type() === 'error') console.log(`[${user.email}]`, msg.text());
    });
    await signIn(page, token, user);
    await page.goto('/admin/chat/');
    await page.getByRole('button', { name: /E2E Group Call Thread/ }).click();
    sessions.push({ page, close: () => context.close() });
  }

  // Everyone joins the same video room.
  for (const { page } of sessions) {
    await page.getByRole('button', { name: 'مكالمة جماعية (video)' }).click();
    await expect(page.getByTestId('group-call-overlay')).toBeVisible({ timeout: 30_000 });
  }

  // Every participant sees the other two with real video frames.
  for (const [index, { page }] of sessions.entries()) {
    const tiles = page.getByTestId('group-remote-video');
    await expect(tiles, `participant ${index} tiles`).toHaveCount(2, { timeout: 90_000 });
    for (let tile = 0; tile < 2; tile++) {
      await expect
        .poll(async () => tiles.nth(tile).evaluate((v: HTMLVideoElement) => v.videoWidth), {
          timeout: 90_000,
          message: `participant ${index} tile ${tile} frames`
        })
        .toBeGreaterThan(0);
    }
  }

  // The first participant leaves and the others keep their call.
  await sessions[0].page.getByTestId('group-call-leave').click();
  await expect(sessions[0].page.getByTestId('group-call-overlay')).toHaveCount(0);

  // Leave the room so the next run starts clean.
  for (const { page } of sessions.slice(1)) {
    await page
      .getByTestId('group-call-leave')
      .click({ timeout: 5000 })
      .catch(() => {});
  }

  for (const session of sessions) await session.close();
});
