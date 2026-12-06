// scripts/test/gh-rate-guard.test.mjs · M1-1207-E — gh-rate-guard 단위 테스트.
//
// 커버리지:
//   T1  isThrottled — 초기 상태: false.
//   T2  noteRateLimitHit(resetEpochSec) — reset 시각까지 isThrottled=true.
//   T3  noteRateLimitHit 이후 reset 시각 지나면 isThrottled=false.
//   T4  noteRateLimitHit(undefined) — 기본 1시간 차단.
//   T5  refreshRateLimit — execFn 주입 · remaining/limit 갱신.
//   T6  refreshRateLimit — remaining=0 → noteRateLimitHit 호출 → isThrottled=true.
//   T7  refreshRateLimit — 10분 이내 재호출 skip (execFn 호출 0).
//   T8  isThrottled — remaining/limit < 20% → true (pause window 없어도).
//   T9  isThrottled — remaining/limit >= 20% + pause 없음 → false.
//   T10 getThrottleState — 필드 검증.
//   T11 noteRateLimitHit 중복 호출 — 더 긴 쪽으로 pause_until 갱신.

import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  isThrottled,
  noteRateLimitHit,
  refreshRateLimit,
  getThrottleState,
  _resetRateGuard,
} from '../lib/gh-rate-guard.mjs';

function setup() { _resetRateGuard(); }

// T1
test('T1: 초기 상태 isThrottled=false', () => {
  setup();
  assert.equal(isThrottled(), false);
});

// T2
test('T2: noteRateLimitHit(resetEpochSec) → reset 시각까지 isThrottled=true', () => {
  setup();
  const resetMs = Date.now() + 60_000;
  const resetEpochSec = Math.floor(resetMs / 1000);
  noteRateLimitHit(resetEpochSec);
  // just before reset+buffer → still throttled
  assert.equal(isThrottled(resetMs + 30_000), true);
});

// T3
test('T3: reset 시각 충분히 지나면 isThrottled=false', () => {
  setup();
  const resetEpochSec = Math.floor((Date.now() - 120_000) / 1000); // 2분 전
  noteRateLimitHit(resetEpochSec);
  // resetMs = resetEpochSec*1000 + 60_000 = now-120000+60000 = now-60000 (1분 전)
  // at current time it's already past
  assert.equal(isThrottled(), false);
});

// T4
test('T4: noteRateLimitHit(undefined) → 기본 1시간 차단', () => {
  setup();
  noteRateLimitHit(undefined);
  const st = getThrottleState();
  assert.equal(st.throttled, true);
  assert.ok(st.pause_until != null, 'pause_until should be set');
  // pause_until should be ~1 hour from now
  const pauseMs = new Date(st.pause_until).getTime();
  const diff = pauseMs - Date.now();
  assert.ok(diff > 55 * 60_000 && diff <= 61 * 60_000, `pause should be ~1hr, got ${diff}ms`);
});

// T5
test('T5: refreshRateLimit — execFn 주입 · remaining/limit 갱신', async () => {
  setup();
  let called = false;
  const fakeExec = async () => {
    called = true;
    return JSON.stringify({ resources: { core: { remaining: 3000, limit: 5000, reset: Math.floor((Date.now() + 3600_000) / 1000) } } });
  };
  const result = await refreshRateLimit(Date.now(), { execFn: fakeExec });
  assert.equal(called, true);
  assert.deepEqual(result, { remaining: 3000, limit: 5000 });
  assert.equal(isThrottled(), false); // 3000/5000 = 60% > 20%
});

// T6
test('T6: refreshRateLimit — remaining=0 → isThrottled=true', async () => {
  setup();
  const resetEpoch = Math.floor((Date.now() + 3600_000) / 1000);
  const fakeExec = async () =>
    JSON.stringify({ resources: { core: { remaining: 0, limit: 5000, reset: resetEpoch } } });
  await refreshRateLimit(Date.now(), { execFn: fakeExec });
  assert.equal(isThrottled(), true);
});

// T7
test('T7: refreshRateLimit 연속 호출 — 두 번째는 execFn 호출 0(간격 미달)', async () => {
  setup();
  let callCount = 0;
  const fakeExec = async () => {
    callCount++;
    return JSON.stringify({ resources: { core: { remaining: 4000, limit: 5000, reset: Math.floor((Date.now() + 3600_000) / 1000) } } });
  };
  const now = Date.now();
  await refreshRateLimit(now, { execFn: fakeExec });
  assert.equal(callCount, 1);
  // immediate second call with same now → interval not elapsed
  await refreshRateLimit(now + 1, { execFn: fakeExec });
  assert.equal(callCount, 1, 'second call within interval should not invoke execFn');
});

// T8
test('T8: remaining/limit < 20% → isThrottled=true', async () => {
  setup();
  const fakeExec = async () =>
    JSON.stringify({ resources: { core: { remaining: 999, limit: 5000, reset: Math.floor((Date.now() + 3600_000) / 1000) } } });
  await refreshRateLimit(Date.now(), { execFn: fakeExec });
  // 999/5000 = ~20% — boundary: < 0.20 means 999/5000=0.1998 < 0.20 → throttled
  assert.equal(isThrottled(), true);
});

// T9
test('T9: pause 없음 + null limit → isThrottled=false', () => {
  setup();
  assert.equal(isThrottled(), false);
  const st = getThrottleState();
  assert.equal(st.throttled, false);
  assert.equal(st.pause_until, null);
  assert.equal(st.remaining, null);
  assert.equal(st.limit, null);
});

// T10
test('T10: getThrottleState 필드 검증', () => {
  setup();
  noteRateLimitHit(Math.floor((Date.now() + 60_000) / 1000));
  const st = getThrottleState();
  assert.ok('throttled' in st);
  assert.ok('pause_until' in st);
  assert.ok('remaining' in st);
  assert.ok('limit' in st);
  assert.equal(st.throttled, true);
  assert.ok(typeof st.pause_until === 'string');
});

// T11
test('T11: noteRateLimitHit 중복 — 더 긴 쪽으로 갱신', () => {
  setup();
  const short = Math.floor((Date.now() + 30 * 60_000) / 1000); // 30분 후
  const long  = Math.floor((Date.now() + 90 * 60_000) / 1000); // 90분 후
  noteRateLimitHit(short);
  const st1 = getThrottleState();
  noteRateLimitHit(long);
  const st2 = getThrottleState();
  assert.ok(new Date(st2.pause_until) > new Date(st1.pause_until), 'longer reset should win');
  // second call with shorter reset should not shorten
  noteRateLimitHit(short);
  const st3 = getThrottleState();
  assert.deepEqual(st3.pause_until, st2.pause_until, 'shorter reset should not overwrite longer');
});
