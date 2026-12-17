// M1-1217-AD · 사이드바 재구성 시험을 견본 앱(sample-toy · 레인 2개 · 바깥 주소 레인)으로도 한 번 — 앱 이름 · 레인 수를 가정하지 않는지.
// 실행: npx playwright test -c scripts/__tests__/sim-flow2-sidebar/playwright.sample-toy.config.mjs
//   (sim-flow2-timeline-select/app-stacks.mjs 가 앱 서버 + 빈 포트의 설계심 셸 + 빈 채널을 띄운다 · 상시 서버 · 실채널 안 씀)
import { defineConfig } from '@playwright/test';
import { appProjects } from '../sim-flow2-timeline-select/app-stacks.mjs';

export default defineConfig({
  testDir: '.',
  globalSetup: '../sim-flow2-timeline-select/app-stacks.mjs',
  testMatch: /stage2-sidebar-reorg\.e2e\.spec\.mjs/,
  timeout: 120_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  projects: appProjects().filter((p) => p.name === 'sample-toy'),
});
