import { defineConfig, devices } from '@playwright/test';

const PORT = 4321;
const LEGACY_PORT = 4322;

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
  webServer: [
    {
      command: `node scripts/serve-out.mjs apps/web/out ${PORT}`,
      url: `http://127.0.0.1:${PORT}/`,
      reuseExistingServer: !process.env.CI,
      timeout: 30000
    },
    {
      // The legacy static site – the reference implementation
      command: `node scripts/serve-out.mjs . ${LEGACY_PORT}`,
      url: `http://127.0.0.1:${LEGACY_PORT}/`,
      reuseExistingServer: !process.env.CI,
      timeout: 30000
    }
  ],
  projects: [
    {
      name: 'desktop',
      testIgnore: 'legacy/**',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 720 } }
    },
    {
      name: 'tablet',
      testIgnore: 'legacy/**',
      use: { ...devices['Desktop Chrome'], viewport: { width: 768, height: 1024 } }
    },
    { name: 'mobile', testIgnore: 'legacy/**', use: { ...devices['Pixel 7'] } },
    {
      // Baseline regression against the production Travel site (local copy)
      name: 'legacy',
      testMatch: 'legacy/**',
      use: {
        ...devices['Desktop Chrome'],
        baseURL: `http://127.0.0.1:${LEGACY_PORT}`,
        locale: 'ar'
      }
    }
  ]
});
