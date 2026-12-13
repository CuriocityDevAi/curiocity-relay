// M3-1213-C · 승인에 남은 재료만으로 다시 걸을 수 있는지 (실제 앱).
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  globalSetup: '../own-stack.mjs', // 따로 안 주면 새 DB · 빈 채널로 한 벌 띄운다
  metadata: { ownStack: ['fresh'] },
  testMatch: /material\.e2e\.spec\.mjs/,
  timeout: 420_000,
  expect: { timeout: 20_000 },
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: { viewport: { width: 1440, height: 1000 }, actionTimeout: 30_000, screenshot: 'only-on-failure' }, // 앞 손님이 남아 버튼이 잠기면 바로 빨강
});
