// v-lite R3 §[REQ 1]: 승인된 경로 회귀 대본 전용 Playwright config.
// 생성 파일 (`<path_id>.spec.mjs`) 을 모두 testMatch 로 포함.
import { defineConfig } from '@playwright/test';

const PORT = parseInt(process.env.SIM_PORT ?? '8095', 10);

export default defineConfig({
  testDir: '.',
  testMatch: /.*\.spec\.mjs$/,
  timeout: 60_000,
  // 나타나기를 기다리는 시간. 바쁜 컴퓨터에서는 주문 저장에 11초쯤 걸린다 — 진짜 빨강은 그만큼 늦게 나온다.
  // "보이면 안 되는 것" 검사는 대본이 GONE_MS 로 따로 정한다.
  expect: { timeout: 45_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    screenshot: 'only-on-failure',
    video: 'off',
    trace: 'off',
  },
});
