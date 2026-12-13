// M3-1212-J · 실제 앱에서 걷고 승인 → 만들어진 대본을 그대로 실행.
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  globalSetup: '../own-stack.mjs', // 따로 안 주면 새 DB · 빈 채널로 한 벌 띄운다
  testMatch: /live\.e2e\.spec\.mjs/,
  timeout: 300_000,
  expect: { timeout: 15_000 },
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: { viewport: { width: 1440, height: 1000 } },
});
