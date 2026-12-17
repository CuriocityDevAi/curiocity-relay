// M3-1217-S · 떠 있는 말풍선 창이 고른 대상 바로 옆 대상을 가리지 않는다 (창을 띄운 채 Shift+클릭으로 더 고르기).
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  globalSetup: '../own-stack.mjs', // 따로 안 주면 새 DB · 빈 채널로 한 벌 띄운다 (실채널 · 상시 서버에 안 쓴다)
  testMatch: /popover-place\.e2e\.spec\.mjs/,
  timeout: 150_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: { baseURL: `http://127.0.0.1:${process.env.SIM_PORT ?? 8196}`, viewport: { width: 1440, height: 1000 } },
});
