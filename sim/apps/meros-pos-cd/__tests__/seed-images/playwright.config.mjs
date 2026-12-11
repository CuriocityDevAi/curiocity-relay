import { defineConfig } from '@playwright/test';
// M0-1212-A: 설계심 POS Sell 시험 상품 사진 — SIM_PORT 로 띄운 설계심(serve.mjs)에 붙는다.
const PORT = parseInt(process.env.SIM_PORT ?? '8095', 10);
export default defineConfig({
  testDir: '.',
  testMatch: /seed-images\.e2e\.spec\.mjs/,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  retries: 0,
  reporter: [['list']],
  use: { baseURL: `http://127.0.0.1:${PORT}`, viewport: { width: 1194, height: 834 } },
});
