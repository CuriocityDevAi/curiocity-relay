/**
 * M1-1130-V · POS 처리기 단위 테스트 (node:test)
 * 기본 판매 흐름 + QRIS 흐름: 처리기 호출 → POS 코드가 읽는 필드 검증
 *
 * createServer (M2) 미완성 → 최소 ctx stub 직접 주입
 */

import { test, describe, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { routes } from '../index.js';

// ── 스냅샷 도우미 가짜 (server/cd/snapshots.js — M2 미완성) ───────────────────
let _snapStore = null;

/** @type {import('../index.js')} */
const mockSnapshots = {
  upsertActiveSnapshot(store, patch) {
    if (!store._snap) store._snap = { id: 'snap_01', register_id: 'reg_01', snapshot_state: 'active', pre_entry: false, polled_at: null, server_now: new Date().toISOString() };
    Object.assign(store._snap, patch);
    return store._snap;
  },
  getActiveSnapshot(store) { return store._snap ?? null; },
  setCustomerFlow(store, flow) { if (store._snap) store._snap.customer_flow = flow; },
  releaseCd(store, _opts) { store._snap = null; },
};

// createServer 없이 ctx 를 직접 만들어 처리기 호출
function makeCtx(store, params = {}, body = {}, query = {}) {
  const events = [];
  return {
    params,
    query,
    body,
    headers: {},
    store,
    now: () => new Date().toISOString(),
    emit: (name, data) => events.push({ name, data }),
    _events: events,
  };
}

// routes 에서 스냅샷 도우미 모킹: index.js 의 import 를 직접 치환할 수 없어
// 간이 방법 — 테스트용 store 에 _snap 세팅으로 간접 검증
function seedStore() {
  return {
    store: { id: 'store_01', name: 'Meros Demo' },
    stock_locations: [{ id: 'sloc_01' }],
    pos_settings: { pb1_pct: 0, sc_pct: 0 },
    users: [{ id: 'user_01', email: 'demo@meros.id', first_name: 'Demo', last_name: 'Cashier' }],
    products: [
      { id: 'prod_01', handle: 'croissant', variants: [{ id: 'var_01' }], inventory_quantity: 20 },
    ],
    customers: [
      { id: 'cust_01', first_name: 'Budi', phone: '08123456789', phone_e164: '+628123456789' },
    ],
    draft_orders: [],
    orders: [],
    receipts: [],
    register_sessions: [],
    qris_sessions: {},
    _snap: { id: 'snap_01', register_id: 'reg_01', snapshot_state: 'active', pre_entry: false, polled_at: null, server_now: new Date().toISOString() },
  };
}

// ── describe: 세션 ──────────────────────────────────────────────────────────

describe('register-sessions', () => {
  test('GET 조회 — 빈 store 에서 빈 배열 반환', () => {
    const store = seedStore();
    const ctx = makeCtx(store, {}, {}, { stock_location_id: 'sloc_01', status: 'open' });
    const res = routes['GET /admin/register-sessions'](ctx);
    assert.equal(res.status, 200);
    assert.ok(Array.isArray(res.body.register_sessions));
    assert.equal(res.body.register_sessions.length, 0);
  });

  test('POST 생성 — register_session 반환 · status=open · SESSION_OPENED emit', () => {
    const store = seedStore();
    const ctx = makeCtx(store, {}, { stock_location_id: 'sloc_01', opening_float: 500000 });
    const res = routes['POST /admin/register-sessions'](ctx);
    assert.equal(res.status, 201);
    const sess = res.body.register_session;
    assert.equal(sess.status, 'open');
    assert.equal(typeof sess.id, 'string');
    assert.equal(sess.opening_float, 500000);
    assert.equal(ctx._events[0]?.name, 'SESSION_OPENED');
  });

  test('GET 조회 — POST 후 목록에 포함', () => {
    const store = seedStore();
    routes['POST /admin/register-sessions'](makeCtx(store, {}, { stock_location_id: 'sloc_01' }));
    const ctx = makeCtx(store, {}, {}, { status: 'open' });
    const res = routes['GET /admin/register-sessions'](ctx);
    assert.equal(res.body.register_sessions.length, 1);
  });
});

// ── describe: 기본 판매 흐름 ────────────────────────────────────────────────

describe('기본 판매 흐름', () => {
  let store;
  const orderId = 'do_test_01';

  beforeEach(() => { store = seedStore(); });

  test('inventory-items — stocked_quantity 필드 존재', () => {
    const ctx = makeCtx(store, {}, {}, { variant_id: 'var_01' });
    const res = routes['GET /admin/inventory-items'](ctx);
    assert.equal(res.status, 200);
    const item = res.body.inventory_items[0];
    assert.ok('stocked_quantity' in item, 'stocked_quantity 필드 없음');
    assert.equal(item.stocked_quantity, 20);
  });

  test('pos/settings — pb1_pct · sc_pct 필드', () => {
    const ctx = makeCtx(store);
    const res = routes['GET /admin/pos/settings'](ctx);
    assert.equal(res.status, 200);
    assert.ok('pb1_pct' in res.body);
    assert.ok('sc_pct' in res.body);
  });

  test('users/:id — user 필드 반환', () => {
    const ctx = makeCtx(store, { id: 'user_01' });
    const res = routes['GET /admin/users/:id'](ctx);
    assert.equal(res.status, 200);
    assert.ok(res.body.user?.id);
  });

  test('draft-orders items POST — 상품 담기 · ITEM_ADDED emit', () => {
    const ctx = makeCtx(store, { id: orderId }, { variant_id: 'var_01', quantity: 2, unit_price: 32000 });
    const res = routes['POST /admin/pos/draft-orders/:id/items'](ctx);
    assert.equal(res.status, 200);
    assert.equal(res.body.draft_order.items.length, 1);
    assert.equal(res.body.draft_order.total, 64000);
    assert.equal(ctx._events[0]?.name, 'ITEM_ADDED');
  });

  test('quote — subtotal · grand_total 필드', () => {
    store.draft_orders.push({ id: orderId, items: [{ variant_id: 'var_01', quantity: 1, unit_price: 32000 }], total: 32000 });
    const ctx = makeCtx(store, { id: orderId });
    const res = routes['GET /admin/pos/orders/:id/quote'](ctx);
    assert.equal(res.status, 200);
    assert.equal(res.body.subtotal, 32000);
    assert.equal(res.body.grand_total, 32000);
    assert.ok('store' in res.body);
  });

  test('tenders(현금) — receipt_id · method 필드', () => {
    store.draft_orders.push({ id: orderId, items: [], total: 32000 });
    const ctx = makeCtx(store, { id: orderId }, {
      provider_id: 'pp_cash_default',
      input: { received_amount: 50000 },
      amount: 32000,
    });
    const res = routes['POST /admin/pos/orders/:id/tenders'](ctx);
    assert.equal(res.status, 200);
    assert.ok(res.body.ok);
    assert.ok(res.body.receipt_id, 'receipt_id 없음');
    assert.equal(res.body.method, 'cash');
    // 영수증도 저장되는지
    const rcpt = store.receipts.find((r) => r.id === res.body.receipt_id);
    assert.ok(rcpt, '영수증 store 에 없음');
  });

  test('tenders(현금) 후 snapshot_state === paid (B-cd-follows 회귀)', () => {
    store.draft_orders.push({ id: orderId, items: [], total: 32000 });
    const ctx = makeCtx(store, { id: orderId }, {
      provider_id: 'pp_cash_default',
      input: { received_amount: 50000 },
      amount: 32000,
    });
    routes['POST /admin/pos/orders/:id/tenders'](ctx);
    const snap = (store.snapshots ?? []).find((s) => s.order_id === orderId);
    assert.ok(snap, 'snapshot 없음 — CD 가 paid 를 볼 수 없음');
    assert.equal(snap.snapshot_state, 'paid', 'snapshot_state 가 paid 가 아님');
  });

  test('tenders(현금) 후 CASH_PAID emit 1회 (B-cd-follows 회귀)', () => {
    store.draft_orders.push({ id: orderId, items: [], total: 32000 });
    const ctx = makeCtx(store, { id: orderId }, {
      provider_id: 'pp_cash_default',
      input: { received_amount: 50000 },
      amount: 32000,
    });
    routes['POST /admin/pos/orders/:id/tenders'](ctx);
    const cashPaid = ctx._events.filter((e) => e.name === 'CASH_PAID');
    assert.equal(cashPaid.length, 1, 'CASH_PAID 이벤트가 1회 emit 되지 않음');
    assert.equal(cashPaid[0].data.order_id, orderId);
  });

  test('receipts/:id GET — receipt 필드', () => {
    const rcptId = 'rcpt_seed_01';
    store.receipts.push({ id: rcptId, receipt_no: 'R-001', order_id: orderId, items: [], total: 32000, tenders: [] });
    const ctx = makeCtx(store, { id: rcptId });
    const res = routes['GET /admin/pos/receipts/:id'](ctx);
    assert.equal(res.status, 200);
    assert.equal(res.body.receipt.id, rcptId);
    assert.ok('tenders' in res.body.receipt);
  });

  test('pos-complete — ok:true 반환', () => {
    store.draft_orders.push({ id: orderId, status: 'open', items: [], total: 32000 });
    const ctx = makeCtx(store, { id: 'rsess_01' }, { order_id: orderId });
    const res = routes['POST /admin/register-sessions/:id/pos-complete'](ctx);
    assert.equal(res.status, 200);
    assert.ok(res.body.ok);
  });

  test('fulfill — fulfillment_id · fulfilled_at 필드', () => {
    store.draft_orders.push({ id: orderId, items: [], total: 32000 });
    const ctx = makeCtx(store, { id: orderId });
    const res = routes['POST /admin/pos/orders/:id/fulfill'](ctx);
    assert.equal(res.status, 200);
    assert.ok(res.body.fulfillment_id);
    assert.ok(res.body.fulfilled_at);
  });
});

// ── describe: tenders QRIS 흐름 ────────────────────────────────────────────

describe('tenders QRIS (pp_xendit_qris_default)', () => {
  let store;
  const orderId = 'do_qris_tender_01';

  beforeEach(() => {
    store = seedStore();
    store.draft_orders.push({ id: orderId, items: [{ variant_id: 'var_01', quantity: 1, unit_price: 35000 }], total: 35000 });
  });

  test('POST tenders(qris) — qr_string · expires_at · payment_request_id · pending:true 반환', () => {
    const ctx = makeCtx(store, { id: orderId }, {
      provider_id: 'pp_xendit_qris_default',
      input: {},
      amount: 35000,
    });
    const res = routes['POST /admin/pos/orders/:id/tenders'](ctx);
    assert.equal(res.status, 200);
    assert.ok(res.body.ok);
    assert.ok(res.body.qr_string, 'qr_string 없음 — QR data not returned from server 오류 재현');
    assert.ok(res.body.expires_at, 'expires_at 없음');
    assert.ok(res.body.payment_request_id, 'payment_request_id 없음');
    assert.equal(res.body.pending, true, 'pending 필드 필요');
    assert.equal(res.body.method, 'qris');
    assert.equal(res.body.test_mode, true, 'test_mode 필요 (Simulate 버튼 활성화)');
    assert.equal(res.body.receipt_id, null, 'QRIS 는 pending — receipt_id 없어야 함');
    assert.equal(ctx._events[0]?.name, 'QR_GENERATED');
  });

  test('POST tenders(qris) → GET qris-status — pending → 폴링 가능', () => {
    routes['POST /admin/pos/orders/:id/tenders'](makeCtx(store, { id: orderId }, {
      provider_id: 'pp_xendit_qris_default', input: {}, amount: 35000,
    }));
    const ctx = makeCtx(store, { id: orderId });
    const res = routes['GET /admin/pos/orders/:id/qris-status'](ctx);
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'pending');
    assert.ok(res.body.qr_string);
    assert.ok(res.body.test_mode);
  });

  test('POST tenders(qris) → simulate → status:paid', () => {
    routes['POST /admin/pos/orders/:id/tenders'](makeCtx(store, { id: orderId }, {
      provider_id: 'pp_xendit_qris_default', input: {}, amount: 35000,
    }));
    const sim = routes['POST /admin/pos/orders/:id/qris-simulate'](makeCtx(store, { id: orderId }));
    assert.equal(sim.status, 200);
    assert.ok(sim.body.ok);
    assert.equal(sim.body.status, 'PENDING'); // simulate 응답 자체는 PENDING
    const stat = routes['GET /admin/pos/orders/:id/qris-status'](makeCtx(store, { id: orderId }));
    assert.equal(stat.body.status, 'paid');
    assert.ok(stat.body.receipt_id);
  });

  test('POST tenders(cash) — receipt_id 여전히 반환', () => {
    const ctx = makeCtx(store, { id: orderId }, {
      provider_id: 'pp_cash_default', input: { received_amount: 50000 }, amount: 35000,
    });
    const res = routes['POST /admin/pos/orders/:id/tenders'](ctx);
    assert.equal(res.status, 200);
    assert.ok(res.body.receipt_id, '현금 결제는 receipt_id 필수');
    assert.ok(!res.body.qr_string, '현금에는 qr_string 없어야 함');
  });
});

// ── describe: QRIS 흐름 ─────────────────────────────────────────────────────

describe('QRIS 결제 흐름', () => {
  let store;
  const orderId = 'do_qris_01';

  beforeEach(() => {
    store = seedStore();
    store.draft_orders.push({ id: orderId, items: [{ variant_id: 'var_01', quantity: 1, unit_price: 35000 }], total: 35000 });
  });

  test('POST qris-pending — qr_string · payment_request_id · amount 필드', () => {
    const ctx = makeCtx(store, { id: orderId });
    const res = routes['POST /admin/pos/orders/:id/qris-pending'](ctx);
    assert.equal(res.status, 200);
    assert.ok(res.body.qr_string, 'qr_string 없음');
    assert.ok(res.body.payment_request_id, 'payment_request_id 없음');
    assert.equal(res.body.amount, 35000);
    assert.equal(res.body.status, 'pending');
    assert.equal(ctx._events[0]?.name, 'QR_GENERATED');
  });

  test('GET qris-pending — 생성 후 status:pending 반환', () => {
    routes['POST /admin/pos/orders/:id/qris-pending'](makeCtx(store, { id: orderId }));
    const ctx = makeCtx(store, { id: orderId });
    const res = routes['GET /admin/pos/orders/:id/qris-pending'](ctx);
    assert.equal(res.body.status, 'pending');
  });

  test('GET qris-status — status · test_mode 필드', () => {
    routes['POST /admin/pos/orders/:id/qris-pending'](makeCtx(store, { id: orderId }));
    const ctx = makeCtx(store, { id: orderId }, {}, {});
    const res = routes['GET /admin/pos/orders/:id/qris-status'](ctx);
    assert.equal(res.status, 200);
    assert.ok('status' in res.body);
    assert.ok('test_mode' in res.body);
  });

  test('POST qris-simulate — QRIS_PAID emit · receipt_id 채움', () => {
    routes['POST /admin/pos/orders/:id/qris-pending'](makeCtx(store, { id: orderId }));
    const ctx = makeCtx(store, { id: orderId });
    const res = routes['POST /admin/pos/orders/:id/qris-simulate'](ctx);
    assert.equal(res.status, 200);
    assert.ok(res.body.ok);
    assert.equal(ctx._events[0]?.name, 'QRIS_PAID');
    // qris-status 가 paid 로 바뀌는지
    const statusRes = routes['GET /admin/pos/orders/:id/qris-status'](makeCtx(store, { id: orderId }));
    assert.equal(statusRes.body.status, 'paid');
    assert.ok(statusRes.body.receipt_id, 'receipt_id 없음');
  });

  test('POST qris-regenerate — 새 qr_string · payment_request_id', () => {
    routes['POST /admin/pos/orders/:id/qris-pending'](makeCtx(store, { id: orderId }));
    const ctx = makeCtx(store, { id: orderId }, { paymentCollectionId: 'pcol_01' });
    const res = routes['POST /admin/pos/orders/:id/qris-regenerate'](ctx);
    assert.equal(res.status, 200);
    assert.ok(res.body.qr_string);
    assert.ok(res.body.payment_request_id);
    assert.equal(ctx._events[0]?.name, 'QR_GENERATED');
  });

  test('POST qris-cancel — QRIS_CANCELLED emit', () => {
    routes['POST /admin/pos/orders/:id/qris-pending'](makeCtx(store, { id: orderId }));
    const ctx = makeCtx(store, { id: orderId });
    const res = routes['POST /admin/pos/orders/:id/qris-cancel'](ctx);
    assert.equal(res.status, 200);
    assert.ok(res.body.ok);
    assert.equal(ctx._events[0]?.name, 'QRIS_CANCELLED');
    // 이후 qris-pending 조회 시 status:none
    const pendingRes = routes['GET /admin/pos/orders/:id/qris-pending'](makeCtx(store, { id: orderId }));
    assert.equal(pendingRes.body.status, 'none');
  });
});

// ── describe: 501 미구현 경로 ───────────────────────────────────────────────

describe('501 미구현 경로', () => {
  const store = seedStore();

  test('x-report → 501', () => {
    const res = routes['GET /admin/register-sessions/:id/x-report'](makeCtx(store, { id: 'sess_01' }));
    assert.equal(res.status, 501);
  });

  test('close-session → 501', () => {
    const res = routes['POST /admin/register-sessions/:id/close'](makeCtx(store, { id: 'sess_01' }));
    assert.equal(res.status, 501);
  });
});
