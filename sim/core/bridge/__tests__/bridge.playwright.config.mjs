// M0-1219-CD · 실행: npx playwright test -c sim/core/bridge/__tests__/bridge.playwright.config.mjs
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.', testMatch: /bridge-.*\.e2e\.spec\.mjs/, timeout: 40_000, expect: { timeout: 10_000 },
  workers: 1, retries: 0, reporter: [['list']], outputDir: process.env.BRIDGE_OUT || 'test-results',
  use: { browserName: 'chromium' },
});
