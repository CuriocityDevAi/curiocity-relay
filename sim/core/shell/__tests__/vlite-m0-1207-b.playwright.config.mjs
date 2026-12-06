// M0-1207-B · 화면 단위 타임라인 · 보내기 상태 머신 자기 검증 config.
import { defineConfig } from '@playwright/test';

const PORT = parseInt(process.env.SIM_PORT ?? '8197', 10);

export default defineConfig({
  testDir: '.',
  testMatch: /vlite-m0-1207-b\.e2e\.spec\.mjs/,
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
