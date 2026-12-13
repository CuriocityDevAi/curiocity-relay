// M3-1212-C · 승인 팝업 자동 판정 · 시험용 QR · 말풍선 첨부/ON·OFF.
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  globalSetup: '../own-stack.mjs', // 따로 안 주면 새 DB · 빈 채널로 한 벌 띄운다
  metadata: { ownStack: ['off'] },
  testMatch: /approval\.e2e\.spec\.mjs/,
  timeout: 120_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: { viewport: { width: 1440, height: 1000 } },
});
