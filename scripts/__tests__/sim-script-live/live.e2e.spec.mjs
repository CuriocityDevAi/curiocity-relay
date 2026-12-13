// M3-1212-J — 진짜 POS + 손님 화면에서 경로를 걷고 승인 → 저장소에 남은 대본(spec.mjs)을 그대로 실행: 정상이면 초록, 화면을 깨면 빨강.
// 사전: 시험 DB 백엔드 + 설계심(시험용 QR 켬)이 SIM_PORT 에 · 채널은 빈 시험 저장소(SIM_CHANNEL_DIR — 지난 승인이 있으면 그것과 비교해 묻는다). 실채널 금지.
// 실행: npx playwright test -c scripts/__tests__/sim-script-live (스스로 새 DB 로 한 벌 띄운다) · 떠 있는 것에 돌리려면 SIM_PORT=<포트> SIM_CHANNEL_DIR=<시험 채널 clone> npx playwright test -c scripts/__tests__/sim-script-live
//   ⚠ 새로 띄운 백엔드에서 다른 시험보다 나중에 돌릴 것 — 빨강을 만든 재생이 안 낸 QR 을 손님 화면에 남긴다(앞에 남은 것이 있으면 승인한 걸음에 섞인다).
//   GREENS=10 BUSY_GREENS=3 을 주면 정상 재생을 그만큼 되풀이한다(거짓 빨강 확인).
//   LOG_DIR 이 있으면 대본 실행 로그와 화면 사진을 남긴다.
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const PORT = Number(process.env.SIM_PORT ?? 8196);
const CHANNEL = process.env.SIM_CHANNEL_DIR;
const LOGS = process.env.LOG_DIR;
const GREENS = Number(process.env.GREENS ?? 1), BUSY = Number(process.env.BUSY_GREENS ?? 0); // 정상 재생 횟수 · CPU 를 꽉 채운 채 정상 재생하는 횟수
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const tid = (page, name) => page.locator(`[data-testid-${name}]`);

// 앱 화면을 일부러 깨는 법 — 설계심과 대본은 그대로 두고 앱 HTML 에만 끼워 넣는다.
const BREAKS = {
  none: '',
  busy: '',
  amount: `<script>setInterval(() => { for (const el of document.querySelectorAll('[data-testid="qris-amount"]')) if (el.textContent !== 'Rp 35.000') el.textContent = 'Rp 35.000'; }, 20);</script>`,
  // 결제 수단이 맞게(QRIS) 떴다가 1초 뒤 Cash 로 바뀐다
  late: `<script>setInterval(() => { for (const el of document.querySelectorAll('[data-testid="payment-complete-method"]')) if (/QRIS/.test(el.textContent)) { el.__at ??= Date.now(); if (Date.now() - el.__at >= 1000) el.textContent = el.textContent.replace('QRIS', 'Cash'); } }, 50);</script>`,
  button: '<style>[data-testid="qris-simulate-btn"]{display:none!important}</style>',
};
let breakWith = '';
let proxy;

test.beforeAll(async () => {
  if (!CHANNEL || /curiocity-sim-channel/.test(CHANNEL)) throw new Error('SIM_CHANNEL_DIR = 시험 채널 clone 이 필요합니다');
  proxy = http.createServer((req, res) => {
    const up = http.request({ host: '127.0.0.1', port: PORT, path: req.url, method: req.method, headers: { ...req.headers, 'accept-encoding': 'identity' } }, (r) => {
      const isApp = /text\/html/.test(r.headers['content-type'] ?? '') && req.url.split('?')[0] !== '/';
      if (!isApp || !breakWith) { res.writeHead(r.statusCode, r.headers); r.pipe(res); return; }
      const chunks = [];
      r.on('data', (c) => chunks.push(c));
      r.on('end', () => {
        const { 'content-length': _, 'transfer-encoding': __, ...headers } = r.headers;
        res.writeHead(r.statusCode, headers);
        res.end(Buffer.concat(chunks).toString().replace('</head>', breakWith + '</head>'));
      });
    });
    up.on('error', () => res.destroy());
    req.pipe(up);
  });
  await new Promise((r) => proxy.listen(0, '127.0.0.1', r));
});
test.afterAll(() => { proxy?.closeAllConnections(); proxy?.close(); });

// 앞 손님의 번호 입력이 남아 있으면 제품이 다음 결제를 막는다 — 넘겨서 비운다.
async function open(page) {
  await page.goto(`http://127.0.0.1:${PORT}/`);
  const pos = page.frameLocator('#frame-pos'), cd = page.frameLocator('#frame-cd');
  await pos.locator('[data-testid^="product-handle_"][data-testid$="_card"]').first().waitFor({ timeout: 45_000 });
  await page.waitForTimeout(1500);
  // 결제 직후에는 번호 입력 화면이 늦게 뜬다 — 연달아 조용할 때까지 본다.
  const buttons = [cd.getByTestId('skip-button'), cd.getByTestId('continue-button')];
  for (let quiet = 0; quiet < 4;) {
    quiet++;
    for (const b of buttons) if (await b.isVisible()) { await b.click(); quiet = 0; break; }
    await page.waitForTimeout(1500);
  }
  await page.evaluate(() => {
    window.takeEvidence();
    Object.assign(window.__shell_state__, { steps: [], currentStep: 0, pathHistory: [] });
    window.render();
  });
  return { pos, cd };
}

async function walk(page, { pos, cd }) {
  await pos.locator('[data-testid^="product-handle_"][data-testid$="_card"]').filter({ hasText: /croissant/i }).first().click();
  await pos.getByTestId('product-detail-add-to-cart').click();
  await pos.getByTestId('cart-pay').click();
  await pos.getByTestId('checkout-pay-qris').click();
  await expect(cd.getByTestId('qris-amount'), '앞 시험의 QR 이 손님 화면에 끼어들었다 — 새 DB 에서 돌릴 것').toBeHidden();
  await pos.getByTestId('qris-generate-btn').click();
  await expect(cd.getByTestId('qris-amount')).toBeVisible();
  await page.waitForTimeout(3500);
  await pos.getByTestId('qris-simulate-btn').click();
  await expect(cd.getByTestId('payment-complete-method')).toContainText(/QRIS/);
}

async function replay(id, how) {
  breakWith = BREAKS[how];
  const p = spawn('npx', ['--no-install', 'playwright', 'test', '-c', 'sim/verify/approved', id], { cwd: ROOT, env: { ...process.env, SIM_PORT: String(proxy.address().port) } });
  const hogs = how === 'busy' ? Array.from({ length: os.cpus().length * 2 }, () => spawn(process.execPath, ['-e', 'for (;;) {}'])) : [];
  let out = '';
  p.stdout.on('data', (d) => { out += d; });
  p.stderr.on('data', (d) => { out += d; });
  const code = await new Promise((r) => p.on('close', r));
  const load = os.loadavg()[0].toFixed(0);
  for (const h of hogs) h.kill('SIGKILL');
  if (LOGS) fs.appendFileSync(path.join(LOGS, `replay-${how}.log`), `${out}\n부하 ${load} · exit ${code}\n`);
  return { code, out };
}

test('걷고 승인 → 대본 초록 → 결제 수단이 1초 뒤 바뀌면 빨강 → 금액을 깨면 빨강 → 버튼을 없애면 빨강', async ({ page }) => {
  test.setTimeout(300_000 + (GREENS + BUSY * 3) * 45_000);
  // 앞 시험이 안 끝낸 QR 이 손님 화면에 떠 있으면 한 번 결제해서 비운다 — 남의 화면에서 시작한 걸음은 다시 재생할 수 없다.
  let screens = await open(page);
  if (await screens.cd.getByTestId('qris-amount').isVisible()) { await walk(page, screens); screens = await open(page); }
  await expect(screens.cd.getByTestId('qris-amount')).toBeHidden();
  await walk(page, screens);
  await page.waitForTimeout(4500);
  const walked = await page.evaluate(() => window.__shell_state__.steps.length);
  await tid(page, 'end-path').first().click();
  await expect(page.locator('.ap-loading')).toHaveCount(0);
  expect(await tid(page, 'ap-ex').allInnerTexts(), '판정이 묻는 것이 없어야 한다').toEqual([]);
  if (LOGS) await page.screenshot({ path: path.join(LOGS, 'approve.png') });
  const saved = page.waitForResponse((r) => r.url().endsWith('/sim/approvals') && r.request().method() === 'POST');
  await tid(page, 'ap-approve').click();
  const response = await saved;
  const reply = await response.json();
  expect(reply.ok, JSON.stringify(reply)).toBe(true);

  // 화면에서 확인한 값 전부가 대본의 검사로 남는다.
  const sent = response.request().postDataJSON();
  const checks = sent.expectedValues.steps.reduce((n, s) => n + s.values.length, 0);
  expect(checks).toBeGreaterThan(3);
  expect(reply.script).toEqual({ steps: walked, checks });
  const dir = path.join(CHANNEL, 'paths', reply.path_id);
  expect(fs.readFileSync(path.join(dir, 'spec.mjs'), 'utf8')).toBe(fs.readFileSync(reply.spec_path, 'utf8'));
  if (LOGS) for (const f of ['spec.mjs', 'expected.json', 'trace.jsonl', 'path.json']) fs.copyFileSync(path.join(dir, f), path.join(LOGS, f));

  for (const [how, code, where] of [...Array(GREENS).fill(['none', 0, /1 passed/]), ...Array(BUSY).fill(['busy', 0, /1 passed/]),
    // 결제까지 끝나는 것을 먼저 — amount · button 은 안 낸 QR 을 남긴다.
    ['late', 1, /맞게 떴다가 바뀐 값[^\n]*QRIS[\s\S]*Cash/], ['amount', 1, /35\.000/], ['button', 1, /qris-simulate-btn/]]) {
    await test.step(how, async () => {
      await open(page); // 앞 손님 비우기
      await page.goto('about:blank');
      const got = await replay(reply.path_id, how);
      expect(got.code, got.out).toBe(code);
      expect(got.out).toMatch(where);
    });
  }
});
