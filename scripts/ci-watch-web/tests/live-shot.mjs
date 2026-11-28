#!/usr/bin/env node
// scripts/ci-watch-web/tests/live-shot.mjs  M2-1129-C
// 실데이터(Tailscale) 스샷 1장 — fixture-live.json 을 로컬 test-server 로 그려서 캡처.

import { spawn } from 'node:child_process';
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const PORT = 7796;
const SHOT = './screenshots/desktop-live.png';
mkdirSync('./screenshots', { recursive: true });

const srv = spawn('node', ['test-server.mjs', '--port', String(PORT), '--fixture', 'fixture-live.json'], {
  stdio: ['ignore', 'inherit', 'inherit'],
});

async function waitUp(port, maxMs = 5000) {
  const t0 = Date.now();
  while (Date.now() - t0 < maxMs) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/api/state`);
      if (r.ok) return;
    } catch {}
    await new Promise(r => setTimeout(r, 100));
  }
  throw new Error('test-server up 실패');
}

try {
  await waitUp(PORT);
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(`http://127.0.0.1:${PORT}/`);
  await page.waitForFunction(() => window.CIWatch && document.querySelector('.cw-head') !== null, null, { timeout: 5000 });
  await page.screenshot({ path: SHOT, fullPage: true });
  console.log(`[live-shot] ${SHOT}`);
  await browser.close();
} finally {
  srv.kill();
}
