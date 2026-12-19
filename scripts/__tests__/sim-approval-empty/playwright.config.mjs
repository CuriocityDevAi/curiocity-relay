// M2-1219-A · 확인할 값이 없는 길은 정답지에 들어가지 않게 — 앱 설정마다 project 하나 (sim-flow2-timeline-select/app-stacks.mjs).
import { defineConfig } from '@playwright/test';
import { appProjects } from '../sim-flow2-timeline-select/app-stacks.mjs';

export default defineConfig({
  testDir: '.',
  globalSetup: '../sim-flow2-timeline-select/app-stacks.mjs', // 따로 안 주면 앱마다 새 DB(또는 앱 서버) · 빈 채널로 한 벌 띄운다
  testMatch: /approval-empty\.e2e\.spec\.mjs/,
  timeout: 150_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  projects: appProjects(),
});
