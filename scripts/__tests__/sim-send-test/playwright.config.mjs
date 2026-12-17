// M0-1217-X · 설계심 "시험으로 보내기" — 시험 말풍선은 채널 _test/ 자리로 (감시 장치가 일감을 안 만든다).
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  globalSetup: '../own-stack.mjs', // 새 DB · 빈 시험 채널(로컬 bare) 로 한 벌 띄운다 — 실채널 · 상시 서버 무접촉
  testMatch: /send-test\.e2e\.spec\.mjs/,
  timeout: 150_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: { baseURL: `http://127.0.0.1:${process.env.SIM_PORT ?? 8196}`, viewport: { width: 1440, height: 1000 } },
});
