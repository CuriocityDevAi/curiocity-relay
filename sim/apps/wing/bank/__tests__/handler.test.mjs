// R0-1219-AS · 가짜 은행 칸: 금액 보이기 · 알림 세 가지 · 이 컴퓨터 밖으로 안 나가기. 서버는 시험 안에서 띄운 가짜다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, beforeEach, test } from 'node:test';
import { createBank, localUrl, readBill } from '../handler.mjs';
import { renderPage, verdict } from '../page.mjs';

const NOW = Date.parse('2026-12-20T05:00:00Z');
const TOKEN = 'made-up-token', KEY = 'pk_made_up';
const makeCart = () => ({
  id: 'cart_1', currency_code: 'idr', completed_at: null,
  items: [{ product_title: 'Es <b>Teh</b>', quantity: 2 }],
  payment_collection: { payment_sessions: [
    { provider_id: 'pp_other', amount: 1, data: { payment_request_id: 'other' } },
    { provider_id: 'pp_xendit_qris_default', amount: 19800, currency_code: 'idr', data: { payment_request_id: 'pr_1', expires_at: new Date(NOW + 125_000).toISOString() } },
  ] },
});

const hooks = [], reads = [], dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wing-bank-'));
let cart, hookStatus, hookBody, backend, bank;
const server = http.createServer(async (req, res) => {
  let body = ''; for await (const c of req) body += c;
  const json = (status, o) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)); };
  if (req.url === '/hooks/payment/xendit') {
    hooks.push({ method: req.method, token: req.headers['x-callback-token'], body: JSON.parse(body) });
    if (hookStatus === 302) { res.writeHead(302, { location: 'https://api.xendit.co/' }); return res.end(); }
    return json(hookStatus, hookBody);
  }
  reads.push({ url: req.url, key: req.headers['x-publishable-api-key'] });
  return cart && req.url === `/store/carts/${cart.id}` ? json(200, { cart }) : json(404, {});
});
const bootFile = (name, extra = {}) => {
  const file = path.join(dir, name);
  fs.writeFileSync(file, JSON.stringify({ backend_url: backend, publishable_key: KEY, webhook: { path: '/hooks/payment/xendit', header: 'x-callback-token', token: TOKEN }, ...extra }));
  return file;
};
before(async () => {
  await new Promise((ok) => { server.listen(0, '127.0.0.1', ok); });
  backend = `http://127.0.0.1:${server.address().port}`;
});
after(() => { server.closeAllConnections(); server.close(); fs.rmSync(dir, { recursive: true, force: true }); });
beforeEach(() => {
  hooks.length = reads.length = 0; cart = makeCart(); hookStatus = 200; hookBody = { ok: true };
  bank = createBank({ bootFile: bootFile('boot.json'), now: () => NOW });
});
const COOKIE = 'a=1; _medusa_cart_id=cart_1';
const open = (cookie = COOKIE, b = bank) => b({ method: 'GET', path: '/sim-pay', query: new URLSearchParams(), headers: { cookie }, body: '' });
const press = (kind, { id = 'pr_1', b = bank } = {}) => b({ method: 'POST', path: `/sim-pay/${kind}`, query: new URLSearchParams(), headers: { cookie: COOKIE }, body: `id=${id}` });

test('열린 QR 의 금액 · 주문 · 남은 시간을 보이고 아무 알림도 보내지 않는다', async () => {
  const r = await open();
  assert.equal(r.status, 200);
  assert.match(r.body, /data-testid="bank-amount">Rp 19\.800</);
  assert.match(r.body, /Es &#60;b&#62;Teh&#60;\/b&#62; × 2/); // 상품 이름은 글자로만
  assert.match(r.body, /data-testid="bank-time-left">02:05</);
  for (const k of ['paid', 'expired', 'wrong']) assert.ok(r.body.includes(`data-testid="bank-${k}"`), k);
  assert.deepEqual(reads, [{ url: '/store/carts/cart_1', key: KEY }]);
  assert.equal(hooks.length, 0);
});

test('[돈 냈어요] 한 번 = 알림 한 번 · 시험용 열쇠 · 화면의 금액 그대로', async () => {
  const r = await press('paid');
  assert.deepEqual(hooks, [{ method: 'POST', token: TOKEN, body: { event: 'payment.capture', data: { payment_request_id: 'pr_1', status: 'SUCCEEDED', request_amount: 19800 } } }]);
  assert.match(r.body, /돈 냈다는 알림 1번 보냄 · 서버가 받음 \(200\)/);
  assert.ok(!r.body.includes(TOKEN) && !r.body.includes(KEY), '열쇠가 화면에 나오면 안 된다');
});

test('두 번 누르면 두 번 보냈다고 보인다 — 거의 동시에 눌러도', async () => {
  await Promise.all([press('paid'), press('paid')]);
  assert.equal(hooks.length, 2);
  assert.match((await open()).body, /돈 냈다는 알림 2번 보냄/);
});

test('[시간 지남] 은 만료 알림을 보낸다', async () => {
  const r = await press('expired');
  assert.match(r.body, /시간 지났다는 알림 1번 보냄 · 서버가 받음 · 손님 화면의 QR 은 제 시간까지 남습니다/);
  assert.deepEqual(hooks.map((h) => [h.body.event, h.body.data.status]), [['payment_request.expiry', 'EXPIRED']]);
});

test('[금액이 다른 알림] 은 1.000 많게 보내고, 서버가 거절해야 정상이라고 말한다', async () => {
  hookStatus = 400;
  assert.match((await press('wrong')).body, /class="good"[^>]*>금액이 다른 알림 1번 보냄 · 서버가 거절함 \(정상\) \(400\)/);
  assert.equal(hooks[0].body.data.request_amount, 20800);
  hookStatus = 200;
  assert.match((await press('wrong')).body, /class="bad"[^>]*>금액이 다른 알림 2번 보냄 · 서버가 받아 버림 \(이상\)/);
});

test('서버의 답을 거꾸로 말하지 않는다', () => {
  const good = (kind, status, ignored = false) => verdict({ kind, status, ignored }).good;
  assert.deepEqual([good('paid', 200), good('paid', 200, true), good('paid', 400), good('paid', 500), good('paid', 0)], [true, false, false, false, false]);
  assert.deepEqual([good('wrong', 400), good('wrong', 200), good('wrong', 401), good('wrong', 500)], [true, false, false, false]);
});

test('진짜 결제사 주소로는 한 번도 나가지 않는다 — 주소 · 경로 · 돌려보내기', async () => {
  const went = [];
  const spy = (...a) => { went.push(new URL(a[0]).hostname); return fetch(...a); };
  for (const extra of [{ backend_url: 'https://api.xendit.co' }, { backend_url: 'http://127.0.0.1.evil.example' }]) {
    const r = await press('paid', { b: createBank({ bootFile: bootFile('out.json', extra), now: () => NOW, fetch: spy }) });
    assert.equal(r.status, 502);
  }
  assert.deepEqual(went, []);
  for (const hookPath of ['https://api.xendit.co/v3/payment_requests', '//api.xendit.co/x']) {
    const file = bootFile('hook.json', { webhook: { path: hookPath, header: 'x-callback-token', token: TOKEN } });
    assert.equal((await press('paid', { b: createBank({ bootFile: file, now: () => NOW, fetch: spy }) })).status, 502);
  }
  hookStatus = 302; // 서버가 결제사로 돌려보내도 따라가지 않는다
  assert.equal((await press('paid', { b: createBank({ bootFile: bootFile('b.json'), now: () => NOW, fetch: spy }) })).status, 502);
  assert.deepEqual([...new Set(went)], ['127.0.0.1']);
  assert.throws(() => localUrl('/x', 'https://127.0.0.1'), /밖의 주소/);
});

test('화면에 보이던 QR 이 아니면 보내지 않는다', async () => {
  const r = await press('paid', { id: 'pr_old' });
  assert.equal(r.status, 409);
  assert.match(r.body, /QR 이 바뀌어 보내지 않았습니다/);
  assert.equal(hooks.length, 0);
});

test('QR 이 없을 때 · 장바구니가 없을 때 · 쿠키가 깨졌을 때는 안내만 나온다', async () => {
  for (const cookie of ['', 'a=1', '_medusa_cart_id=cart_gone', '_medusa_cart_id=%E0%A4%A']) {
    const r = await open(cookie);
    assert.equal(r.status, 200, cookie);
    assert.match(r.body, /열린 QR 이 없습니다/);
    assert.ok(!r.body.includes('<form'));
  }
  cart.payment_collection = null;
  assert.match((await open()).body, /열린 QR 이 없습니다/);
});

test('주문이 된 뒤에는 Wing 이 옮겨 둔 쿠키로 계속 보인다', async () => {
  cart.completed_at = '2026-12-20T05:00:01Z';
  assert.match((await open('_wing_paid_cart=cart_1')).body, /주문이 만들어졌습니다/);
});

test('시간이 끝난 QR 은 끝났다고 보이되 늦은 돈을 보내 볼 수 있다', async () => {
  const bill = readBill(cart, NOW + 999_000);
  assert.equal(bill.secondsLeft, 0);
  const html = renderPage({ bill, notices: [], problem: '', wrongBy: 1000 });
  assert.match(html, /QR 시간이 끝났습니다/);
  assert.ok(html.includes('data-testid="bank-paid"'));
});

test('서버가 죽었거나 시작 기록이 없으면 그렇게 말한다 · 모르는 주소와 방식은 보내지 않는다', async () => {
  for (const file of [path.join(dir, 'none.json'), bootFile('dead.json', { backend_url: 'http://127.0.0.1:1' })]) {
    const r = await open(COOKIE, createBank({ bootFile: file }));
    assert.equal(r.status, 502);
    assert.match(r.body, /시험 서버가 답하지 않습니다/);
  }
  assert.equal((await press('toString')).status, 404);
  assert.equal((await bank({ method: 'GET', path: '/sim-pay/paid', query: new URLSearchParams(), headers: { cookie: COOKIE }, body: 'id=pr_1' })).status, 405);
  assert.equal(hooks.length, 0);
});

test('색은 이름으로만 쓴다 · 모든 단추에 한국어와 인니어가 있다', async () => {
  const { body } = await open();
  const css = /<style>([\s\S]*?)<\/style>/.exec(body)[1].replace(/:root \{[^}]*\}/, '');
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b|rgb|hsl/i);
  const buttons = [...body.matchAll(/<button[^>]*>([^<]+)\n<small lang="id">([^<]+)<\/small>/g)];
  assert.equal(buttons.length, 3);
  for (const [, ko, id] of buttons) { assert.match(ko, /[가-힣]/); assert.doesNotMatch(id, /[가-힣]/); }
});
