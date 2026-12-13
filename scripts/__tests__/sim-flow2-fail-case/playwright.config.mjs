// M0-1213-X (D3) · 실패 케이스 재생을 실제 앱으로. 재생기가 스스로 한 벌을 띄우므로 여기서는 아무것도 띄우지 않는다.
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  testMatch: /fail-case\.e2e\.spec\.mjs/,
  timeout: 900_000,
  workers: 1,
  retries: 0,
  reporter: [['list']],
});
