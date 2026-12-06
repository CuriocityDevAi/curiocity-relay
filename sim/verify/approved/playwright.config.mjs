// v-lite R3 §[REQ 1]: 승인된 경로 회귀 대본 전용 Playwright config.
// 생성 파일 (`<path_id>.spec.mjs`) 을 모두 testMatch 로 포함.
import { defineConfig } from '@playwright/test';

const PORT = parseInt(process.env.SIM_PORT ?? '8095', 10);

export default defineConfig({
  testDir: '.',
  testMatch: /.*\.spec\.mjs$/,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    screenshot: 'only-on-failure',
    video: 'off',
    trace: 'off',
  },
});
