// M1-1219-BP — 가게 한 벌(sim/apps/one-shop)의 나머지 씨앗을 POS 설계심 · Wing 설계심과 견준다. 띄우지 않고 설정만 읽는다.
// 실행: node --test sim/verify/store-seed.test.mjs   (계획서 docs/plans/sim-pos-wing-one-db-plan-20261220.md 일감 4b)
// 띄운 서버에서 직접 본 것(POS 판매 → Wing 재고)은 이 시험이 아니라 리포트의 실측 줄에 적는다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { checkRecipe } from '../core/boot/run.mjs';
import { createPay } from '../core/fakes/pay.mjs';

const APPS = path.resolve(import.meta.dirname, '../apps'), HERE = path.join(APPS, 'one-shop');
const readJson = (f) => JSON.parse(fs.readFileSync(path.join(APPS, f), 'utf8'));
const recipe = readJson('one-shop/boot.json'), manifest = readJson('one-shop/manifest.json');
const rows = (f) => readJson(`one-shop/seed/${f}`).rows;
const step = (name) => recipe.steps.find((s) => s.name === name);
const posAdapter = manifest.compose[0].adapter;

test('레시피가 맞고, 새 단계가 계산대를 열기 전에 돈다', () => {
  assert.deepEqual(checkRecipe(recipe), []);
  const at = (n) => recipe.steps.findIndex((s) => s.name === n);
  for (const n of ['extras', 'pos-tax', 'points-and-guest']) {
    assert.ok(at(n) > at('pos-products'), `${n} 는 상품 · 매장 번호를 안 뒤`);
    assert.ok(at(n) < at('register'), `${n} 는 계산대를 열기 전`);
  }
});

test('세금: PIM 3 10% · Plaza Senayan 0% 를 POS 세금(pb1_pct)에도 같은 자료로 넣는다', () => {
  assert.deepEqual(Object.fromEntries(rows('stores.json').map((s) => [s.name, s.tax])), { 'PIM 3': 10, 'Plaza Senayan': 0 });
  const [list, put] = step('pos-tax').http;
  assert.deepEqual(list.list, { name: 'locs', at: 'stock_locations', on: 'name' });
  assert.deepEqual(put.each, { file: 'seed/stores.json', join: 'locs' });
  assert.equal(put.method, 'PUT');
  assert.ok(put.url.endsWith('/admin/pos/settings?location_id=${row.id}'), put.url);
  assert.deepEqual(put.body, { pb1_pct: '${row.tax}' });
});

test('케이크: 하나만 재고를 세고, 그 번호 · 수량이 재고 단계의 값과 같고, 매장 둘 다에 넣는다', () => {
  const extras = rows('extras.json'), counted = extras.filter((r) => r.count_stock);
  assert.equal(counted.length, 1);
  assert.equal(recipe.vars.cake_sku, counted[0].sku);
  assert.equal(recipe.vars.cake_stock, counted[0].stock);
  assert.ok(counted[0].stock > 0);
  const http = step('extras').http;
  assert.equal(http[0].body.variants[0].manage_inventory, '${row.count_stock}');
  const levels = http.filter((q) => q.url?.endsWith('/location-levels'));
  assert.deepEqual(levels.map((q) => q.body.location_id).sort(), ['${store_a}', '${store_b}']);
  for (const q of levels) assert.equal(q.body.stocked_quantity, '${cake_stock}');
  // 목록을 handle 로 좁혀 읽는다 — 자료 줄이 다 들어 있어야 join 이 맞는다
  for (const q of http.filter((x) => x.url.includes('handle[]='))) for (const r of extras) assert.ok(q.url.includes(`handle[]=${r.handle}`), `${r.handle} · ${q.url}`);
});

test('상품: POS 4개는 idr-seed.ts 그대로 · 얹는 상품은 POS 씨앗 · storeport 견본과 번호도 handle 도 안 겹침 · 새 사진 0', () => {
  const src = fs.readFileSync(path.join(APPS, posAdapter, 'seed/idr-seed.ts'), 'utf8');
  for (const p of rows('products.json')) {
    assert.ok(src.includes(`sku: "${p.sku}"`), p.sku);
    assert.ok(src.includes(`title: "${p.title}"`), p.title);
    assert.ok(src.includes(`amount: ${p.price}`), `${p.title} ${p.price}`);
  }
  const taken = new Set([...rows('products.json'), ...rows('replaced.json')].map((r) => r.handle));
  for (const r of rows('extras.json')) {
    assert.ok(!taken.has(r.handle), r.handle);
    assert.ok(!src.includes(r.sku), r.sku);
    assert.equal(r.photo, undefined, '케이크 사진은 아직 없다(계획서 9절 물음 2)');
  }
  assert.equal(step('extras').http[0].body.thumbnail, undefined);
});

test('두 언어 이름: 얹는 상품마다 인니어 · 영어가 있고, 손님이 받는 이름으로 둘 다 확인한다', () => {
  assert.deepEqual(rows('names.json').map((r) => r.handle).sort(), rows('extras.json').map((r) => r.handle).sort());
  for (const r of rows('names.json')) assert.ok(r.name_id && r.name_en && r.name_id !== r.name_en, r.handle);
  const checks = step('extras').http.filter((q) => q.expect?.file === 'seed/names.json');
  assert.deepEqual(checks.map((q) => [q.headers['x-medusa-locale'], q.expect.same.title]), [['id-ID', 'name_id'], ['en-US', 'name_en']]);
});

test('손님 · 포인트: POS 설계심의 시험 손님과 같은 값 · 포인트를 바로 켠다', () => {
  const want = readJson(`${posAdapter}/sim.config.json`).replay.fixtures.test_customer;
  assert.deepEqual(rows('customers.json'), [{ name: want.name, email: want.email, phone: want.phone }]);
  const [points, guest] = step('points-and-guest').http;
  assert.deepEqual(points.body.settings, { enabled: true });
  assert.equal(points.body.apply.mode, 'now');
  assert.ok(points.body.reason.length >= 5, '서버는 까닭 5글자 이상을 받는다');
  assert.equal(guest.body.metadata.phone_e164, '${row.phone}');
});

// ── 가짜 은행: POS QR (R0-1219-BX 의 세 가지) ──
const pay = readJson('one-shop/fake-pay.json');
const posBill = pay.bills.find((b) => !b.bill.cookies).bill;
const ORDER = (session, captured = 0) => ({ order: { id: 'o1', items: [{ title: 'Croissant', detail: { quantity: 1 } }], payment_collections: [{ captured_amount: captured, payment_sessions: [session] }] } });
const SESSION = { provider_id: 'pp_xendit_qris_default', amount: 35200, currency_code: 'idr', data: { payment_request_id: 'pr_1', expires_at: '2099-01-01T00:00:00Z' } };

function bank(orderAnswer) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'store-seed-'));
  const file = pay.values.replace('${HOME}', home).replace(/\$\{SIM_STORE_PORT:-(\d+)\}/, '$1');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify({ backend_url: 'http://127.0.0.1:1', publishable_key: 'pk_x', token: 't', webhook: { path: '/hook', header: 'x-t', token: 's' } }));
  const asked = [];
  const fetch = async (url) => {
    asked.push(url.pathname);
    // 진짜 서버처럼: POS QR 주문은 초안이라 주문 목록(/admin/orders)엔 없고 초안 목록에만 있다. 한 건 조회는 초안도 준다(M1-1219-BT · R0-1219-CS blocker).
    const body = url.pathname === '/admin/orders' ? { orders: [] } : url.pathname === '/admin/draft-orders' ? { draft_orders: [{ id: 'o1' }] } : url.pathname === '/admin/orders/o1' ? orderAnswer : null;
    return { ok: !!body, status: body ? 200 : 404, json: async () => body };
  };
  const handle = createPay(pay, { env: { HOME: home }, fetch });
  return { asked, page: async () => (await handle({ method: 'GET', path: pay.path, headers: {}, body: '' })).body, done: () => fs.rmSync(home, { recursive: true, force: true }) };
}

test('POS QR: 쿠키 없이 지금 주문 번호를 먼저 묻고(key_from), 돈 단위가 나오는 길을 읽는다', async () => {
  assert.ok(posBill.key_from?.at, 'key_from');
  assert.ok(!posBill.url.includes('qris-pending'), '돈 단위를 안 주는 길');
  assert.equal(posBill.at.currency, 'currency_code');
  const b = bank(ORDER(SESSION));
  try {
    const html = await b.page();
    assert.deepEqual(b.asked, ['/admin/draft-orders', '/admin/orders/o1']);
    assert.match(html, /Rp\s35\.200/);
    assert.match(html, /aria-label="POS · 돈 냈어요"/);
    // 진짜 서버는 수량을 items.detail.quantity 로만 준다(items.quantity 를 고르면 빠져 '× NaN').
    assert.match(html, /Croissant × 1/);
    assert.ok(!html.includes('NaN'), 'NaN');
    assert.match(posBill.url, /items\.detail\.quantity/);
  } finally { b.done(); }
});

test('POS QR: 주문 번호는 초안 목록에서 묻는다 — 초안을 빼는 주문 목록을 읽으면 은행 칸이 빈칸 (R0-1219-CS blocker)', () => {
  const u = new URL(posBill.key_from.url.replace('${backend_url}', 'http://x'));
  assert.equal(u.pathname, '/admin/draft-orders');
  assert.equal(u.searchParams.get('order'), '-created_at');
  assert.equal(posBill.key_from.at, 'draft_orders.0.id');
});

test('POS QR: 돈 단위가 없거나 틀리면 금액도 [돈 냈어요] 도 안 보인다', async () => {
  for (const currency_code of [undefined, '', 'rupiah']) {
    const b = bank(ORDER({ ...SESSION, currency_code }));
    try {
      const html = await b.page();
      assert.ok(!html.includes('aria-label="POS · 돈 냈어요"'), String(currency_code));
      assert.doesNotMatch(html, /35\.200/);
    } finally { b.done(); }
  }
});

test('POS QR: 낸 뒤에도 빈칸이 되지 않고 "주문이 만들어졌습니다" 로 남는다', async () => {
  const b = bank(ORDER({ ...SESSION, status: 'captured' }, 35200));
  try {
    const html = await b.page();
    assert.match(html, /Rp\s35\.200/);
    assert.ok(html.includes('주문이 만들어졌습니다'));
    assert.ok(!/data-testid="bank-empty\d*"[^>]*>[^<]*열린 QR/.test(html.split('POS')[1] ?? ''), 'POS 쪽이 빈칸');
  } finally { b.done(); }
});
