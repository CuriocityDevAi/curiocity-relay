// M0-1219-EU — 칸 안의 앱에서 내려받기 단추를 한 번 누르면 파일이 하나 떨어진다. 레인 셋(하나는 다른 주소) · 진짜 serve.mjs 를 빈 포트에.
// 실행: npx playwright test -c sim/core/shell/__tests__/lane-host.playwright.config.mjs lane-download
import { test, expect } from '@playwright/test';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const CORE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const size = { w: 1024, h: 768 }, frameDefault = { w: 420, h: 320 };
const LANES = ['one', 'two', 'far'];
// 앱의 단추와 같은 꼴: 자료를 기다렸다가(await) blob 을 만들고, 문서에 붙이지 않은 a[download] 를 누르고, 바로 주소를 거둔다.
const pageOf = (id, head = '') => `<!doctype html><html><head><meta charset="utf-8">${head}</head><body><button>받기</button><script>
document.querySelector('button').onclick = async () => {
  await new Promise((ok) => setTimeout(ok, 300));
  const url = URL.createObjectURL(new Blob([JSON.stringify({ lane: '${id}' })], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url; a.download = 'result-${id}.json'; a.click();
  URL.revokeObjectURL(url);
};</script></body></html>`;

let dir, server, far, base;
test.beforeAll(async () => {
  far = http.createServer((_, res) => res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(pageOf('far')));
  await new Promise((ok) => far.listen(0, '127.0.0.1', ok));
  const config = { id: 'lane-download', title: '내려받기', apps: LANES.map((id) => ({ id, label: '칸 ' + id, size, frameDefault, ...(id === 'far' ? { externalUrl: `http://127.0.0.1:${far.address().port}/` } : {}) })) };
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lane-download-'));
  const out = path.join(dir, 'out'), app = path.join(dir, 'app');
  fs.cpSync(path.join(CORE, 'shell'), path.join(out, 'shell'), { recursive: true, filter: (s) => !/__tests__|node_modules/.test(s) });
  fs.cpSync(path.join(CORE, 'bridge'), out, { recursive: true });
  fs.copyFileSync(path.join(CORE, 'build/dev-host.html'), path.join(out, 'dev-host.html'));
  for (const id of LANES.filter((x) => x !== 'far')) {
    fs.mkdirSync(path.join(out, id));
    fs.writeFileSync(path.join(out, id, 'index.html'), pageOf(id, `<script src="/bridge.js" data-app="${id}"></script>`));
  }
  fs.mkdirSync(app);
  fs.writeFileSync(path.join(app, 'sim.config.json'), JSON.stringify(config));
  const port = await new Promise((ok) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const { port: p } = s.address(); s.close(() => ok(p)); }); });
  let log = '';
  server = spawn(process.execPath, [path.join(CORE, 'build/serve.mjs')], { env: { PATH: process.env.PATH, HOME: dir, SIM_APP_DIR: app, SIM_OUT: out, SIM_PORT: String(port), SIM_INBOX: path.join(dir, 'inbox'), SIM_STORE_DIR: path.join(dir, 'store'), SIM_CHANNEL: 'off' }, stdio: ['ignore', 'pipe', 'pipe'] });
  for (const s of [server.stdout, server.stderr]) s.on('data', (d) => { log += d; });
  base = `http://127.0.0.1:${port}/`;
  await expect.poll(() => fetch(base + 'sim-config.json').then((r) => r.status, () => log.slice(-400)), { timeout: 20_000 }).toBe(200);
});
test.afterAll(() => { server?.kill(); far?.close(); fs.rmSync(dir, { recursive: true, force: true }); });

for (const [name, url, frameId] of [['설계심', '', (id) => 'frame-' + id], ['dev-host', 'dev-host.html', (id) => id + '-frame']]) {
  test(`${name}: 모든 칸에서 한 번 누르면 파일 하나`, async ({ page }) => {
    const got = [];
    page.on('download', (d) => got.push(d));
    await page.goto(base + url);
    for (const id of LANES) {
      got.length = 0;
      const button = page.frameLocator(`[id="${frameId(id)}"]`).getByRole('button', { name: '받기' });
      // 설계심은 켜지는 0.1초 사이에 칸을 32px 내린다. 그 사이에 누르면 칸 머리를 누른다 — 자리가 멎은 뒤에 누른다.
      await expect.poll(async () => { const at = await button.boundingBox(); await page.waitForTimeout(300); return at !== null && JSON.stringify(at) === JSON.stringify(await button.boundingBox()); }).toBe(true);
      await button.click();
      await expect.poll(() => got.length, { message: `${id} 칸의 파일`, timeout: 5000 }).toBe(1);
      expect(got[0].suggestedFilename()).toBe(`result-${id}.json`);
      expect(JSON.parse(fs.readFileSync(await got[0].path(), 'utf8'))).toEqual({ lane: id });
      await page.waitForTimeout(500);
      expect(got.length, '한 번 눌러 하나만').toBe(1);
    }
  });
}
