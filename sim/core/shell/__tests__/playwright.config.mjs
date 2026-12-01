import { defineConfig } from '@playwright/test';

// 설계심 셸 자체 E2E — serve.mjs 가 8095 에서 떠 있으면 재사용.
// 사전 단계: node sim/core/build/assemble.mjs apps/meros-pos-cd && node sim/core/build/serve.mjs &

export default defineConfig({
  testDir: '.',
  testMatch: /shell(\.m0-1130-(?:ag|ah|ai|aj)|\.m[13]-1201-f)?\.e2e\.spec\.mjs/,
  timeout: 60_000,
  expect: { timeout: 5_000 },
  fullyParallel: false,
  retries: 0,
  reporter: [['list']],
  use: {
    // M0-1130-AD: Kyu 실사용 경로와 동일한 127.0.0.1 고정 (localhost 금지)
    baseURL: 'http://127.0.0.1:8095',
    viewport: { width: 1440, height: 900 },
    screenshot: 'only-on-failure',
    video: 'off',
    trace: 'off',
  },
});
