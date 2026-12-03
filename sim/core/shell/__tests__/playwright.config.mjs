import { defineConfig } from '@playwright/test';

const PORT = parseInt(process.env.SIM_PORT ?? '18095', 10);

export default defineConfig({
  testDir: '.',
  testMatch: /shell\.m3-1201-f\.e2e\.spec\.mjs/,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    viewport: { width: 1440, height: 900 },
    screenshot: 'only-on-failure',
    video: 'off',
    trace: 'off',
  },
});
