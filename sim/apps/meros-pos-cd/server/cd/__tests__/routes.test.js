// REQ 7 ③ 스냅샷을 단계별로 바꾸며 GET /customer-display/snapshots/active 응답을
//   CD 실제 selectCdView 에 넣어 설계서 expect.cd_shows 와 대조
// 설계서와 다르면 고치지 말고 표로(칸 ID · 기대 · 실제)
//
// 대상 칸: 기본 판매·번호 입력 입력/No thanks/시간 초과
//   PAY-BUILD-01, PAY-TEND-CASH-01, PAY-PHONE-ASK-01,
//   PAY-PHONE-TYPE-01, PAY-PHONE-SKIP-01

import { describe, it, after } from 'node:test';
import assert from 'node:assert/strict';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer } from '../../../../../core/server/core.js';
import { cdRoutes } from '../routes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const VENDOR_PATH = path.resolve(__dirname, '../../../vendor/sync-logic.js');

let vendor;
try {
  vendor = await import(VENDOR_PATH);
} catch {
  vendor = null;
}

const selectCdView = vendor?.selectCdView;

// pos-cd-sync.yaml 의 expect.cd_shows (설계서) 를 selectCdView 반환 형태로 표현
const DESIGN_EXPECT = {
  'PAY-BUILD-01': { kind: 'order-list', enterPhoneEnabled: false },
  'PAY-TEND-CASH-01': { kind: 'order-list', enterPhoneEnabled: true },
  'PAY-PHONE-ASK-01': { kind: 'phone-flow', rightPanel: 'keypad', leftPanel: 'screen-name' },
  'PAY-PHONE-TYPE-01': { kind: 'phone-flow', rightPanel: 'keypad', leftPanel: 'screen-name' },
  'PAY-PHONE-SKIP-01': { kind: 'phone-flow', rightPanel: 'skipped', leftPanel: 'screen-name' },
};

function makeServer(seed = {}) {
  return createServer({
    seed: { snapshots: [], ...seed },
    routes: cdRoutes,
  });
}

function makeSnapshot(overrides = {}) {
  return {
    id: 'snap_test_001',
    register_session_id: 'sim-register-session-001',
    snapshot_state: 'active',
    status: 'checkout',
    updated_at: new Date().toISOString(),
    items: [{ id: 'item1', title: 'Product A', quantity: 1, unit_price: 50000 }],
    grand_total: 50000,
    pos_screen: 'cart_building',
    customer_flow_state: 'none',
    paid_at: null,
    link_open_until: null,
    pre_entry: false,
    customer_phone: null,
    phone_partial: null,
    phone_entry_state: null,
    skipped_at: null,
    qr_string: null,
    ...overrides,
  };
}

// helper: GET /customer-display/snapshots/active → snapshot + derived fields
async function pollActive(server) {
  const r = await server.handle('GET', '/customer-display/snapshots/active');
  assert.equal(r.status, 200, `poll failed: ${JSON.stringify(r.body)}`);
  return r.body.snapshot;
}

// helper: selectCdView 로 CD 화면 판정
function cdView(snapshot) {
  if (!selectCdView || !snapshot) return null;
  const phase = snapshot.payment_phase ?? 'building';
  const flow = snapshot.customer_flow?.state ?? 'none';
  const tender = snapshot.tender ?? undefined;
  return selectCdView(phase, flow, tender);
}

describe('CD 경로 — snapshots/active 폴링', () => {
  it('스냅샷 없을 때 null 반환', async () => {
    const server = makeServer();
    const snap = await pollActive(server);
    assert.equal(snap, null);
  });

  it('스냅샷 있을 때 올바른 모양 반환', async () => {
    const server = makeServer({ snapshots: [makeSnapshot()] });
    const snap = await pollActive(server);
    assert.ok(snap, 'snapshot should not be null');
    assert.ok('payment_phase' in snap, 'should have payment_phase');
    assert.ok('customer_flow' in snap, 'should have customer_flow');
    assert.ok('server_now' in snap, 'should have server_now');
  });
});

describe('CD 경로 — customer-flow 액션', () => {
  it('start_entry → customer_flow_state = entering', async () => {
    const server = makeServer({ snapshots: [makeSnapshot({ pos_screen: 'payment_cash' })] });
    const r = await server.handle('POST', '/customer-display/customer-flow', {
      body: { action: 'start_entry' },
    });
    assert.equal(r.status, 200);
    assert.equal(r.body.ok, true);
  });

  it('skip → 404 when no active snapshot', async () => {
    const server = makeServer();
    const r = await server.handle('POST', '/customer-display/customer-flow', {
      body: { action: 'skip' },
    });
    assert.equal(r.status, 404);
  });
});

describe('CD 경로 — skip-phone', () => {
  it('skip-phone → skipped_at 세팅', async () => {
    const server = makeServer({ snapshots: [makeSnapshot({ pos_screen: 'payment_cash', customer_flow_state: 'entering' })] });
    const snap0 = await pollActive(server);
    const r = await server.handle('POST', `/customer-display/snapshots/${snap0.id}/skip-phone`, {});
    assert.equal(r.status, 200);
    assert.equal(r.body.ok, true);
    // 이후 폴링에서 skipped_at 세팅 확인
    const state = server.getState();
    const updated = state.snapshots.find(s => s.id === snap0.id);
    assert.ok(updated.skipped_at, 'skipped_at should be set');
  });
});

// ─── 설계서(pos-cd-sync.yaml) 칸 대조 ───────────────────────────────────────
describe('설계서 칸 대조 — selectCdView', () => {
  const results = [];

  it('PAY-BUILD-01: building + none → order-list 비활성', async () => {
    const server = makeServer({ snapshots: [makeSnapshot({ pos_screen: 'cart_building' })] });
    const snap = await pollActive(server);
    const actual = cdView(snap);
    const expected = DESIGN_EXPECT['PAY-BUILD-01'];
    if (!selectCdView) {
      results.push({ id: 'PAY-BUILD-01', note: 'vendor 없음 — skip' });
      return;
    }
    const match = actual?.kind === expected.kind && actual?.enterPhoneEnabled === expected.enterPhoneEnabled;
    results.push({
      id: 'PAY-BUILD-01',
      expected: JSON.stringify(expected),
      actual: JSON.stringify(actual),
      match,
    });
    assert.deepEqual(actual, expected, `PAY-BUILD-01 불일치`);
  });

  it('PAY-TEND-CASH-01: tendering + none + cash → order-list 활성', async () => {
    const server = makeServer({ snapshots: [makeSnapshot({ pos_screen: 'payment_cash' })] });
    const snap = await pollActive(server);
    const actual = cdView(snap);
    const expected = DESIGN_EXPECT['PAY-TEND-CASH-01'];
    if (!selectCdView) {
      results.push({ id: 'PAY-TEND-CASH-01', note: 'vendor 없음 — skip' });
      return;
    }
    const match = actual?.kind === expected.kind && actual?.enterPhoneEnabled === expected.enterPhoneEnabled;
    results.push({
      id: 'PAY-TEND-CASH-01',
      expected: JSON.stringify(expected),
      actual: JSON.stringify(actual),
      match,
    });
    assert.deepEqual(actual, expected, `PAY-TEND-CASH-01 불일치`);
  });

  it('PAY-PHONE-ASK-01: tendering + entering + cash → phone-flow keypad screen-name', async () => {
    const server = makeServer({ snapshots: [makeSnapshot({
      pos_screen: 'payment_cash',
      customer_flow_state: 'entering',
      phone_partial: '',
      phone_entry_state: 'waiting',
    })] });
    const snap = await pollActive(server);
    const actual = cdView(snap);
    const expected = DESIGN_EXPECT['PAY-PHONE-ASK-01'];
    if (!selectCdView) {
      results.push({ id: 'PAY-PHONE-ASK-01', note: 'vendor 없음 — skip' });
      return;
    }
    const match = actual?.kind === expected.kind &&
      actual?.rightPanel === expected.rightPanel &&
      actual?.leftPanel === expected.leftPanel;
    results.push({
      id: 'PAY-PHONE-ASK-01',
      expected: JSON.stringify(expected),
      actual: JSON.stringify(actual),
      match,
    });
    assert.deepEqual(actual, expected, `PAY-PHONE-ASK-01 불일치`);
  });

  it('PAY-PHONE-TYPE-01: tendering + entering + partial → phone-flow keypad screen-name', async () => {
    const server = makeServer({ snapshots: [makeSnapshot({
      pos_screen: 'payment_cash',
      customer_flow_state: 'entering',
      phone_partial: '0812',
      phone_entry_state: 'typing',
    })] });
    const snap = await pollActive(server);
    const actual = cdView(snap);
    const expected = DESIGN_EXPECT['PAY-PHONE-TYPE-01'];
    if (!selectCdView) {
      results.push({ id: 'PAY-PHONE-TYPE-01', note: 'vendor 없음 — skip' });
      return;
    }
    const match = actual?.kind === expected.kind &&
      actual?.rightPanel === expected.rightPanel &&
      actual?.leftPanel === expected.leftPanel;
    results.push({
      id: 'PAY-PHONE-TYPE-01',
      expected: JSON.stringify(expected),
      actual: JSON.stringify(actual),
      match,
    });
    assert.deepEqual(actual, expected, `PAY-PHONE-TYPE-01 불일치`);
  });

  it('PAY-PHONE-SKIP-01: tendering + skipped → phone-flow skipped screen-name', async () => {
    const skippedAt = new Date().toISOString();
    const server = makeServer({ snapshots: [makeSnapshot({
      pos_screen: 'payment_cash',
      customer_flow_state: 'skipped',
      skipped_at: skippedAt,
      phone_entry_state: 'skipped',
    })] });
    const snap = await pollActive(server);
    const actual = cdView(snap);
    const expected = DESIGN_EXPECT['PAY-PHONE-SKIP-01'];
    if (!selectCdView) {
      results.push({ id: 'PAY-PHONE-SKIP-01', note: 'vendor 없음 — skip' });
      return;
    }
    const match = actual?.kind === expected.kind &&
      actual?.rightPanel === expected.rightPanel;
    results.push({
      id: 'PAY-PHONE-SKIP-01',
      expected: JSON.stringify(expected),
      actual: JSON.stringify(actual),
      match,
    });
    assert.deepEqual(actual, expected, `PAY-PHONE-SKIP-01 불일치`);
  });

  // 결과 요약 출력 (불일치 있으면 표 출력)
  after(() => {
    const mismatches = results.filter(r => r.match === false);
    if (mismatches.length) {
      console.error('\n[설계서 칸 불일치 표]');
      console.error('칸 ID | 기대 | 실제');
      for (const r of mismatches) {
        console.error(`${r.id} | ${r.expected} | ${r.actual}`);
      }
    }
    const matched = results.filter(r => r.match === true).length;
    console.log(`\n설계서 칸 대조: ${matched}/${results.length} 일치`);
  });
});
