// scripts/test/ci-watch-w121.test.mjs  M2-1127-F — iMac heartbeat 거짓 경보 · 문턱 보정
//
// 커버:
//   F121-no-alert-4min:  4분 전 ts → 12분 threshold → 경보 없음
//   F121-alert-13min:    13분 전 ts → 12분 threshold → imac_heartbeat_stale 경보
//   F121-alert-wib:      경보 msg 에 WIB 시각(HH:MM) 포함
//   F121-missing:        파일 없음(null) → imac_heartbeat_missing 경보 유지
//   F121-verify-3min:    threshold=3분으로 낮추면 4분 케이스 경보 발생 (검증의 검증)
//   D1219-*:             M1-1219-D — imac.json health 가 ok 가 아니면 까닭을 쉬운 말로 한 줄

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { computeImacHbAlerts, imacReasonText, HB_STALE_MIN } from '../tower.mjs';
import { judgeImacCi } from '../watch/gh-truth.mjs';

const nowMs = Date.now();
const ts4min  = new Date(nowMs -  4 * 60_000).toISOString();
const ts13min = new Date(nowMs - 13 * 60_000).toISOString();

// ─── F121-no-alert-4min ──────────────────────────────────────────────────────

test('F121-no-alert-4min: 4분 전 ts → HB_STALE_MIN(12분) threshold → 경보 없음', () => {
  const alerts = computeImacHbAlerts({ ts: ts4min }, nowMs);
  assert.equal(alerts.length, 0,
    `4분 전은 경보 없어야 함 · threshold=${HB_STALE_MIN}분 · got: ${JSON.stringify(alerts)}`);
});

// ─── F121-alert-13min ────────────────────────────────────────────────────────

test('F121-alert-13min: 13분 전 ts → imac_heartbeat_stale 경보 1개', () => {
  const alerts = computeImacHbAlerts({ ts: ts13min }, nowMs);
  assert.equal(alerts.length, 1,
    `13분 전은 경보 1개여야 함 · got: ${JSON.stringify(alerts)}`);
  assert.equal(alerts[0].type, 'imac_heartbeat_stale',
    `type=imac_heartbeat_stale 기대 · got: ${alerts[0]?.type}`);
});

// ─── F121-alert-wib ──────────────────────────────────────────────────────────

test('F121-alert-wib: 경보 msg 에 WIB 시각(HH:MM) 포함', () => {
  const alerts = computeImacHbAlerts({ ts: ts13min }, nowMs);
  assert.ok(alerts.length > 0, '경보 1개 이상 필요');
  assert.ok(/\d{2}:\d{2} WIB/.test(alerts[0].msg),
    `msg 에 "HH:MM WIB" 포함 기대 · got: "${alerts[0]?.msg}"`);
});

// ─── F121-missing ────────────────────────────────────────────────────────────

test('F121-missing: imacJson=null → imac_heartbeat_missing 경보 유지', () => {
  const alerts = computeImacHbAlerts(null, nowMs);
  assert.equal(alerts.length, 1,
    `파일 없음 → 경보 1개 기대 · got: ${JSON.stringify(alerts)}`);
  assert.equal(alerts[0].type, 'imac_heartbeat_missing',
    `type=imac_heartbeat_missing 기대 · got: ${alerts[0]?.type}`);
});

// ─── F121-verify-3min ────────────────────────────────────────────────────────

test('F121-verify-3min: threshold=3분으로 낮추면 4분 케이스 경보 발생 (검증의 검증)', () => {
  const alerts = computeImacHbAlerts({ ts: ts4min }, nowMs, { thresholdMin: 3 });
  process.stderr.write(
    `[F121 검증] threshold=3분 · 4분 케이스 경보 수: ${alerts.length} (1 이어야 함)\n`,
  );
  assert.equal(alerts.length, 1,
    `threshold=3분으로 낮추면 4분 케이스는 경보 발생해야 함 · got: ${JSON.stringify(alerts)}`);
});

// ─── M1-1219-D: iMac 이 스스로 적은 health ───────────────────────────────────

const withHealth = (health, reasons, ts = ts4min) => ({ ts, health, reasons, runners: { listener_count: 4, current: [] } });

test('D1219-ok: health=ok → 경보 없음 (못 잰 것만 적혀 있어도)', () => {
  assert.deepEqual(computeImacHbAlerts(withHealth('ok', []), nowMs), []);
  assert.deepEqual(computeImacHbAlerts(withHealth('ok', ['unknown_tailscale']), nowMs), []);
});

test('D1219-one: 까닭 1개 → 쉬운 말 한 줄 · warn 노랑 · bad 빨강', () => {
  assert.deepEqual(computeImacHbAlerts(withHealth('warn', ['tmp_cleanup_overdue_75h_gt_72']), nowMs),
    [{ type: 'imac_health', severity: 'yellow', msg: 'iMac 청소가 75시간 밀림' }]);
  assert.deepEqual(computeImacHbAlerts(withHealth('bad', ['root_disk_12gb_lt_15']), nowMs),
    [{ type: 'imac_health', severity: 'red', msg: 'iMac 남은 자리 12GB' }]);
});

test('D1219-two: 까닭 2개 → 한 줄에 같이 · 못 잰 것은 뒤로', () => {
  const two = computeImacHbAlerts(withHealth('bad', ['root_disk_12gb_lt_15', 'tmp_cleanup_overdue_75h_gt_72']), nowMs);
  assert.deepEqual(two.map(a => a.msg), ['iMac 남은 자리 12GB · 청소가 75시간 밀림']);
  const unk = computeImacHbAlerts(withHealth('warn', ['unknown_netspeed', 'github_latency_2300ms_gt_1500']), nowMs);
  assert.deepEqual(unk.map(a => a.msg), ['iMac GitHub 응답이 느림(2.3초) · 인터넷 속도를 못 잼']);
});

test('D1219-unknown: 모르는 까닭은 원문 그대로 · 까닭이 비어도 경보는 뜬다', () => {
  assert.deepEqual(computeImacHbAlerts(withHealth('warn', ['fan_broken_x9']), nowMs).map(a => a.msg), ['iMac fan_broken_x9']);
  for (const reasons of [[], undefined]) {
    assert.deepEqual(computeImacHbAlerts(withHealth('bad', reasons), nowMs).map(a => a.msg),
      ['iMac 이상 있음 · 까닭은 안 적힘(health=bad)']);
  }
});

test('D1219-old-format: health 칸 없음 → 경보 없음', () => {
  assert.deepEqual(computeImacHbAlerts({ ts: ts4min }, nowMs), []);
  assert.deepEqual(computeImacHbAlerts({ ts: ts4min, health: null }, nowMs), []);
});

test('D1219-stale: 낡은 heartbeat 와 겹침 → 끊김이 먼저 · 까닭은 마지막 보고라고 밝힘', () => {
  const alerts = computeImacHbAlerts(withHealth('bad', ['root_disk_3gb_lt_15'], ts13min), nowMs);
  assert.deepEqual(alerts.map(a => a.type), ['imac_heartbeat_stale', 'imac_health']);
  assert.equal(alerts[1].msg, 'iMac 남은 자리 3GB (끊기기 전 마지막 보고)');
  assert.equal(computeImacHbAlerts(withHealth('ok', [], ts13min), nowMs).length, 1);
});

test('D1219-not-dead: health=bad 여도 iMac 은 살아 있음(online)으로 센다', () => {
  const judge = judgeImacCi({ imacJson: withHealth('bad', ['root_disk_12gb_lt_15']), fetch: { ok: true, okAt: nowMs }, nowMs });
  assert.equal(judge.state, 'online');
});

test('D1219-health-sh: health.sh 가 적는 까닭은 모두 쉬운 말이 있다', () => {
  const sh = readFileSync(new URL('../ci-box/health.sh', import.meta.url), 'utf8');
  const codes = [
    ...[...sh.matchAll(/reasons\.append\(f"([^"]+)"\)/g)].map(m => m[1].replace(/\{[^}]+\}/g, '12')),
    ...[...sh.matchAll(/"_unknown":"(unknown_\w+)"/g)].map(m => m[1]),
  ];
  assert.ok(codes.length >= 8, `health.sh 에서 까닭을 못 찾음: ${codes}`);
  assert.deepEqual(codes.filter(c => imacReasonText(c) === c), []);
});
