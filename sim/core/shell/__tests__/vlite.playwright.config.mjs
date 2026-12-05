import { defineConfig } from '@playwright/test';

const PORT = parseInt(process.env.SIM_PORT ?? '8095', 10);

export default defineConfig({
  testDir: '.',
  testMatch: /vlite-r1-timeline\.e2e\.spec\.mjs/,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    screenshot: 'only-on-failure',
    video: 'off',
    trace: 'off',
  },
});
