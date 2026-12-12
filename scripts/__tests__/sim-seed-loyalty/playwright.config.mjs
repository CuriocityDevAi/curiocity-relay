// M2-1212-G · seed 적립 E2E. 상시 서버 밖의 새 시험 DB 에서만 실행 (사전 명령은 spec 머리 참조).
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  testMatch: /seed-loyalty\.e2e\.spec\.mjs/,
  timeout: 150_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
});
