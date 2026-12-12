// M3-1212-J · 만들어진 대본을 가짜 앱에 그대로 돌린다 (red.test.mjs 가 부른다).
import { defineConfig } from '@playwright/test';

export default defineConfig({ testDir: process.env.SCRIPT_DIR, testMatch: /\.spec\.mjs$/, retries: 0, workers: 1, reporter: [['line']], outputDir: process.env.SCRIPT_DIR + '/results' });
