// M0-1219-CD — 진짜 셸 · 진짜 serve.mjs(빈 포트) · 레인 셋: 누른 사진이 저장되고, Shift+클릭 말풍선 사진이 셸에 붙는다.
// 실행: npx playwright test -c sim/core/bridge/__tests__/bridge.playwright.config.mjs bridge-shell
import { test, expect } from '@playwright/test';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const CORE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const LANES = ['one', 'two', 'three'];
let dir, server, base;
test.beforeAll(async () => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bridge-shell-'));
  const out = path.join(dir, 'out'), app = path.join(dir, 'app');
  fs.cpSync(path.join(CORE, 'shell'), path.join(out, 'shell'), { recursive: true, filter: (s) => !/__tests__|node_modules/.test(s) });
  fs.cpSync(path.join(CORE, 'bridge'), out, { recursive: true, filter: (s) => !/__tests__/.test(s) });
  for (const id of LANES) {
    fs.mkdirSync(path.join(out, id));
    fs.writeFileSync(path.join(out, id, 'index.html'), `<!doctype html><html><head><meta charset="utf-8"><script src="/vendor/html-to-image.js"></script><script src="/bridge.js" data-app="${id}"></script></head><body><h1>${id}</h1><button data-testid="go" onclick="this.textContent='눌림'">누르기</button></body></html>`);
  }
  fs.mkdirSync(app);
  fs.writeFileSync(path.join(app, 'sim.config.json'), JSON.stringify({ id: 'bridge-shell', title: '사진 시험', apps: LANES.map((id) => ({ id, label: `칸 ${id}`, size: { w: 1024, h: 768 }, frameDefault: { w: 400, h: 420 } })) }));
  const port = await new Promise((ok) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const { port: p } = s.address(); s.close(() => ok(p)); }); });
  server = spawn(process.execPath, [path.join(CORE, 'build/serve.mjs')], { env: { PATH: process.env.PATH, HOME: dir, SIM_APP_DIR: app, SIM_OUT: out, SIM_PORT: String(port), SIM_INBOX: path.join(dir, 'inbox'), SIM_STORE_DIR: path.join(dir, 'store'), SIM_CHANNEL: 'off' }, stdio: 'ignore' });
  base = `http://127.0.0.1:${port}/`;
  await expect.poll(() => fetch(base + 'sim-config.json').then((r) => r.status, () => 0), { timeout: 20_000 }).toBe(200);
});
test.afterAll(() => { server?.kill(); fs.rmSync(dir, { recursive: true, force: true }); });

for (const id of LANES) test(`${id} 칸: 누른 사진은 서버에 남고 셸이 받는다 · Shift+클릭 사진은 말풍선에 붙는다`, async ({ page }) => {
  await page.goto(base);
  const button = page.frameLocator(`[id="frame-${id}"]`).getByTestId('go');
  await button.click();
  await expect(button).toHaveText('눌림');
  const saved = () => page.evaluate((lane) => window.__shell_state__.pendingCapture[lane]?.captureUrl ?? '', id);
  await expect.poll(saved, { timeout: 15_000 }).toMatch(/^\/captures\/.+\.jpg$/);
  const photo = await page.request.get(base + (await saved()).slice(1));
  expect([photo.status(), (await photo.body()).subarray(0, 2).toString('hex')]).toEqual([200, 'ffd8']);

  await button.click({ modifiers: ['Shift'] });
  await expect.poll(() => page.evaluate(() => { const s = window.__shell_state__._pendingSelShot; return [s?.appId, /^data:image\/jpeg/.test(s?.dataUrl ?? '')]; })).toEqual([id, true]);
});
