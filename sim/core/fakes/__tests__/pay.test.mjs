// R0-1219-AU · 가짜 결제 칸: 금액 보이기 · 알림 세 가지 · 이 컴퓨터 밖으로 안 나가기. 지어낸 견본 앱의 설정으로 본다. 서버는 시험 안에서 띄운 가짜다.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, beforeEach, test } from 'node:test';
import { validate } from '../../../../docs/plans/sim-contract-v3/check.mjs';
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
let basket, hookStatus, hookBody, server, pay, later;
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
  write('boot.json'); later = 0;
  pay = createPay(CONFIG, { env, now: () => NOW + later });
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

test('빠르게 두 번 누르면 알림은 한 번 — 거의 동시에도, 답이 온 바로 뒤에도 · 조금 뒤 다시 누르면 또 보낸다', async () => {
  const both = await Promise.all([press('paid'), press('paid')]);
  both.push(await press('paid'));
  for (const r of both) { assert.equal(r.status, 200); assert.match(r.body, /돈 냈다는 알림 1번 보냄 · 서버가 받음/); }
  assert.equal(hooks.length, 1);
  later = 1500;
  assert.match((await press('paid')).body, /돈 냈다는 알림 2번 보냄/);
  assert.equal(hooks.length, 2);
});

test('못 보낸 누름은 세지 않는다 — 서버가 살아나면 바로 다시 누를 수 있다', async () => {
  write('boot.json', { server: 'http://127.0.0.1:1' });
  assert.equal((await press('paid')).status, 502);
  write('boot.json');
  assert.match((await press('paid')).body, /돈 냈다는 알림 1번 보냄/);
  assert.equal(hooks.length, 1);
});

test('[시간 지남] 은 만료 알림을 보내고 설정의 덧말을 보인다', async () => {
  assert.match((await press('expired')).body, /시간 지났다는 알림 1번 보냄 · 서버가 받음 · 견본 덧말/);
  assert.deepEqual(hooks.map((h) => h.body), [{ type: 'OVER', no: 'p_1' }]);
});

test('[금액이 다른 알림] 은 설정만큼 많게 보내고, 서버가 거절해야 정상이라고 말한다', async () => {
  hookStatus = 422;
  assert.match((await press('wrong')).body, /class="good"[^>]*>금액이 다른 알림 1번 보냄 · 서버가 거절함 \(정상\) \(422\)/);
  assert.equal(hooks[0].body.total, 12500);
  hookStatus = 200; later = 2000;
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
    assert.match(r.body, /같은 폰 · 같은 브라우저/);
    assert.ok(!r.body.includes('<form'));
  }
  basket.payments = null;
  assert.match((await open()).body, /열린 QR 이 없습니다/);
});

test('번호 칸이 비면 설정이 적은 칸의 글자에서 꺼낸다 · 모양이 다르면 없는 것 · 번호 칸이 있으면 그것이 먼저', async () => {
  const at = { ...CONFIG.bill.at, id_from: { at: 'code', match: '^TOY-(t_\\w+)$' } };
  const p = createPay({ ...CONFIG, bill: { ...CONFIG.bill, at } }, { env, now: () => NOW + later });
  const mine = basket.payments[1];
  mine.code = 'TOY-t_7';
  assert.equal(readBill(basket, at, NOW).id, 'p_1');
  delete mine.no;
  assert.match((await open(COOKIE, p)).body, /name="id" value="t_7"/);
  await press('paid', { id: 't_7', p });
  assert.deepEqual(hooks.splice(0).map((h) => h.body), [{ type: 'PAID', no: 't_7', total: 12000 }]);
  assert.match((await open()).body, /열린 QR 이 없습니다/, '설정에 안 적은 앱은 전과 같다');
  later = 5000; // 방금 누른 것으로 치는 시간이 지난 뒤
  for (const code of ['REAL-t_7', 'xTOY-t_7', 'TOY-t_7 ', 'TOY-', '', null, undefined]) {
    mine.code = code;
    assert.match((await open(COOKIE, p)).body, /열린 QR 이 없습니다/, String(code));
    assert.equal((await press('paid', { id: 't_7', p })).status, 409, String(code));
  }
  assert.equal(hooks.length, 0);
});

test('주문이 된 뒤에는 두 번째 쿠키로 계속 보인다', async () => {
  basket.order_no = 'o_1';
  assert.match((await open('basket_done=b1')).body, /주문이 만들어졌습니다/);
});

test('시간이 끝난 결제는 끝났다고 보이되 늦은 돈을 보내 볼 수 있다 · 결제가 목록이 아니어도 읽는다', async () => {
  basket.payments[1].until = new Date(NOW - 1000).toISOString();
  const { body } = await open();
  assert.match(body, /QR 시간이 끝났습니다/);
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

// 출처 둘: 가게(쿠키로 찾음) · 계산대(번호를 서버에 물음 · 다른 서버 · 자기 알림 길).
async function twoPlaces(t, { no = 'p_1', total = 7000 } = {}) {
  const till = { open: 't 9', bill: { pay: { no, sum: total, unit: 'idr', until: new Date(NOW + 60_000).toISOString() } }, hooks: [], asked: [], hang: false };
  const s = http.createServer(async (req, res) => {
    let body = ''; for await (const c of req) body += c;
    if (till.hang) return;
    if (req.method === 'POST') till.hooks.push({ url: req.url, body: JSON.parse(body) }); else till.asked.push({ url: req.url, key: req.headers['x-key'] });
    const answer = req.method === 'POST' ? { ok: true } : req.url === '/now' ? { now: { order: till.open } } : req.url === '/bills/t%209' ? till.bill : null;
    res.writeHead(answer ? 200 : 404, { 'content-type': 'application/json' }); res.end(JSON.stringify(answer ?? {}));
  });
  await new Promise((ok) => { s.listen(0, '127.0.0.1', ok); });
  till.stop = () => { s.closeAllConnections(); s.close(); };
  t.after(till.stop);
  const { bill, ...rest } = CONFIG, headers = { 'x-key': '${key_for_read}' };
  const config = { ...rest, bills: [
    { name: 'Toko <A>', bill },
    { name: 'Kasir', bill: { key_from: { url: '${till}/now', headers, at: 'now.order' }, url: '${till}/bills/${key}', headers, at: { payment: 'pay', id: 'no', amount: 'sum', currency: 'unit', expires_at: 'until' } }, notify: { ...CONFIG.notify, url: '${till}/till-hook', bodies: { paid: { done: '${id}', sum: '${amount}' } } } },
  ] };
  const p = createPay(config, { env: write('two.json', { till: `http://127.0.0.1:${s.address().port}` }), now: () => NOW + later });
  const tap = (from, kind = 'paid', id = no) => p({ method: 'POST', path: `/toy-pay/${kind}`, headers: { cookie: COOKIE }, body: String(new URLSearchParams({ id, from })) });
  return { till, config, p, tap, look: () => open(COOKIE, p) };
}
/** 화면에서 n 번째 출처의 칸만. */
const place = (body, n) => body.split('<article ')[n].split('</article>')[0];

test('출처 둘 · 이름 · 금액 · 남은 시간이 따로 보인다 · 번호를 서버에 물어 찾는다', async (t) => {
  const { till, look } = await twoPlaces(t, { no: 'p_9' });
  const { status, body } = await look();
  assert.equal(status, 200);
  for (const [n, name, amount, left] of [[1, 'Toko &#60;A&#62;', '12\\.000', '02:05'], [2, 'Kasir', '7\\.000', '01:00']]) {
    const part = place(body, n);
    assert.match(part, new RegExp(`data-testid="bank-source-${n}">${name}<`));
    assert.match(part, new RegExp(`data-testid="bank-amount-${n}">Rp ${amount}<`));
    assert.match(part, new RegExp(`data-testid="bank-time-left-${n}">${left}<`));
    assert.match(part, new RegExp(`data-testid="bank-paid-${n}" aria-label="${name} · 돈 냈어요"`));
  }
  assert.ok(!place(body, 2).includes('bank-wrong'), '출처마다 적은 알림만 단추가 나온다');
  assert.deepEqual(till.asked, [{ url: '/now', key: KEY }, { url: '/bills/t%209', key: KEY }]);
  till.open = null;
  basket = null;
  const empty = (await look()).body;
  for (const n of [1, 2]) assert.match(place(empty, n), /열린 QR 이 없습니다/);
  assert.match(place(empty, 1), /같은 폰 · 같은 브라우저/);
  assert.doesNotMatch(place(empty, 2), /같은 폰/, '서버에 묻는 출처는 어느 폰에서 열어도 같다');
});

test('출처 둘 · 결제 번호와 금액이 같아도 누른 쪽에만 알림 한 번', async (t) => {
  const { till, tap } = await twoPlaces(t, { no: 'p_1', total: 12000 });
  const [r] = await Promise.all([tap('Kasir'), tap('Kasir')]);
  assert.deepEqual([hooks.length, till.hooks], [0, [{ url: '/till-hook', body: { done: 'p_1', sum: 12000 } }]]);
  assert.match(place(r.body, 2), /돈 냈다는 알림 1번 보냄/);
  assert.doesNotMatch(place(r.body, 1), /번 보냄/);
  await tap('Toko <A>'); // 바로 이어 다른 쪽을 누른 것은 두 번 누름이 아니다
  assert.deepEqual([hooks.length, till.hooks.length], [1, 1]);
});

test('출처 둘 · 다른 쪽의 번호 · 모르는 출처 · 이름 없는 누름 · 그 출처에 없는 알림은 보내지 않는다', async (t) => {
  const { till, tap } = await twoPlaces(t, { no: 'p_9' });
  const tries = [[tap('Kasir', 'paid', 'p_1'), 409], [tap('Toko <A>', 'paid', 'p_9'), 409], [tap('nope'), 409], [tap(''), 409], [tap('Kasir', 'wrong'), 404]];
  for (const [r, status] of tries) assert.equal((await r).status, status);
  assert.equal(hooks.length + till.hooks.length, 0);
});

test('출처 둘 · 한 곳이 죽거나 멈춰도 다른 곳은 보이고 낼 수 있다 · 둘 다 죽으면 502', { timeout: 15_000 }, async (t) => {
  const { till, look, tap } = await twoPlaces(t);
  const alive = (r) => { assert.equal(r.status, 200); assert.match(place(r.body, 1), /Rp 12\.000/); assert.match(place(r.body, 2), /시험 서버가 답하지 않습니다/); };
  till.hang = true;
  alive(await look());
  till.stop();
  alive(await look());
  alive(await tap('Toko <A>'));
  assert.equal(hooks.length, 1);
  assert.equal((await tap('Kasir')).status, 502);
  write('two.json', { server: 'http://127.0.0.1:1', till: 'http://127.0.0.1:1' });
  assert.equal((await look()).status, 502);
});

test('출처 둘 · 시간이 끝난 쪽만 끝났다고 보인다 · 늦은 돈은 그대로 앱 서버에 알리고 판단은 서버가 한다', async (t) => {
  const { till, look, tap } = await twoPlaces(t);
  till.bill.pay.until = new Date(NOW - 1000).toISOString();
  const { body } = await look();
  assert.match(place(body, 2), /QR 시간이 끝났습니다/);
  assert.match(place(body, 1), /bank-time-left-1/);
  assert.match(place((await tap('Kasir')).body, 2), /알림 1번 보냄/);
  assert.equal(till.hooks.length, 1);
});

test('출처 설정의 틀 · 하나(bill)나 여럿(bills) 중 하나만 · 겹친 이름은 뜨지 않는다', async (t) => {
  const { config } = await twoPlaces(t);
  const root = JSON.parse(fs.readFileSync(new URL('../../../../specs/sim/manifest.schema.json', import.meta.url), 'utf8'));
  const errors = (c) => validate({ $ref: '#/$defs/v3/$defs/fake_pay' }, c, root);
  const [first, second] = config.bills, { key_from: _, ...noKey } = second.bill;
  assert.deepEqual([errors(CONFIG), errors(config)], [[], []]);
  for (const bad of [{ ...config, bill: CONFIG.bill }, { ...config, bills: undefined }, { ...config, bills: [] }, { ...config, bills: [{ bill: first.bill }] }, { ...config, bills: [{ name: 'x', bill: noKey }] }]) assert.ok(errors(JSON.parse(JSON.stringify(bad))).length > 0);
  for (const bad of [{ ...config, bill: CONFIG.bill }, { ...config, bills: undefined }, { ...config, bills: [] }]) assert.throws(() => createPay(bad, { env }), /bill 이나 bills/);
  assert.throws(() => createPay({ ...config, bills: [first, { ...second, name: first.name }] }, { env }), /이름이 비었거나 겹친다/);
});

test('색은 이름으로만 쓴다 · 모든 단추에 한국어와 인니어가 있다', async () => {
  const { body } = await open();
  const css = /<style>([\s\S]*?)<\/style>/.exec(body)[1].replace(/:root \{[^}]*\}/, '');
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b|rgb|hsl/i);
  const buttons = [...body.matchAll(/<button[^>]*>([^<]+)\n<small lang="id">([^<]+)<\/small>/g)];
  assert.equal(buttons.length, 3);
  for (const [, ko, id] of buttons) { assert.match(ko, /[가-힣]/); assert.doesNotMatch(id, /[가-힣]/); }
});

// M1-1219-IK — 다른 기기에서 열기 · 가짜 결제사일 때만 있기.
async function waitingShop(t, carts) {
  const state = { carts, fake: true, listed: true, hooks: [] };
  const s = http.createServer(async (req, res) => {
    let body = ''; for await (const c of req) body += c;
    const json = (status, o) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)); };
    if (req.method === 'POST') { state.hooks.push(JSON.parse(body)); const c = Object.values(state.carts).find((x) => x.payments[0].no === JSON.parse(body).no); c.order_no = 'o'; return json(200, { ok: true }); }
    if (req.url === '/fake') return json(state.fake ? 200 : 404, []);
    if (req.url === '/waiting') return state.listed ? json(200, { open: Object.keys(state.carts) }) : json(404, {});
    const c = state.carts[req.url.split('/baskets/')[1]];
    return c ? json(200, c) : json(404, {});
  });
  await new Promise((ok) => { s.listen(0, '127.0.0.1', ok); });
  t.after(() => { s.closeAllConnections(); s.close(); });
  const config = { ...CONFIG, only_if: '${shop}/fake', bill: { ...CONFIG.bill, open_from: { url: '${shop}/waiting', at: 'open' }, url: '${shop}/baskets/${key}' }, notify: { ...CONFIG.notify, url: '${shop}/hook' } };
  const p = createPay(config, { env: write('waiting.json', { shop: `http://127.0.0.1:${s.address().port}` }), now: () => NOW });
  return { state, config, look: (query = '', cookie = '') => p({ method: 'GET', path: '/toy-pay', query, headers: { cookie }, body: '' }), tap: (id, cookie = '') => p({ method: 'POST', path: '/toy-pay/paid', headers: { cookie }, body: `id=${id}` }) };
}
const cart = (no, value, { order_no = null, left = 60_000 } = {}) => ({ order_no, lines: [{ name: `Barang ${no}`, count: 1 }], payments: [{ by: { name: 'toy-qr' }, no, price: { value, unit: 'idr' }, until: new Date(NOW + left).toISOString() }] });

test('쿠키가 없는 기기에서도 기다리는 결제가 보인다 · 최근 것이 먼저, 나머지는 고르는 목록 · 끝난 것과 시간 지난 것은 없다', async (t) => {
  const { look, config } = await waitingShop(t, { done: cart('p_done', 900, { order_no: 'x' }), late: cart('p_late', 800, { left: -1 }), new: cart('p_new', 2000), old: cart('p_old', 1000) });
  assert.deepEqual(validate({ $ref: '#/$defs/v3/$defs/fake_pay' }, config, JSON.parse(fs.readFileSync(new URL('../../../../specs/sim/manifest.schema.json', import.meta.url), 'utf8'))), []);
  const first = (await look()).body;
  assert.match(first, /bank-amount">Rp 2\.000</);
  assert.deepEqual([...first.matchAll(/href="([^"]+)"/g)].map((m) => m[1]), ['/toy-pay?pick=p_old']);
  assert.doesNotMatch(first, /p_done|p_late/);
  const picked = (await look('pick=p_old')).body;
  assert.match(picked, /bank-amount">Rp 1\.000</); assert.ok(picked.includes('data-home="/toy-pay?pick=p_old"')); assert.ok(picked.includes('href="/toy-pay?pick=p_new"'));
  assert.match((await look('', 'basket=old')).body, /bank-amount">Rp 1\.000</, '쿠키의 것이 먼저다');
});

test('목록에서 고른 결제를 그 금액으로 한 번 넘긴다 · 넘긴 뒤 결과가 남는다 · 목록에 없는 번호는 안 보낸다', async (t) => {
  const { state, look, tap } = await waitingShop(t, { new: cart('p_new', 2000), old: cart('p_old', 1000) });
  assert.equal((await tap('p_none')).status, 409); assert.deepEqual(state.hooks, []);
  assert.match((await tap('p_old')).body, /주문이 만들어졌습니다/);
  assert.deepEqual(state.hooks, [{ type: 'PAID', no: 'p_old', total: 1000 }]);
  await tap('p_new');
  assert.match((await look()).body, /주문이 만들어졌습니다/);
});

test('가짜 결제사를 끼운 서버가 아니면 화면도 단추도 없고 아무것도 안 보낸다 · 서버가 죽어도 안 보낸다', async (t) => {
  const { state, look, tap } = await waitingShop(t, { new: cart('p_new', 2000) });
  state.fake = false;
  for (const r of [await look(), await look('', 'basket=new'), await tap('p_new'), await tap('p_new', 'basket=new')]) { assert.equal(r.status, 404); assert.doesNotMatch(r.body, /<form|2\.000/); }
  assert.deepEqual(state.hooks, []);
  const dead = createPay({ ...CONFIG, only_if: 'http://127.0.0.1:1/fake' }, { env, now: () => NOW });
  assert.equal((await press('paid', { p: dead })).status, 502); assert.equal(hooks.length, 0);
});

test('기다리는 목록이 없는 옛 서버에서는 전처럼 쿠키로만 찾는다', async (t) => {
  const { state, look } = await waitingShop(t, { new: cart('p_new', 2000) });
  state.listed = false;
  assert.match((await look('', 'basket=new')).body, /bank-amount">Rp 2\.000</);
  assert.match((await look()).body, /같은 폰 · 같은 브라우저/);
});
