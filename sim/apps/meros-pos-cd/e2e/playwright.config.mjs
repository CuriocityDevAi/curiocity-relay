// R-α5b · M0-1201-Q · MEROS 세 구성 (pos | cd | pos,cd) Playwright 설정.
import { defineConfig } from '@playwright/test';

const SHELL_PORT = Number(process.env.SHELL_PORT ?? 8096);

export default defineConfig({
  testDir: '.',
  testMatch: /lanes\.spec\.mjs/,
  timeout: 300_000,            // storeport 상호작용 포함 — admin 토큰 로드·주문 생성 여유.
  expect: { timeout: 30_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: `http://127.0.0.1:${SHELL_PORT}`,
    viewport: { width: 1440, height: 900 },
    screenshot: 'only-on-failure',
    video: 'off',
    trace: 'off',
  },
});
