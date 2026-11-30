// sim/apps/meros-pos-cd/proposals/P-1130-1718/server/__tests__/phone-timeouts.test.js
//
// M1-1130-AI · 제안 P-1130-1718 가짜 서버 제안판 R-A·R-B 전이.
//   가짜 서버 시계(createClock) 를 빨리 감기(advance) 해 30초 경과를 재현.
//   routes-overlay 의 GET /customer-display/snapshots/active 가 applyPhoneTimeouts 를
//   호출해 cd_released_at (R-A) 또는 skipped_at + customer_flow_state='skipped' (R-B) 를
//   세팅하는지 확인.

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from '../../../../../../core/server/core.js';
import { createClock } from '../../../../../../core/server/clock.js';
import { cdRoutesProposal } from '../routes-overlay.js';
import { applyPhoneTimeouts, isHandoverResetDue, isKeypadIdleSkipDue } from '../phone-timeouts.js';

const SIM_REGISTER_ID = 'sim-register-session-001';

function makePaidSnapshot(overrides = {}) {
  return {
    id: 'snap_test_ai',
    register_session_id: SIM_REGISTER_ID,
    snapshot_state: 'paid',
    status: 'completed',
    paid_at: '2026-11-30T17:18:00.000Z',
    link_open_until: '2026-11-30T22:00:00.000Z',
    items: [{ id: 'i1', title: 'A', quantity: 1, unit_price: 50000 }],
    grand_total: 50000,
    pos_screen: 'paid',
    customer_phone: null,
    customer_flow_state: 'entering',
    phone_entry_state: 'waiting',
    phone_partial: null,
    skipped_at: null,
    cd_release_requested_at: null,
    cd_released_at: null,
    last_digit_at: null,
    updated_at: '2026-11-30T17:18:00.000Z',
    ...overrides,
  };
}

function makeServer(startIso, snapshot, displayConfig) {
  const clock = createClock({ start: new Date(startIso) });
  const server = createServer({
    seed: {
      snapshots: [snapshot],
      display_config: displayConfig,
    },
    clock,
    routes: cdRoutesProposal,
  });
  return { server, clock };
}

describe('M1-1130-AI · pure 판정자 (phone-timeouts)', () => {
  it('R-A — cd_release_requested_at + 무입력 + handover_wait_sec 경과 → true', () => {
    const snap = makePaidSnapshot({
      cd_release_requested_at: '2026-11-30T17:18:00.000Z',
    });
    const now = new Date('2026-11-30T17:18:30.000Z');
    assert.equal(isHandoverResetDue(snap, now, 30), true);
  });

  it('R-A — 29s 는 미만 → false', () => {
    const snap = makePaidSnapshot({
      cd_release_requested_at: '2026-11-30T17:18:00.000Z',
    });
    const now = new Date('2026-11-30T17:18:29.000Z');
    assert.equal(isHandoverResetDue(snap, now, 30), false);
  });

  it('R-A — last_digit_at 세팅되면 R-B 영역이라 false', () => {
    const snap = makePaidSnapshot({
      cd_release_requested_at: '2026-11-30T17:18:00.000Z',
      last_digit_at: '2026-11-30T17:18:20.000Z',
    });
    const now = new Date('2026-11-30T17:18:35.000Z');
    assert.equal(isHandoverResetDue(snap, now, 30), false);
  });

  it('R-B — last_digit_at + entering + keypad_timeout_sec 경과 → true', () => {
    const snap = makePaidSnapshot({
      last_digit_at: '2026-11-30T17:20:00.000Z',
      phone_partial: '0813',
      phone_entry_state: 'typing',
    });
    const now = new Date('2026-11-30T17:20:30.000Z');
    assert.equal(isKeypadIdleSkipDue(snap, now, 30), true);
  });

  it('R-B — last_digit_at 없으면 false (R-A 영역)', () => {
    const snap = makePaidSnapshot({ last_digit_at: null });
    const now = new Date('2026-11-30T17:20:30.000Z');
    assert.equal(isKeypadIdleSkipDue(snap, now, 30), false);
  });

  it('R-B — confirmed 상태는 거절 (이미 번호 OK)', () => {
    const snap = makePaidSnapshot({
      last_digit_at: '2026-11-30T17:20:00.000Z',
      customer_flow_state: 'confirmed',
      customer_phone: '+628130000',
    });
    const now = new Date('2026-11-30T17:21:00.000Z');
    assert.equal(isKeypadIdleSkipDue(snap, now, 30), false);
  });
});

describe('M1-1130-AI · applyPhoneTimeouts (시계 빨리 감기 · 세션 스캔)', () => {
  it('R-A — Hand over 뒤 30s 빨리 감기 → cd_released_at 세팅', () => {
    const START = '2026-11-30T17:18:00.000Z';
    const snap = makePaidSnapshot({ cd_release_requested_at: START });
    const store = { snapshots: [snap], patch(p) { Object.assign(this, p); } };
    const clock = createClock({ start: new Date(START) });
    // 29s — 아직 안 넘김
    clock.advance(29_000);
    let r = applyPhoneTimeouts(store, clock.now(), { handover_wait_sec: 30, keypad_timeout_sec: 30 });
    assert.deepEqual(r, { released: [], skipped: [] });
    assert.equal(store.snapshots[0].cd_released_at, null);
    // +1s = 30s 정확 → 적용
    clock.advance(1_000);
    r = applyPhoneTimeouts(store, clock.now(), { handover_wait_sec: 30, keypad_timeout_sec: 30 });
    assert.deepEqual(r, { released: ['snap_test_ai'], skipped: [] });
    assert.equal(store.snapshots[0].cd_released_at, '2026-11-30T17:18:30.000Z');
  });

  it('R-B — 입력 뒤 30s 빨리 감기 → skipped_at + customer_flow_state=skipped', () => {
    const START = '2026-11-30T17:20:00.000Z';
    const snap = makePaidSnapshot({
      last_digit_at: START,
      phone_partial: '0813',
      phone_entry_state: 'typing',
      customer_flow_state: 'entering',
    });
    const store = { snapshots: [snap], patch(p) { Object.assign(this, p); } };
    const clock = createClock({ start: new Date(START) });
    clock.advance(29_000);
    let r = applyPhoneTimeouts(store, clock.now(), { handover_wait_sec: 30, keypad_timeout_sec: 30 });
    assert.deepEqual(r, { released: [], skipped: [] });
    clock.advance(1_000);
    r = applyPhoneTimeouts(store, clock.now(), { handover_wait_sec: 30, keypad_timeout_sec: 30 });
    assert.deepEqual(r, { released: [], skipped: ['snap_test_ai'] });
    assert.equal(store.snapshots[0].skipped_at, '2026-11-30T17:20:30.000Z');
    assert.equal(store.snapshots[0].customer_flow_state, 'skipped');
    assert.equal(store.snapshots[0].phone_entry_state, 'skipped');
  });
});

describe('M1-1130-AI · routes-overlay (GET snapshots/active 가 finalizer 를 호출)', () => {
  it('R-A — Hand over 뒤 GET active 폴링을 30s 뒤에 치면 cd_released_at 승격', async () => {
    const START = '2026-11-30T17:18:00.000Z';
    const snap = makePaidSnapshot({ cd_release_requested_at: START });
    const { server, clock } = makeServer(START, snap, {
      handover_wait_sec: 30,
      keypad_timeout_sec: 30,
    });
    // 29s 뒤 — 아직 유지 (R-A 조건 미충족 · released 아님)
    clock.advance(29_000);
    let r = await server.handle('GET', '/customer-display/snapshots/active');
    assert.equal(r.status, 200);
    // 인증·deriveCdOccupancyState 등 vendor 미탑재여도 폴링 자체는 200
    //   cd_released_at 이 아직 null 이어야 함
    const state1 = server.getState();
    assert.equal(state1.snapshots[0].cd_released_at, null);
    // +1s → 정확히 30s → applyPhoneTimeouts 가 cd_released_at 세팅
    clock.advance(1_000);
    r = await server.handle('GET', '/customer-display/snapshots/active');
    assert.equal(r.status, 200);
    const state2 = server.getState();
    assert.equal(state2.snapshots[0].cd_released_at, '2026-11-30T17:18:30.000Z');
  });

  it('R-B — PATCH 로 phone_partial 세팅 → last_digit_at 세팅 → 30s 뒤 폴링 → SKIP 승격', async () => {
    const START = '2026-11-30T17:20:00.000Z';
    const snap = makePaidSnapshot({
      customer_flow_state: 'entering',
      phone_entry_state: 'waiting',
    });
    const { server, clock } = makeServer(START, snap, {
      handover_wait_sec: 30,
      keypad_timeout_sec: 30,
    });
    // PATCH /customer-display/snapshots/:id — phone_partial='0813' → last_digit_at 세팅
    let r = await server.handle('PATCH', `/customer-display/snapshots/${snap.id}`, {
      body: { phone_partial: '0813' },
    });
    assert.equal(r.status, 200);
    const stateAfterPatch = server.getState();
    assert.equal(stateAfterPatch.snapshots[0].last_digit_at, '2026-11-30T17:20:00.000Z');
    // 30s 뒤 폴링 → R-B 적용
    clock.advance(30_000);
    r = await server.handle('GET', '/customer-display/snapshots/active');
    assert.equal(r.status, 200);
    const stateAfterPoll = server.getState();
    assert.equal(stateAfterPoll.snapshots[0].skipped_at, '2026-11-30T17:20:30.000Z');
    assert.equal(stateAfterPoll.snapshots[0].customer_flow_state, 'skipped');
  });
});
