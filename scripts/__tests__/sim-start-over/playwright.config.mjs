// M0-1219-A · [새 길 시작] · [버리기] · [실패로 종료] 뒤 앱이 정말 처음 화면으로 돌아가는가 (진짜 앱 · 새 DB).
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  globalSetup: '../own-stack.mjs', // 새 DB · 빈 채널로 한 벌 띄운다 — 떠 있는 서버 · 실채널에 쓰지 않는다
  testMatch: /start-over\.e2e\.spec\.mjs/,
  timeout: 150_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: { baseURL: `http://127.0.0.1:${process.env.SIM_PORT ?? 8196}`, viewport: { width: 1440, height: 1000 } },
});
