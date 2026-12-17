// M0-1217-Z · 말풍선 창 — Esc 남긴 글은 같은 단계 · 같은 대상에서만 · 창 크기/스크롤 때 자리 다시 잡기 · 대상 상한 안내.
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  globalSetup: '../own-stack.mjs', // 따로 안 주면 새 DB · 빈 채널로 한 벌 띄운다 (실채널 · 상시 서버에 안 쓴다)
  testMatch: /popover-follow\.e2e\.spec\.mjs/,
  timeout: 150_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: { baseURL: `http://127.0.0.1:${process.env.SIM_PORT ?? 8196}`, viewport: { width: 1440, height: 1000 } },
});
