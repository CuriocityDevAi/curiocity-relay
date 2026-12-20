// M2-1219-AW — 늦게 뜨는 칸의 안내 막은 뜨면 걷힌다 · 작은 화면도 떴다고 본다 · 비밀번호 칸의 글자는 셸에 안 온다. 레인 셋 · 진짜 serve.mjs 를 빈 포트에.
// 실행: npx playwright test -c sim/core/shell/__tests__/lane-host.playwright.config.mjs lane-up
import { test, expect } from '@playwright/test';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const CORE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const LATE_MS = 9000, WORD = 'kucing-Biru-77';
const size = { w: 1024, h: 768 }, frameDefault = { w: 560, h: 420 };
const config = { id: 'lane-up', title: '늦게 뜨는 칸', apps: [
  { id: 'late', label: '늦은 화면', size, frameDefault, screen_names: [{ path: '/late/*', name: '들어가기' }] },
  { id: 'small', label: '작은 화면', size, frameDefault },
  { id: 'empty', label: '빈 화면', size, frameDefault },
] };
const FORM = '<input type="password" placeholder="Kata sandi"><button>Lihat</button>';
const BODY = {
  late: `<div id="root"></div><script>setTimeout(() => { root.innerHTML = '${FORM}'; const [i, b] = root.children; b.onclick = () => { i.type = 'text'; }; }, ${LATE_MS})</script>`,
  small: '<button>Masuk</button>',
  empty: '<div id="root"></div>',
};
let dir, server, base;
test.beforeAll(async () => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lane-up-'));
  const out = path.join(dir, 'out'), app = path.join(dir, 'app');
  fs.cpSync(path.join(CORE, 'shell'), path.join(out, 'shell'), { recursive: true, filter: (s) => !/__tests__|node_modules/.test(s) });
  fs.cpSync(path.join(CORE, 'bridge'), out, { recursive: true });
  for (const { id } of config.apps) {
    fs.mkdirSync(path.join(out, id));
    fs.writeFileSync(path.join(out, id, 'index.html'), `<!doctype html><html><head><meta charset="utf-8"><script src="/bridge.js" data-app="${id}"></script></head><body>${BODY[id]}</body></html>`);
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
test.afterAll(() => { server?.kill(); fs.rmSync(dir, { recursive: true, force: true }); });

test('막은 안 뜬 칸에만 · 뜨면 걷힌다 · 비밀번호 글자는 기록에 안 남는다', async ({ page }) => {
  await page.goto(base);
  const veil = (id) => page.locator(`.frame-status-overlay[data-overlay="${id}"]`);
  await expect(veil('late')).toHaveText(/렌더 안 됨/, { timeout: 9000 });
  await expect(veil('empty')).toBeVisible();
  await expect(veil('small')).toHaveCount(0);
  await expect(veil('late')).toHaveCount(0, { timeout: 8000 });
  await expect(veil('empty')).toBeVisible(); // 정말 빈 칸은 계속 알린다

  const late = page.frameLocator('[id="frame-late"]'), field = late.getByPlaceholder('Kata sandi');
  await field.click();
  await field.pressSequentially(WORD.slice(0, 6));
  await late.getByRole('button', { name: 'Lihat' }).click(); // [보기] 뒤에는 type 이 text 다
  await field.evaluate((el) => { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }); // 이어 친다 — 커서 자리는 브라우저마다 다르다
  await page.keyboard.type(WORD.slice(6));
  await expect(field).toHaveValue(WORD);
  const steps = () => page.evaluate(() => window.__shell_state__.steps.map((s) => ({ kind: s.kind, value: s.value })));
  await expect.poll(async () => (await steps()).filter((s) => s.kind === 'input').map((s) => s.value)).toEqual(['•••', '•••']);
  const kept = await page.evaluate(() => JSON.stringify(window.__shell_state__) + JSON.stringify({ ...localStorage }) + document.documentElement.outerHTML);
  expect(kept).not.toContain(WORD.slice(0, 6));
  expect(kept).not.toContain(WORD.slice(6));
  await expect(page.locator('body')).toContainText('들어가기'); // 이름표 → 타임라인
  await expect(page.locator('body')).not.toContainText('알 수 없는 화면');
});
