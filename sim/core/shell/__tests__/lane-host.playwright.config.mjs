// M0-1219-C · 실행: npx playwright test -c sim/core/shell/__tests__/lane-host.playwright.config.mjs
// 상시 서버(8094/8095)를 쓰지 않는다 — 시험이 빈 포트에 설계심 서버를 스스로 띄운다. LANE_HOST_SHOT 을 주면 화면 사진을 그 폴더에 남긴다.
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.', testMatch: /lane-(host|up|wrap|download)\.e2e\.spec\.mjs/, timeout: 60_000, expect: { timeout: 10_000 },
  fullyParallel: false, workers: 1, retries: 0, reporter: [['list']], outputDir: process.env.LANE_HOST_OUT || 'test-results',
  use: { viewport: { width: 1440, height: 1000 } },
  projects: [ // Kyu 는 Safari 로 본다 — 칸이 떴는지 보는 시험은 WebKit 으로도 (M2-1219-AW). 처음 한 번: npx playwright install webkit
    //   retries: WebKit 이 주소를 열기도 전에 첫 빈 화면에서 가끔 멈춘다(설계심과 무관 · 프로토콜 기록으로 확인).
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'webkit', use: { browserName: 'webkit' }, testMatch: /lane-(up|wrap|download)\.e2e\.spec\.mjs/, timeout: 30_000, retries: 2 },
  ],
});
