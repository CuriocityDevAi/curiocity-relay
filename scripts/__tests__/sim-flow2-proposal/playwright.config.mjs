// M2-1213-AM (D8) · 화면 제안.
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  globalSetup: '../own-stack.mjs', // 따로 안 주면 새 DB · 빈 채널로 한 벌 띄운다
  testMatch: /proposal\.e2e\.spec\.mjs/,
  timeout: 120_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: { baseURL: `http://127.0.0.1:${process.env.SIM_PORT ?? 8196}`, viewport: { width: 1440, height: 1000 } },
});
