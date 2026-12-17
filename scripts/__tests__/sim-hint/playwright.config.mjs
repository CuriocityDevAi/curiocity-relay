// M0-1217-Y · 설계심 머리줄 안내 — 잘리지 않는 한 줄 + [? 전체 안내].
// 앱 설정마다 project 하나 (meros-pos-cd · sample-toy) — 띄우기는 타임라인 고르기 e2e 의 app-stacks.mjs 를 같이 쓴다.
import { defineConfig } from '@playwright/test';
import { appProjects } from '../sim-flow2-timeline-select/app-stacks.mjs';

export default defineConfig({
  testDir: '.',
  globalSetup: '../sim-flow2-timeline-select/app-stacks.mjs', // 따로 안 주면 앱마다 새 DB(또는 앱 서버) · 빈 채널로 한 벌 띄운다
  testMatch: /hint\.e2e\.spec\.mjs/,
  timeout: 150_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  projects: appProjects(),
});
