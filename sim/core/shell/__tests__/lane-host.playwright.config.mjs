// M0-1219-C · 실행: npx playwright test -c sim/core/shell/__tests__/lane-host.playwright.config.mjs
// 상시 서버(8094/8095)를 쓰지 않는다 — 시험이 빈 포트에 설계심 서버를 스스로 띄운다. LANE_HOST_SHOT 을 주면 화면 사진을 그 폴더에 남긴다.
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.', testMatch: /lane-host\.e2e\.spec\.mjs/, timeout: 60_000, expect: { timeout: 10_000 },
  fullyParallel: false, workers: 1, retries: 0, reporter: [['list']], outputDir: process.env.LANE_HOST_OUT || 'test-results',
  use: { viewport: { width: 1440, height: 1000 } },
});
