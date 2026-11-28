import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  testMatch: 'ui.spec.mjs',
  timeout: 30_000,
  expect: { timeout: 5_000 },
  fullyParallel: false,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:7798',
    viewport: { width: 1440, height: 900 },
    screenshot: 'off',
    video: 'off',
    trace: 'off',
    hasTouch: true,
  },
  webServer: {
    command: 'node test-server.mjs --port 7798 --fixture fixture.json',
    cwd: '.',
    port: 7798,
    reuseExistingServer: true,
    timeout: 15_000,
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, hasTouch: false } },
    { name: 'phone',   use: { ...devices['Desktop Chrome'], viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: false, userAgent: devices['Desktop Chrome'].userAgent + ' Mobile' } },
  ],
});
