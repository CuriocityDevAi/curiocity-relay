// M0-1207-O · R077 회귀 테스트 config — 보냄 → 초기화 → 새 말풍선 → 보냄 성공.
import { defineConfig } from '@playwright/test';

const PORT = parseInt(process.env.SIM_PORT ?? '8197', 10);

export default defineConfig({
  testDir: '.',
  testMatch: /vlite-m0-1207-o-r077\.e2e\.spec\.mjs/,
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
