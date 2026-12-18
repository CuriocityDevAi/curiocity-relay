// M2-1218-A · 이벤트 레인 작은 e2e. 실행: cd sim/core/shell/lanes/events/__tests__ && npm i && npx playwright test -c events-lane.playwright.config.mjs
// 설계심 상시 서버(8094/8095)를 쓰지 않는다 — 시험이 빈 포트(0)에 정적 서버를 스스로 띄운다.
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  testMatch: /events-lane\.e2e\.spec\.mjs/,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  retries: 0,
  reporter: [['list']],
  outputDir: process.env.EVENTS_LANE_OUT || 'test-results',
  use: { screenshot: 'only-on-failure', video: 'off', trace: 'off' },
});
