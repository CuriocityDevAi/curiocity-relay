// M3-1217-MA · 설계심 2단계 일감 D — 말풍선 없이도 실패 저장 창에서 바로 쓰기.
// M3-1217-R · 앱 설정마다 project 하나 (meros-pos-cd · sample-toy) — 고른 project 의 앱만 띄운다.
import { defineConfig } from '@playwright/test';
import { appProjects } from '../sim-flow2-timeline-select/app-stacks.mjs';

export default defineConfig({
  testDir: '.',
  globalSetup: '../sim-flow2-timeline-select/app-stacks.mjs', // 따로 안 주면 앱마다 새 DB(또는 앱 서버) · 빈 채널로 한 벌 띄운다
  testMatch: /stage2-fail-direct\.e2e\.spec\.mjs/,
  timeout: 150_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  projects: appProjects(),
});
