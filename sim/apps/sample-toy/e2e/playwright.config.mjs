import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  testMatch: /lanes\.spec\.mjs/,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:8096',
    viewport: { width: 1200, height: 800 },
    screenshot: 'only-on-failure',
    video: 'off',
    trace: 'off',
  },
});
