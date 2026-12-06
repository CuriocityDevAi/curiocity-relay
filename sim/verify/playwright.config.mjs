import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  testMatch: /kyu-walkthrough\.spec\.mjs|serve-double-start\.spec\.mjs|assemble-per-port\.spec\.mjs|m0-1206-b-unmapped-overlay-coords\.spec\.mjs/,
  timeout: 90_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:8095',
    viewport: { width: 1440, height: 900 },
    screenshot: 'only-on-failure',
    video: 'off',
    trace: 'off',
  },
});
