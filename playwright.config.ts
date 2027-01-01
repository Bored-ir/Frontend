import { defineConfig, devices } from '@playwright/test';

const browserChannel = process.env.PLAYWRIGHT_CHROMIUM_CHANNEL;
if (browserChannel && browserChannel !== 'chrome' && browserChannel !== 'msedge') {
  throw new Error('PLAYWRIGHT_CHROMIUM_CHANNEL must be unset, chrome or msedge.');
}

export default defineConfig({
  testDir: './tests/e2e',
  testMatch: '**/*.spec.ts',
  forbidOnly: true,
  retries: 0,
  // Each case owns its browser context and evidence paths; keep both projects moving.
  workers: 2,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    ...(browserChannel ? { channel: browserChannel } : {}),
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:4173',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'chromium-desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'chromium-mobile', use: { ...devices['Pixel 7'] } },
  ],
});
