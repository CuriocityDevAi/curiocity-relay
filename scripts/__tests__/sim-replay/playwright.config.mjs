// M3-1213-G · 무인 재생기를 실제 앱으로: 걷고 승인 → 명령 하나로 새 DB 에서 재생.
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  globalSetup: '../own-stack.mjs',
  testMatch: /replay\.e2e\.spec\.mjs/,
  timeout: 600_000,
  expect: { timeout: 20_000 },
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: { viewport: { width: 1440, height: 1000 }, actionTimeout: 30_000, screenshot: 'only-on-failure' },
});
