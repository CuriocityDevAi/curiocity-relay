// M2-1217-AO · 동작이 없는 레인도 화면이 바뀌면 타임라인 박스가 선다 · 감시 장치 전 옛 말풍선은 회색 "이전 기록".
// 앱 설정마다 project 하나 — ../sim-flow2-timeline-select/app-stacks.mjs 그대로 (고른 앱만 한 벌 띄움).
import { defineConfig } from '@playwright/test';
import { appProjects } from '../sim-flow2-timeline-select/app-stacks.mjs';

export default defineConfig({
  testDir: '.',
  globalSetup: '../sim-flow2-timeline-select/app-stacks.mjs',
  testMatch: /timeline-passive\.e2e\.spec\.mjs/,
  timeout: 150_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  projects: appProjects(),
});
