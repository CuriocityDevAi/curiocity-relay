// M2-1217-AN · 같은 레인 시험을 sample-toy 설정(레인 id · label 이 전혀 다른 견본 앱)으로 돈다 — 앱 이름이 시험에 박히지 않았다는 확인.
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  globalSetup: './sample-toy-stack.mjs',
  testMatch: /lanes\.e2e\.spec\.mjs/,
  timeout: 60_000,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: { baseURL: `http://127.0.0.1:${process.env.SIM_PORT ?? '0'}` },
});
