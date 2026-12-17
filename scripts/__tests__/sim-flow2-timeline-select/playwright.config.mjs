// M2-1217-AE · 설계심 2단계 일감 C — 타임라인 Shift+클릭 · Shift+드래그 선택 · 박스 💬N.
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  globalSetup: '../own-stack.mjs', // 따로 안 주면 새 DB · 빈 채널로 한 벌 띄운다
  testMatch: /stage2-timeline-select\.e2e\.spec\.mjs/,
  timeout: 150_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: { baseURL: `http://127.0.0.1:${process.env.SIM_PORT ?? 8196}`, viewport: { width: 1440, height: 1000 } },
});
