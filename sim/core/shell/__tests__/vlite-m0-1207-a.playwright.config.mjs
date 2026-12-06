// M0-1207-A · 경로 초기화 + 승인 대기 한 줄화 자기 검증 config.
import { defineConfig } from '@playwright/test';

const PORT = parseInt(process.env.SIM_PORT ?? '8095', 10);

export default defineConfig({
  testDir: '.',
  testMatch: /vlite-m0-1207-a-path-reset\.e2e\.spec\.mjs/,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    screenshot: 'only-on-failure',
    video: 'off',
    trace: 'off',
  },
});
