// M2-1213-AF · 설계심 2차 경로 목록: 찾기 · 지우기 · 상태 (D7a) · M3-1213-X 고치기 · 빼기 · 바뀐 기록 · 마지막 실행 (D7b).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { defineConfig } from '@playwright/test';

// "마지막 실행"을 이 컴퓨터의 진짜 재생 기록이 아니라 시험용 폴더에서 읽게 한다 (서버와 시험이 같은 값을 물려받는다).
process.env.SIM_REPLAY_DIR ??= fs.mkdtempSync(path.join(os.tmpdir(), 'sim-runs-'));

export default defineConfig({
  testDir: '.',
  globalSetup: '../own-stack.mjs', // 따로 안 주면 새 DB · 빈 채널로 한 벌 띄운다
  testMatch: /library\.e2e\.spec\.mjs/,
  timeout: 120_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: { baseURL: `http://127.0.0.1:${process.env.SIM_PORT ?? 8196}`, viewport: { width: 1440, height: 1000 } },
});
