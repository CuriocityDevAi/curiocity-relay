// M0-1217-RA · 설계심 2단계 일감 G — 제안(시안) 위에 단 말풍선이 어느 제안 위의 말인지 들고 간다.
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  globalSetup: '../own-stack.mjs', // 따로 안 주면 새 DB · 빈 채널로 한 벌 띄운다 · SIM_CHANNEL_DIR + SIM_PORT 를 주면 떠 있는 것(예: 견본 앱)을 쓴다
  testMatch: /stage2-reproposal\.e2e\.spec\.mjs/,
  timeout: 150_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: { baseURL: `http://127.0.0.1:${process.env.SIM_PORT ?? 8196}`, viewport: { width: 1440, height: 1000 } },
});
