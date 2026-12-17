// M3-1212-B · 클릭 1 = 단계 1 · 설계심 조작 = 단계 0 · 프레임 위치 불변 · /cd 리다이렉트.
import { defineConfig } from '@playwright/test';

const PORT = parseInt(process.env.SIM_PORT ?? '8197', 10);

export default defineConfig({
  testDir: '.',
  globalSetup: '../own-stack.mjs', // 따로 안 주면 새 DB · 빈 채널로 한 벌 띄운다 (실채널 · 상시 서버에 안 쓴다)
  testMatch: /(timeline|lanes)\.e2e\.spec\.mjs/,
  timeout: 90_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: { baseURL: `http://127.0.0.1:${PORT}`, viewport: { width: 1440, height: 900 } },
});
