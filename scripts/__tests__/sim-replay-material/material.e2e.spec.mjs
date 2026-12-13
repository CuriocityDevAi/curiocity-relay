// M3-1213-C — 진짜 POS + 손님 화면에서 금액을 직접 치는 현금 결제 · 번호를 누르는 QRIS 를 걷고 승인 →
//   저장된 파일에 재료(시드 · 시작 상태 · 손님 · 단계마다 기다릴 것 · 친 금액)가 있고 번호는 어디에도 없는지 → 그 파일만으로 새 DB 에서 초록인지.
// 사전: 시험 DB 설계심이 SIM_PORT 에 · 아무도 안 쓴 새 시험 DB 설계심이 FRESH_PORT 에. 채널은 빈 시험 저장소. 실채널 금지.
// 실행: npx playwright test -c scripts/__tests__/sim-replay-material (스스로 새 DB 로 두 벌 띄운다) · 떠 있는 것에 돌리려면 SIM_PORT=<포트> FRESH_PORT=<포트> SIM_CHANNEL_DIR=<시험 채널 clone> SIM_INBOX=<그 서버의 기록 폴더> npx playwright test -c scripts/__tests__/sim-replay-material
//   GREENS · BUSY_GREENS = 경로마다 새 DB 에서 되풀이할 횟수 · CPU 를 꽉 채운 채 되풀이할 횟수.
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const PORT = Number(process.env.SIM_PORT ?? 8295), FRESH = Number(process.env.FRESH_PORT ?? 0);
if (!FRESH || FRESH === PORT) throw new Error('FRESH_PORT 가 필요해요 — 걸은 DB 에서 다시 돌리면 "새 DB 에서 초록" 이 증명되지 않아요');
const CHANNEL = process.env.SIM_CHANNEL_DIR, INBOX = process.env.SIM_INBOX, LOGS = process.env.LOG_DIR;
const GREENS = Number(process.env.GREENS ?? 1), BUSY = Number(process.env.BUSY_GREENS ?? 0);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const tid = (page, name, value) => page.locator(value === undefined ? `[data-testid-${name}]` : `[data-testid-${name}="${value}"]`);
// 손님 화면은 08 이 이미 적혀 있다. 시험용 가짜 번호 — 매번 새 번호라야 "처음 온 손님"이다.
const GUEST = '0813' + String(Math.floor(Math.random() * 1e8)).padStart(8, '0'), GUEST_NAME = 'Sim Lookup ' + String.fromCharCode(...Array.from({ length: 6 }, () => 97 + Math.floor(Math.random() * 26)));
const DIGITS = '12' + String(Math.floor(Math.random() * 1e8)).padStart(8, '0');

test.beforeAll(() => {
  if (!CHANNEL || !INBOX || /curiocity-sim-channel/.test(CHANNEL)) throw new Error('SIM_CHANNEL_DIR · SIM_INBOX = 시험용 폴더가 필요합니다');
});

async function open(page, port) {
  await page.goto(`http://127.0.0.1:${port}/`);
  const pos = page.frameLocator('#frame-pos'), cd = page.frameLocator('#frame-cd');
  await pos.locator('[data-testid^="product-handle_"][data-testid$="_card"]').first().waitFor({ timeout: 45_000 });
  // 결제 직후에는 번호 입력 화면이 늦게 뜬다 — 연달아 조용할 때까지 비운다.
  const leftovers = ['skip-button', 'continue-button', 'confirm-yes-button'].map((t) => cd.getByTestId(t));
  for (let quiet = 0; quiet < 4;) {
    quiet++;
    for (const b of leftovers) if (await b.isVisible()) { await b.click(); quiet = 0; break; }
    await page.waitForTimeout(1500);
  }
  await page.evaluate(() => {
    window.takeEvidence();
    Object.assign(window.__shell_state__, { steps: [], currentStep: 0, pathHistory: [] });
    window.render();
  });
  return { pos, cd };
}

async function toCheckout(pos) {
  await pos.locator('[data-testid^="product-handle_"][data-testid$="_card"]').filter({ hasText: /croissant/i }).first().click();
  await pos.getByTestId('product-detail-add-to-cart').click();
  await pos.getByTestId('cart-pay').click();
}

const KEYS = { cash50: ['5', '00', '00'], cash95: ['9', '5', '00', '0'] }; // 금액을 달리 친 두 길
async function payCash({ pos }, keys, shown) {
  await toCheckout(pos);
  await pos.getByTestId('checkout-pay-cash').click();
  await pos.getByTestId('cash-other-amount').click();
  for (const k of keys) await pos.getByTestId('numpad-key-' + k).click();
  await expect(pos.getByTestId('cash-received-amount')).toContainText(shown);
  await pos.getByTestId('cash-process').click();
  await expect(pos.getByTestId('receipt-card')).toBeVisible();
}

const WALKS = {
  cash50: (page, screens) => payCash(screens, KEYS.cash50, /50[.,]000/),
  cash95: (page, screens) => payCash(screens, KEYS.cash95, /95[.,]000/),
  // 리뷰(R0-1213-N)가 걸은 길 — testid 가 없는 글자 칸에 손님 번호 뒤 8자리를 친다.
  async lookup(page, { pos }) {
    await pos.locator('[data-testid^="product-handle_"][data-testid$="_card"]').filter({ hasText: /croissant/i }).first().click();
    await pos.getByTestId('product-detail-add-to-cart').click();
    await pos.getByText('Add Customer', { exact: true }).click();
    await pos.getByPlaceholder('Search customers...').pressSequentially(GUEST.slice(-8), { delay: 60 });
    await pos.getByText(GUEST_NAME).first().click();
    await pos.getByText('Select Customer', { exact: true }).click();
    await pos.getByTestId('cart-pay').click();
    await pos.getByTestId('checkout-pay-cash').click();
    await pos.getByTestId('cash-quick-exact').click();
    await pos.getByTestId('cash-process').click();
    await expect(pos.getByTestId('receipt-card')).toBeVisible();
  },
  async qrisPhone(page, { pos, cd }) {
    await toCheckout(pos);
    await pos.getByTestId('checkout-pay-qris').click();
    await pos.getByTestId('qris-generate-btn').click();
    await expect(cd.getByTestId('qris-amount')).toBeVisible();
    await page.waitForTimeout(3500);
    await cd.getByTestId('qris-enter-phone-button').click();
    for (const d of DIGITS) await cd.getByTestId('key-' + d).click();
    await cd.getByTestId('ok-button').click();
    await cd.getByTestId('continue-button').click();
    await page.waitForTimeout(1500);
    await pos.getByTestId('qris-simulate-btn').click();
    await expect(pos.getByTestId('receipt-card')).toBeVisible();
    await cd.getByTestId('confirm-yes-button').click(); // 결제 뒤 "Is this you?"
    await expect(cd.getByTestId('earned-panel')).toBeVisible();
  },
};

async function finish(page) {
  await page.waitForTimeout(4500);
  await tid(page, 'end-path').first().click();
  await expect(tid(page, 'ap-backdrop')).toBeVisible();
  await expect(page.locator('.ap-loading')).toHaveCount(0);
  expect(await tid(page, 'ap-ex').allInnerTexts(), '판정이 묻는 것이 없어야 한다').toEqual([]);
}
async function approve(page) {
  const saved = page.waitForResponse((r) => r.url().endsWith('/sim/approvals') && r.request().method() === 'POST');
  await tid(page, 'ap-approve').click();
  return (await saved).json();
}

const filesUnder = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir, { recursive: true, withFileTypes: true }).filter((d) => d.isFile() && !/\.git(\/|$)/.test(d.parentPath)).map((d) => path.join(d.parentPath, d.name)) : []);
/** 누른 번호가 파일에 남았는지: 이어진 숫자 · 구분 기호로 나뉜 숫자 · "key-숫자" 가 이어진 흔적. */
function leaks(files, want = DIGITS.slice(2)) {
  return files.filter((f) => {
    const text = fs.readFileSync(f, 'utf8');
    return text.replace(/(\d)[\s().-]+(?=\d)/g, '$1').includes(want) || [...text.matchAll(/(?<!numpad-)key-(\d)/g)].length > 0;
  });
}

async function replay(id, port, busy) {
  const hogs = busy ? Array.from({ length: os.cpus().length * 2 }, () => spawn(process.execPath, ['-e', 'for (;;) {}'])) : [];
  const p = spawn('npx', ['--no-install', 'playwright', 'test', '-c', 'sim/verify/approved', id], { cwd: ROOT, env: { ...process.env, SIM_PORT: String(port) } });
  let out = '';
  p.stdout.on('data', (d) => { out += d; });
  p.stderr.on('data', (d) => { out += d; });
  const code = await new Promise((r) => p.on('close', r));
  const load = os.loadavg()[0].toFixed(0);
  for (const h of hogs) h.kill('SIGKILL');
  if (LOGS) fs.appendFileSync(path.join(LOGS, 'replay.log'), `${out}\n${id} · ${busy ? '바쁨' : '보통'} · 부하 ${load} · exit ${code}\n`);
  return { code, out };
}

// 영수증 합계만 Rp 99,000 으로 바꿔 끼우는 통로 — 정답지에 영수증 합계가 없으면 이 틀림은 초록으로 지나간다.
async function withBrokenReceipt(run) {
  const bad = `<script>setInterval(() => { for (const el of document.querySelectorAll('[data-testid="receipt-totals"] *')) if (!el.children.length && /32[.,]000/.test(el.textContent)) el.textContent = 'IDR 99,000'; }, 20);</script>`;
  const proxy = http.createServer((req, res) => {
    const up = http.request({ host: '127.0.0.1', port: FRESH, path: req.url, method: req.method, headers: { ...req.headers, 'accept-encoding': 'identity' } }, (r) => {
      if (!/text\/html/.test(r.headers['content-type'] ?? '') || req.url.split('?')[0] === '/') { res.writeHead(r.statusCode, r.headers); r.pipe(res); return; }
      const chunks = [];
      r.on('data', (c) => chunks.push(c));
      r.on('end', () => {
        const { 'content-length': _, 'transfer-encoding': __, ...headers } = r.headers;
        res.writeHead(r.statusCode, headers);
        res.end(Buffer.concat(chunks).toString().replace('</head>', bad + '</head>'));
      });
    });
    up.on('error', () => res.destroy());
    req.pipe(up);
  });
  await new Promise((r) => proxy.listen(0, '127.0.0.1', r));
  try { return await run(proxy.address().port); } finally { proxy.closeAllConnections(); proxy.close(); }
}

for (const [how, slots, customer] of [['cash50', {}, 'none'], ['cash95', {}, 'none'], ['qrisPhone', { phone: DIGITS.length }, 'first_visit']]) {
  test(`${how}: 승인 → 재료가 남고 번호는 없다 → 저장된 파일만으로 새 DB 에서 초록`, async ({ page }) => {
    test.setTimeout(420_000 + (GREENS + BUSY * 3) * 60_000);
    await WALKS[how](page, await open(page, PORT));
    await finish(page);

    if (how === 'cash50') {
      // 재료 하나(시드 지문)를 지우면 거절하고 이유를 팝업에 보여 준다. 되돌리면 승인된다.
      await page.route('**/sim/approvals', async (route) => {
        const body = route.request().postDataJSON();
        delete body.replay.start.seed.data_sha256;
        await route.continue({ postData: JSON.stringify(body) });
      });
      expect((await approve(page)).error).toBe('replay_incomplete');
      await expect(tid(page, 'ap-toast')).toContainText('승인 실패: 나중에 다시 걸을 재료가 빠져 저장하지 않았어요 — 상품 · 가격 데이터의 지문을 못 읽음');
      if (LOGS) await page.screenshot({ path: path.join(LOGS, 'reject.png') });
      expect(fs.existsSync(path.join(CHANNEL, 'paths'))).toBe(false);
      await page.unroute('**/sim/approvals');
    }
    if (how === 'qrisPhone') {
      // 화면으로 손님 상태를 알 수 없으면(POS 에서 번호를 넣은 길) 팝업에서 묻고, 답하면 승인된다.
      await page.route('**/sim/approvals', async (route) => {
        const body = route.request().postDataJSON();
        body.replay.customer_seen = null;
        await route.continue({ postData: JSON.stringify(body) });
      });
      expect((await approve(page)).ask_customer).toBe(true);
      await expect(tid(page, 'ap-toast')).toContainText('처음 온 사람인지');
      if (LOGS) await page.screenshot({ path: path.join(LOGS, 'ask-customer.png') });
      await tid(page, 'ap-customer-pick', 'first_visit').click();
    }
    const reply = await approve(page);
    expect(reply.ok, JSON.stringify(reply)).toBe(true);

    const dir = path.join(CHANNEL, 'paths', reply.path_id);
    if (LOGS) fs.cpSync(dir, path.join(LOGS, how), { recursive: true });
    const meta = JSON.parse(fs.readFileSync(path.join(dir, 'path.json'), 'utf8'));
    const trace = fs.readFileSync(path.join(dir, 'trace.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
    expect(meta.replay).toMatchObject({
      seed: { source: 'fallback_seed', dev_db_copy: false, files_sha256: expect.stringMatching(/^[0-9a-f]{64}$/), data_sha256: expect.stringMatching(/^[0-9a-f]{64}$/) },
      start: { currency: 'idr', region: expect.any(String), register: 'open', login: { pos: 'signed_in', cd: 'signed_in' } },
      customer: { state: customer }, private_slots: slots,
    });
    expect(trace.filter((s) => !(s.wait_for?.length > 0))).toEqual([]);
    if (KEYS[how]) expect(trace.map((s) => s.testid).filter((t) => /^numpad-key/.test(t))).toEqual(KEYS[how].map((k) => 'numpad-key-' + k));
    else expect(trace.filter((s) => s.private === 'phone').map((s) => s.testid)).toEqual(Array(DIGITS.length).fill('key-•'));
    expect(leaks([...filesUnder(CHANNEL), ...filesUnder(INBOX), reply.spec_path])).toEqual([]);

    await page.goto('about:blank');
    for (const busy of [...Array(GREENS).fill(false), ...Array(BUSY).fill(true)]) {
      await test.step(busy ? '새 DB · 바쁨' : '새 DB', async () => {
        await open(page, FRESH); // 앞 손님 비우기 (되풀이할 때)
        await page.goto('about:blank');
        const got = await replay(reply.path_id, FRESH, busy);
        expect(got.code, got.out).toBe(0);
        expect(got.out).toMatch(/1 passed/);
      });
    }
    if (how === 'cash50') {
      await test.step('영수증 합계가 틀리면 빨강', async () => {
        await open(page, FRESH);
        await page.goto('about:blank');
        const got = await withBrokenReceipt((port) => replay(reply.path_id, port, false));
        expect(got.code, got.out).toBe(1);
        expect(got.out).toMatch(/receipt-totals[\s\S]*99,000/);
      });
    }
  });
}

test('손님 찾기 칸에 친 번호 뒤 8자리: 승인은 이유를 말하고 거절 · 실패 저장은 가리고 저장 · 어느 파일에도 안 남는다', async ({ page }) => {
  test.setTimeout(300_000);
  const made = await page.request.post(`http://127.0.0.1:${PORT}/admin/customers`, { data: { email: GUEST_NAME.replace(/ /g, '.').toLowerCase() + '@example.com', first_name: GUEST_NAME, phone: '+62' + GUEST.slice(1) } });
  expect(made.ok(), String(made.status())).toBe(true);
  const before = fs.existsSync(path.join(CHANNEL, 'paths')) ? fs.readdirSync(path.join(CHANNEL, 'paths')).length : 0;
  await WALKS.lookup(page, await open(page, PORT));
  const walked = await page.evaluate(() => JSON.parse(JSON.stringify(window.__shell_state__.steps)));
  const typed = walked.filter((s) => s.kind === 'input');
  expect(typed.map((s) => s.value), '시험이 정말 그 칸에 쳤는지').toEqual([GUEST.slice(-8)]);
  const everywhere = () => leaks([...filesUnder(CHANNEL), ...filesUnder(INBOX), ...filesUnder(path.join(ROOT, 'sim/verify/approved'))], GUEST.slice(-8));

  await page.waitForTimeout(4500);
  await tid(page, 'end-path').first().click();
  await expect(page.locator('.ap-loading')).toHaveCount(0);
  // 시험 DB 에서는 손님을 고르면 POS 가 서버 오류를 한 번 띄운다 — 번호가 새는지와 무관하니 사람처럼 "이게 맞아요"로 넘긴다.
  for (const ok of await page.locator('[data-testid-ap-ex-ok]').all()) await ok.click();
  const reply = await approve(page);
  expect(reply.error, JSON.stringify(reply)).toBe('replay_incomplete');
  await expect(tid(page, 'ap-toast')).toContainText('이 경로는 재생 불가');
  await expect(tid(page, 'ap-toast')).toContainText('손님을 찾았는데');
  await expect(tid(page, 'ap-customer'), '답해도 승인할 수 없는 것은 묻지 않는다').toHaveCount(0);
  if (LOGS) await page.screenshot({ path: path.join(LOGS, 'lookup-reject.png') });
  expect(fs.existsSync(path.join(CHANNEL, 'paths')) ? fs.readdirSync(path.join(CHANNEL, 'paths')).length : 0).toBe(before);
  expect(everywhere()).toEqual([]);

  // 같은 걸음을 실패로 저장 — 셸이 보내는 것과 같은 모양으로, 말풍선 글 · 짚은 값에도 번호가 든 채 보낸다.
  const failed = await page.evaluate(async ([steps, tail]) => {
    const cfg = await (await fetch('/sim-config.json')).json();
    const r = await fetch('/sim/failures', { method: 'POST', headers: { 'content-type': 'application/json', 'x-sim-token': cfg.session_token },
      body: JSON.stringify({ trace: steps, flow: '손님 찾기 ' + tail, bubbles: [{ id: 1, step: 1, kind: 'wrong', text: '이 번호 ' + tail + ' 가 안 나와', now: tail, targets: [{ testid: 'cart-pay', text: tail }] }] }) });
    return r.json();
  }, [walked, GUEST.slice(-8)]);
  expect(failed.ok, JSON.stringify(failed)).toBe(true);
  const trace = fs.readFileSync(path.join(CHANNEL, 'fails', failed.case_id, 'trace.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  expect(trace.filter((s) => s.kind === 'input').map((s) => [s.value, s.private])).toEqual([['•'.repeat(8), 'phone']]);
  if (LOGS) fs.cpSync(path.join(CHANNEL, 'fails', failed.case_id), path.join(LOGS, 'lookup-fail'), { recursive: true });
  expect(everywhere()).toEqual([]);
});
