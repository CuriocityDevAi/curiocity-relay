import { defineConfig } from '@playwright/test';

// 설계심 셸 자체 E2E — serve.mjs 가 8095 에서 떠 있으면 재사용.
// 사전 단계: node sim/core/build/assemble.mjs apps/meros-pos-cd && node sim/core/build/serve.mjs &
// M1-1203-T: SIM_PORT 지정 시 그 포트로 (Kyu 포트 안 침범).

const PORT = parseInt(process.env.SIM_PORT ?? '8095', 10);

export default defineConfig({
  testDir: '.',
  testMatch: /shell(\.m0-1130-(?:ag|ah|ai|aj)|\.m[13]-1201-f|\.m1-1203-t)?\.e2e\.spec\.mjs/,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    viewport: { width: 1440, height: 900 },
    screenshot: 'only-on-failure',
    video: 'off',
    trace: 'off',
  },
});
