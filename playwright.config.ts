import { defineConfig, devices } from '@playwright/test';

const PORT = 4321;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: 'on-first-retry'
  },
  webServer: {
    command: `node scripts/serve-out.mjs apps/web/out ${PORT}`,
    url: `http://127.0.0.1:${PORT}/`,
    reuseExistingServer: !process.env.CI,
    timeout: 30000
  },
  projects: [
    {
      name: 'desktop',
      testIgnore: ['chin-chao.spec.ts', 'staff-call.spec.ts'],
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 720 } }
    },
    {
      name: 'tablet',
      testIgnore: ['chin-chao.spec.ts', 'staff-call.spec.ts'],
      use: { ...devices['Desktop Chrome'], viewport: { width: 768, height: 1024 } }
    },
    {
      name: 'mobile',
      testIgnore: ['chin-chao.spec.ts', 'staff-call.spec.ts'],
      use: { ...devices['Pixel 7'] }
    },
    // The two projects below need extra resources (a local Worker + a 500 MB
    // model download), so they only run when E2E_HEAVY=1:
    //   E2E_HEAVY=1 pnpm test:e2e --project=chin-chao
    ...(process.env.E2E_HEAVY === '1'
      ? [
          {
            // Staff call media test – system Chrome with synthetic camera/mic.
            // Needs the local Worker (wrangler.e2e.toml) and a build with
            // NEXT_PUBLIC_ADMIN_API pointing at it. See e2e/staff-call.spec.ts.
            name: 'calls',
            testMatch: 'staff-call.spec.ts',
            timeout: 4 * 60 * 1000,
            use: {
              ...devices['Desktop Chrome'],
              channel: 'chrome',
              permissions: ['camera', 'microphone'],
              launchOptions: {
                args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream']
              }
            }
          },
          {
            // Live WebGPU inference test – needs the system Chrome (WebGPU is
            // not exposed by Playwright's bundled Chromium). Slow: loads a real
            // model.
            name: 'chin-chao',
            testMatch: 'chin-chao.spec.ts',
            timeout: 25 * 60 * 1000,
            use: {
              ...devices['Desktop Chrome'],
              channel: 'chrome',
              viewport: { width: 1280, height: 720 }
            }
          }
        ]
      : [])
  ]
});
