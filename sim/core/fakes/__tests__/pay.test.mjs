// R0-1219-AU · 가짜 결제 칸: 금액 보이기 · 알림 세 가지 · 이 컴퓨터 밖으로 안 나가기. 지어낸 견본 앱의 설정으로 본다. 서버는 시험 안에서 띄운 가짜다.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, beforeEach, test } from 'node:test';
import { createPay, createPayServer, fill, localUrl, readBill } from '../pay.mjs';
import { verdict } from '../pay-page.mjs';

const NOW = Date.parse('2026-12-20T05:00:00Z');
const SECRET = 'made-up-secret', KEY = 'made-up-key';
const CONFIG = {
  path: '/toy-pay',
  values: '${TOY_DIR}/${TOY_FILE:-boot.json}',
  bill: {
    cookies: ['basket', 'basket_done'], url: '${server}/baskets/${key}', headers: { 'x-key': '${key_for_read}' },
    at: { payment: 'payments', where: { 'by.name': 'toy-qr' }, id: 'no', amount: 'price.value', currency: 'price.unit', expires_at: 'until', items: { list: 'lines', title: 'name', quantity: 'count' }, ordered: 'order_no' },
  },
  notify: {
    url: '${server}${hook.path}', sign: { method: 'header_token', header: 'x-toy-sign', secret: '${hook.secret}' },
    bodies: { paid: { type: 'PAID', no: '${id}', total: '${amount}' }, expired: { type: 'OVER', no: '${id}' }, wrong: { type: 'PAID', no: '${id}', total: '${amount}' } },
    wrong_by: 500, refused_status: 422, ignored: 'unknown', expired_note: { ko: '견본 덧말', id: 'Catatan contoh' },
  },
};
const makeBasket = () => ({
  order_no: null, lines: [{ name: 'Lampu <b>A</b>', count: 2 }],
  payments: [
    { by: { name: 'other' }, no: 'p_other', price: { value: 1, unit: 'idr' } },
    { by: { name: 'toy-qr' }, no: 'p_1', price: { value: 12000, unit: 'idr' }, until: new Date(NOW + 125_000).toISOString() },
  ],
});

const hooks = [], reads = [], dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fake-pay-'));
const env = { TOY_DIR: dir };
let basket, hookStatus, hookBody, server, pay;
const app = http.createServer(async (req, res) => {
  let body = ''; for await (const c of req) body += c;
  const json = (status, o) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)); };
  if (req.url === '/hook') {
    hooks.push({ method: req.method, sign: req.headers['x-toy-sign'], raw: body, body: JSON.parse(body) });
    if (hookStatus === 302) { res.writeHead(302, { location: 'https://pay.example.com/' }); return res.end(); }
    return json(hookStatus, hookBody);
  }
  reads.push({ url: req.url, key: req.headers['x-key'] });
  return basket && req.url === '/baskets/b1' ? json(200, basket) : json(404, {});
});
const write = (name, extra = {}) => { fs.writeFileSync(path.join(dir, name), JSON.stringify({ server, key_for_read: KEY, hook: { path: '/hook', secret: SECRET }, ...extra })); return { ...env, TOY_FILE: name }; };
const withNotify = (part) => ({ ...CONFIG, notify: { ...CONFIG.notify, ...part } });
before(async () => {
  await new Promise((ok) => { app.listen(0, '127.0.0.1', ok); });
  server = `http://127.0.0.1:${app.address().port}`;
});
after(() => { app.closeAllConnections(); app.close(); fs.rmSync(dir, { recursive: true, force: true }); });
beforeEach(() => {
  hooks.length = reads.length = 0; basket = makeBasket(); hookStatus = 200; hookBody = { ok: true };
  write('boot.json');
  pay = createPay(CONFIG, { env, now: () => NOW });
});
const COOKIE = 'a=1; basket=b1';
const open = (cookie = COOKIE, p = pay) => p({ method: 'GET', path: '/toy-pay', headers: { cookie }, body: '' });
const press = (kind, { id = 'p_1', p = pay } = {}) => p({ method: 'POST', path: `/toy-pay/${kind}`, headers: { cookie: COOKIE }, body: `id=${id}` });

test('열린 결제의 금액 · 산 것 · 남은 시간을 보이고 아무 알림도 보내지 않는다', async () => {
  const r = await open();
  assert.equal(r.status, 200);
  assert.match(r.body, /data-testid="bank-amount">Rp 12\.000</);
  assert.match(r.body, /Lampu &#60;b&#62;A&#60;\/b&#62; × 2/); // 이름은 글자로만
  assert.match(r.body, /data-testid="bank-time-left">02:05</);
  for (const k of ['paid', 'expired', 'wrong']) assert.ok(r.body.includes(`action="/toy-pay/${k}"`) && r.body.includes(`data-testid="bank-${k}"`), k);
  assert.ok(r.body.includes('data-home="/toy-pay"'));
  assert.deepEqual(reads, [{ url: '/baskets/b1', key: KEY }]);
  assert.equal(hooks.length, 0);
});

test('[돈 냈어요] 한 번 = 알림 한 번 · 열쇠 · 화면의 금액 그대로(숫자)', async () => {
  const r = await press('paid');
  assert.deepEqual(hooks.map(({ method, sign, body }) => ({ method, sign, body })), [{ method: 'POST', sign: SECRET, body: { type: 'PAID', no: 'p_1', total: 12000 } }]);
  assert.match(r.body, /돈 냈다는 알림 1번 보냄 · 서버가 받음 \(200\)/);
  assert.ok(!r.body.includes(SECRET) && !r.body.includes(KEY), '열쇠가 화면에 나오면 안 된다');
});

test('서명 방식 hmac_sha256 은 보낸 본문 그대로를 서명한다 · 모르는 방식은 뜨지 않는다', async () => {
  const sign = (method) => withNotify({ sign: { ...CONFIG.notify.sign, method } });
  await press('paid', { p: createPay(sign('hmac_sha256'), { env, now: () => NOW }) });
  assert.equal(hooks[0].sign, crypto.createHmac('sha256', SECRET).update(hooks[0].raw).digest('hex'));
  assert.throws(() => createPay(sign('nope'), { env }), /모르는 서명 방식: nope/);
});

test('두 번 누르면 두 번 보냈다고 보인다 — 거의 동시에 눌러도', async () => {
  await Promise.all([press('paid'), press('paid')]);
  assert.equal(hooks.length, 2);
  assert.match((await open()).body, /돈 냈다는 알림 2번 보냄/);
});

test('[시간 지남] 은 만료 알림을 보내고 설정의 덧말을 보인다', async () => {
  assert.match((await press('expired')).body, /시간 지났다는 알림 1번 보냄 · 서버가 받음 · 견본 덧말/);
  assert.deepEqual(hooks.map((h) => h.body), [{ type: 'OVER', no: 'p_1' }]);
});

test('[금액이 다른 알림] 은 설정만큼 많게 보내고, 서버가 거절해야 정상이라고 말한다', async () => {
  hookStatus = 422;
  assert.match((await press('wrong')).body, /class="good"[^>]*>금액이 다른 알림 1번 보냄 · 서버가 거절함 \(정상\) \(422\)/);
  assert.equal(hooks[0].body.total, 12500);
  hookStatus = 200;
  assert.match((await press('wrong')).body, /class="bad"[^>]*>금액이 다른 알림 2번 보냄 · 서버가 받아 버림 \(이상\)/);
});

test('설정에 없는 알림은 단추도 길도 없다 · 시각이 없으면 남은 시간을 안 보인다', async () => {
  const { expires_at: _, ...at } = CONFIG.bill.at;
  const p = createPay({ ...CONFIG, bill: { ...CONFIG.bill, at }, notify: { ...CONFIG.notify, bodies: { paid: CONFIG.notify.bodies.paid } } }, { env, now: () => NOW });
  const { body } = await open(COOKIE, p);
  assert.equal(body.match(/<form /g).length, 1);
  assert.doesNotMatch(body, /남은 시간|시간이 끝났/);
  assert.equal((await press('wrong', { p })).status, 404);
  assert.equal(hooks.length, 0);
});

test('서버의 답을 거꾸로 말하지 않는다', () => {
  const good = (kind, status, ignored = false) => verdict({ kind, status, ignored }).good;
  assert.deepEqual([good('paid', 200), good('paid', 200, true), good('paid', 400), good('paid', 500), good('paid', 0)], [true, false, false, false, false]);
  assert.deepEqual([good('wrong', 400), good('wrong', 200), good('wrong', 401), good('wrong', 500)], [true, false, false, false]);
});

test('앱이 모르는 결제라고 답하면 성공이라고 하지 않는다', async () => {
  hookBody = { unknown: true };
  assert.match((await press('paid')).body, /class="bad"[^>]*>돈 냈다는 알림 1번 보냄 · 서버가 모르는 결제라고 함/);
});

test('이 컴퓨터 밖으로는 한 번도 나가지 않는다 — 주소 · 이어 붙인 주소 · 돌려보내기', async () => {
  const went = [];
  const spy = (...a) => { went.push(new URL(a[0]).hostname); return fetch(...a); };
  const tryWith = async (config, extra) => (await press('paid', { p: createPay(config, { env: write('out.json', extra), now: () => NOW, fetch: spy }) })).status;
  for (const bad of ['https://pay.example.com', 'http://127.0.0.1.evil.example', 'http://127.0.0.1@evil.example']) assert.equal(await tryWith(CONFIG, { server: bad }), 502, bad);
  assert.deepEqual(went, []);
  for (const url of ['https://pay.example.com/hook', '${server}.evil.example/hook', '${server}@evil.example/hook']) assert.equal(await tryWith(withNotify({ url })), 502, url);
  assert.equal(hooks.length, 0);
  hookStatus = 302; // 서버가 결제사로 돌려보내도 따라가지 않는다
  assert.equal(await tryWith(CONFIG), 502);
  assert.deepEqual([...new Set(went)], ['127.0.0.1']);
  assert.throws(() => localUrl('https://127.0.0.1/x'), /밖의 주소/);
});

test('설정의 ${이름} 이 값 파일에 없으면 빈칸으로 보내지 않고 멈춘다', async () => {
  assert.throws(() => fill({ a: ['${nope.x}'] }, {}), /값이 없음: nope\.x/);
  assert.equal((await press('paid', { p: createPay(withNotify({ sign: { ...CONFIG.notify.sign, secret: '${hook.gone}' } }), { env, now: () => NOW }) })).status, 502);
  assert.equal(hooks.length, 0);
});

test('화면에 보이던 결제가 아니면 보내지 않는다', async () => {
  const r = await press('paid', { id: 'p_old' });
  assert.equal(r.status, 409);
  assert.match(r.body, /QR 이 바뀌어 보내지 않았습니다/);
  assert.equal(hooks.length, 0);
});

test('결제가 없을 때 · 장바구니가 없을 때 · 쿠키가 깨졌을 때는 안내만 나온다', async () => {
  for (const cookie of ['', 'a=1', 'basket=gone', 'basket=%E0%A4%A']) {
    const r = await open(cookie);
    assert.equal(r.status, 200, cookie);
    assert.match(r.body, /열린 QR 이 없습니다/);
    assert.ok(!r.body.includes('<form'));
  }
  basket.payments = null;
  assert.match((await open()).body, /열린 QR 이 없습니다/);
});

test('주문이 된 뒤에는 두 번째 쿠키로 계속 보인다', async () => {
  basket.order_no = 'o_1';
  assert.match((await open('basket_done=b1')).body, /주문이 만들어졌습니다/);
});

test('시간이 끝난 결제는 끝났다고 보이되 늦은 돈을 보내 볼 수 있다 · 결제가 목록이 아니어도 읽는다', async () => {
  basket.payments[1].until = new Date(NOW - 1000).toISOString();
  const { body } = await open();
  assert.match(body, /쓸 수 있는 시간이 끝났습니다/);
  assert.ok(body.includes('data-testid="bank-paid"'));
  assert.equal(readBill({ ...basket, payments: basket.payments[1] }, CONFIG.bill.at, NOW).id, 'p_1');
});

test('서버가 죽었거나 · 값 파일이 없거나 · 금액을 못 읽으면 그렇게 말한다', async () => {
  for (const e of [{ ...env, TOY_FILE: 'none.json' }, write('dead.json', { server: 'http://127.0.0.1:1' })]) {
    const r = await open(COOKIE, createPay(CONFIG, { env: e }));
    assert.equal(r.status, 502);
    assert.match(r.body, /시험 서버가 답하지 않습니다/);
  }
  basket.payments[1].price = {};
  assert.equal((await open()).status, 502);
});

test('모르는 주소와 방식은 보내지 않는다 · 너무 큰 본문은 받지 않는다', async () => {
  assert.equal((await press('toString')).status, 404);
  assert.equal((await pay({ method: 'GET', path: '/toy-pay/paid', headers: { cookie: COOKIE }, body: 'id=p_1' })).status, 405);
  const s = createPayServer(pay);
  await new Promise((ok) => { s.listen(0, '127.0.0.1', ok); });
  const at = `http://127.0.0.1:${s.address().port}/toy-pay`;
  assert.equal((await fetch(`${at}?x=1`, { headers: { cookie: COOKIE } })).status, 200);
  assert.equal((await fetch(`${at}/paid`, { method: 'POST', body: 'x'.repeat(70_000) }).catch(() => ({ status: 413 }))).status, 413);
  s.closeAllConnections(); s.close();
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
