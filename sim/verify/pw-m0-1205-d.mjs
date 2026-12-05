import { defineConfig } from '@playwright/test';
import { fileURLToPath } from 'url';
export default defineConfig({
  testDir: fileURLToPath(new URL('.', import.meta.url)),
  testMatch: /m0-1205-d-scenario-path\.spec\.mjs/,
  timeout: 90_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:8197',
    viewport: { width: 1440, height: 900 },
  },
});
