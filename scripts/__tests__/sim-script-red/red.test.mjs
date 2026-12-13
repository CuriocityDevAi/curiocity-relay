// M3-1212-J — 승인으로 만든 대본이 "맞으면 초록 · 틀리면 빨강" 인지 자동으로 증명한다.
// 가짜 앱(작은 POS + 손님 화면)을 일부러 망가뜨려 가며 같은 대본을 playwright 로 돌리고 종료 코드를 본다.
// 실행: node --test scripts/__tests__/sim-script-red/red.test.mjs   (@playwright/test 필요 · 서버·DB 불필요)
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { buildCheckedScript } from '../../sim-trace-to-playwright.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));

// 승인 때 저장된 것: 걸은 4단계 + 정답 값 8개 + 다시 보이면 안 되는 것 1개.
const steps = [
  { n: 1, app: 'pos', kind: 'click', testid: 'product', screen: 'pos.sell' },
  { n: 2, app: 'pos', kind: 'click', testid: 'cart-pay', screen: 'pos.cart' },
  { n: 3, app: 'pos', kind: 'click', testid: 'pay-cash', screen: 'pos.checkout', label: 'Cash' },
  { n: 4, app: 'cd', kind: 'click', selector: '[role="button"]:contains("Yes")', screen: 'cd.confirm' },
];
const value = (app, testid, assert_type, expected = '') => ({ app, testid, assert_type, expected, visible: true });
const expected = {
  payment_mode: 'sandbox',
  steps: [
    { n: 2, values: [{ ...value('pos', 'total', 'exact', '#10 · Rp 32,000'), value_type: 'amount' }, value('cd', 'cd-total', 'exact', 'Rp 32.000')] },
    { n: 3, values: [value('pos', 'order-no', 'numeric_fuzzy', 'Order #0012'), value('cd', 'balance', 'exact', 'Rp 1.500'), value('cd', 'cd-total', 'exact', 'Rp 32.000')] }, // cd-total = 앞 단계에서 이어지다 곧 사라진 값
    { n: 4, values: [value('pos', 'receipt', 'visible'), value('cd', 'flash', 'exact', 'Saved'), value('cd', 'left', 'exact', 'Rp 1.200')] },
  ],
  alerts: [{ app: 'pos', text: 'Printer error 12' }], // 승인할 때도 떠 있던 오류는 괜찮다
  absent_asserts: [{ targets: [{ app: 'pos', testid: 'stuck-error' }] }],
};

// 화면마다 [testid, 글자, 누르면 갈 화면]. broken = 이번에 일부러 망가뜨린 곳.
function screensOf(broken) {
  const screens = {
    'pos.sell': [['product', 'Croissant', 'pos.cart']],
    'pos.cart': [['cart-pay', 'Pay', 'pos.checkout']],
    'pos.checkout': [['total', 'Rp 32,000.00'], ['pay-cash', 'Cash', 'pos.done']],
    'pos.done': [['order-no', 'Order #' + (1000 + Math.floor(Math.random() * 9000))], ['receipt', 'Receipt']],
  };
  if (broken === 'value') screens['pos.checkout'][0][1] = 'Rp 35,000.00';
  if (broken === 'label') screens['pos.checkout'][1][1] = 'Refund';
  if (broken === 'button') screens['pos.checkout'].pop();
  if (broken === 'order') [screens['pos.sell'][0][2], screens['pos.cart'][0][2], screens['pos.checkout'][1][2]] = ['pos.checkout', 'pos.done', 'pos.cart'];
  if (broken === 'inert') for (const items of Object.values(screens)) items.forEach((it) => { it.length = 2; });
  if (broken === 'hidden') screens['pos.done'].pop();
  if (broken === 'error') screens['pos.done'].push(['stuck-error', 'Failed']);
  if (broken === 'screen') { screens['pos.other'] = screens['pos.cart']; screens['pos.sell'][0][2] = 'pos.other'; }
  return screens;
}

// 셸과 두 앱 화면 — 대본이 쓰는 것만 흉내 낸다 (단계 기록 · iframe 2개 · 지나간 화면은 숨긴 채 남는다).
const shell = (broken) => `<!doctype html><div id="root"><header class="hdr">sim</header></div>
<iframe id="frame-pos" src="/pos"></iframe><iframe id="frame-cd" src="/cd"></iframe>
<script>
window.__shell_state__ = { config: {}, steps: [], stepAlerts: { 3: [{ app: 'pos', text: 'Printer error 7' }] } };
if (${broken === 'new-alert'}) setTimeout(() => { window.__shell_state__.stepAlerts[4] = [{ app: 'cd', text: 'Payment failed' }]; }, 1000);
addEventListener('message', ({ data }) => {
  window.__shell_state__.steps.push(data);
  document.getElementById('frame-cd').contentWindow.postMessage(data.testid, '*');
});
</script>`;
const pos = (broken) => `<!doctype html><body><script>
const screens = ${JSON.stringify(screensOf(broken))};
function show(id) {
  document.querySelectorAll('section').forEach((s) => { s.hidden = true; });
  const section = document.createElement('section');
  for (const [testid, text, next] of screens[id]) {
    const el = document.createElement('button');
    el.dataset.testid = testid;
    el.textContent = text;
    el.onclick = () => { parent.postMessage({ app: 'pos', kind: 'click', testid, label: text, screen: id }, '*'); if (next) setTimeout(() => show(next), 200); };
    section.append(el);
  }
  if (${broken === 'covered'} && id === 'pos.checkout') section.insertAdjacentHTML('beforeend', '<div style="position:fixed;inset:0;background:#0008">Loading…</div>');
  document.body.append(section);
  // 오류가 2초 늦게 떴다가 0.5초 만에 사라진다
  if (${broken === 'late-error'} && id === 'pos.done') setTimeout(() => {
    section.insertAdjacentHTML('beforeend', '<p data-testid="stuck-error">Failed</p>');
    setTimeout(() => section.lastChild.remove(), 500);
  }, 2000);
}
show('pos.sell');
</script>`;
const cd = (broken) => `<!doctype html><body><main></main><script>
const main = document.querySelector('main');
onmessage = ({ data }) => setTimeout(() => {
  const wrongLater = (ms) => setTimeout(() => { main.querySelector('[data-testid=balance],[data-testid=left]').textContent = 'Rp 9.999'; }, ms);
  if (data === 'cart-pay') main.innerHTML = '<p data-testid="cd-total">Rp 32.000</p>';
  if (data === 'pay-cash') main.innerHTML = '${broken === 'leaving' ? '<p data-testid="cd-total">Rp 35.000</p>' : ''}<p data-testid="balance">${broken === 'balance' ? 'Rp 0' : 'Rp 1.500'}</p><div role="button"${broken === 'late-before' ? ' hidden' : ''}>Yes, that is me</div>';
  if (${broken === 'late-before'} && data === 'pay-cash') { wrongLater(1200); setTimeout(() => { main.querySelector('[role=button]').hidden = false; }, 2000); }
  main.querySelector('[role=button]')?.addEventListener('click', () => {
    parent.postMessage({ app: 'cd', kind: 'click', testid: null, selector: '[role="button"]:contains("Yes")', screen: 'cd.confirm' }, '*');
    main.innerHTML = '<p data-testid="flash">Saved</p><p data-testid="left">Rp 1.200</p>';
    if (${broken === 'late-value'}) wrongLater(200);
    if (${broken === 'late-value-1s'}) wrongLater(1000);
    setTimeout(() => { main.innerHTML = ''; }, 1500); // 손님 화면이 처음으로 돌아간다 — 지켜보는 3초 안이어도 초록이어야 한다
  });
}, 200);
</script>`;

let server, dir, broken;
before(async () => {
  dir = fs.mkdtempSync(path.join(here, '.run-')); // 대본이 @playwright/test 를 찾을 수 있게 리포 안에 둔다
  const { text } = buildCheckedScript({ walked: 4, pathId: 'red', steps, expected });
  // 빨강을 기다리는 시간만 줄인다 — 나머지는 승인 때 만들어지는 대본 그대로.
  let quick = text;
  for (const [was, now] of [['FIRST_STEP_MS = 60000', 'FIRST_STEP_MS = 8000'], ['const STEP_MS = 45000', 'const STEP_MS = 4000'], ['GONE_MS = 10000', 'GONE_MS = 4000']]) {
    assert.ok(quick.includes(was), was);
    quick = quick.replace(was, now);
  }
  fs.writeFileSync(path.join(dir, 'red.spec.mjs'), quick);
  server = http.createServer((req, res) => {
    const page = { '/': shell, '/pos': pos, '/cd': cd }[req.url];
    res.writeHead(page ? 200 : 404, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(page?.(broken));
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
});
after(() => { server?.close(); if (dir) fs.rmSync(dir, { recursive: true, force: true }); });

const run = (how) => new Promise((resolve, reject) => {
  broken = how;
  const p = spawn('npx', ['--no-install', 'playwright', 'test', '-c', here], { env: { ...process.env, SCRIPT_DIR: dir, SIM_PORT: String(server.address().port) } });
  let out = '';
  p.stdout.on('data', (d) => { out += d; });
  p.stderr.on('data', (d) => { out += d; });
  p.on('error', reject);
  p.on('close', (code) => resolve({ code, out }));
});

test('ⓐ 승인 때와 같은 화면 → 초록 (주문 번호와 금액 표기가 달라도)', async () => {
  const { code, out } = await run(null);
  assert.equal(code, 0, out);
  assert.match(out, /1 passed/);
});

// 망가뜨린 곳 → 빨강이 나야 하는 자리. 자리까지 봐서 엉뚱한 이유의 빨강을 통과로 세지 않는다.
for (const [name, how, where] of [
  ['ⓑ 금액 글자가 다르다', 'value', /32\[\.,\]\?000[\s\S]*Rp 35,000\.00/],
  ['ⓑ 손님 잔액이 다르다', 'balance', /Rp 1\.500[\s\S]*Rp 0/],
  ['ⓑ 앞 단계에서 이어진 금액이 누른 뒤 바뀐다', 'leaving', /바뀌면 안 되는 값 Rp 32\.000[\s\S]*Rp 35\.000/],
  ['ⓒ 버튼이 없다', 'button', /#3 · pos[\s\S]*locator\.(click|waitFor): Timeout|locator\.(click|waitFor): Timeout[\s\S]*pay-cash/],
  ['ⓒ 버튼이 가려졌다', 'covered', /intercepts pointer events/],
  ['ⓓ 단계 순서가 바뀌었다', 'order', /locator\.(click|waitFor): Timeout[\s\S]*cart-pay/],
  ['버튼은 있으나 눌러도 아무 일이 없다 (진단 실험 A)', 'inert', /cart-pay/],
  ['보여야 할 것이 안 보인다', 'hidden', /receipt/],
  ['다시 보이면 안 되는 것이 보인다', 'error', /stuck-error/],
  ['마지막 값이 맞게 떴다가 0.2초 뒤 틀려진다', 'late-value', /맞게 떴다가 바뀐 값 Rp 1\.200[\s\S]*Rp 9\.999/],
  ['마지막 값이 맞게 떴다가 1초 뒤 틀려지고 곧 사라진다', 'late-value-1s', /맞게 떴다가 바뀐 값 Rp 1\.200[\s\S]*Rp 9\.999/],
  ['중간 단계 값이 맞게 떴다가 다음을 누르기 전에 틀려진다', 'late-before', /맞게 떴다가 바뀐 값 Rp 1\.500[\s\S]*Rp 9\.999/],
  ['보이면 안 되는 오류가 2초 뒤 잠깐 뜬다', 'late-error', /보이면 안 되는 것이 뜸 stuck-error[\s\S]*Failed/],
  ['버튼 글자만 다르다 (Cash → Refund)', 'label', /Cash[\s\S]*Refund/],
  ['승인할 때 없던 오류 문구가 뜬다', 'new-alert', /승인할 때 없던 오류 문구가 뜸[\s\S]*Payment failed/],
  ['다른 화면에서 눌렀다', 'screen', /pos\.cart[\s\S]*pos\.other/],
]) {
  test(`${name} → 빨강`, async () => {
    const { code, out } = await run(how);
    assert.equal(code, 1, out);
    assert.match(out, /1 failed/);
    assert.match(out, where);
  });
}
