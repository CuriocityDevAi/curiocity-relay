/**
 * scripts/test/ci-watch-w158.test.mjs · M1-1218-D
 * CI 기록 빠짐 · 멈춤 의심 판정은 기록 파일이 적는 저장소(ci.data.repos_scanned)만 센다.
 * relay 는 heartbeat 커밋마다 CI 가 돌아 "방금 끝남" 이 늘 있다 — 판정에서 뺀다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ciLogLeaking, computeCiSummaryAlerts, ciRecordedOnly } from '../tower.mjs';

const SP = 'CuriocityDevAi/storeport';
const FORK = 'CuriocityDevAi/agilo-medusa-pos-fork';
const RELAY = 'CuriocityDevAi/curiocity-relay';
const DATE = '2026-12-18';

const scanned = { ci: { data: { repos_scanned: [SP, FORK] } } };
const rows = (sp, fork, relay) => [
  { repo: SP, completed_at: sp },
  { repo: FORK, completed_at: fork },
  { repo: RELAY, completed_at: relay },
];
// collectData 와 같은 조합
const leak = (allJson, lastCi, logged) =>
  ciLogLeaking(logged, ciRecordedOnly(allJson, lastCi).map((r) => r.completed_at), DATE);

// 2026-12-18 04:41Z 실측
const REAL = rows('2026-12-18T02:05:16Z', '2026-12-17T12:12:18Z', '2026-12-18T04:35:09Z');
const LOGGED = ['2026-12-18T02:05:15Z'];

test('실측 04:41Z: relay 까지 비교하면 true, 기록 저장소만 비교하면 false', () => {
  assert.equal(ciLogLeaking(LOGGED, REAL.map((r) => r.completed_at), DATE), true);
  assert.equal(leak(scanned, REAL, LOGGED), false);
});

test('storeport 가 31분 넘게 새것 → 경고', () => {
  const l = rows('2026-12-18T02:36:16Z', '2026-12-17T12:12:18Z', '2026-12-18T04:35:09Z');
  assert.equal(leak(scanned, l, LOGGED), true);
});

test('fork 가 새것 → 경고', () => {
  const l = rows('2026-12-18T02:05:16Z', '2026-12-18T03:00:00Z', '2026-12-18T04:35:09Z');
  assert.equal(leak(scanned, l, LOGGED), true);
});

test('repos_scanned 가 없거나 비면 기본 두 저장소', () => {
  for (const allJson of [null, {}, { ci: { data: {} } }, { ci: { data: { repos_scanned: [] } } }]) {
    assert.deepEqual(ciRecordedOnly(allJson, REAL).map((r) => r.repo), [SP, FORK]);
    assert.equal(leak(allJson, REAL, LOGGED), false);
  }
});

test('잡이 줄 서 있고 relay 만 방금 끝남 · storeport 45분 전 → CI 멈춤 의심', () => {
  const ago = (min) => new Date(Date.now() - min * 60_000).toISOString();
  const allJson = { ci: { data: { ...scanned.ci.data, heavy: { queued: 1, oldest_queued_min: 5 } } } };
  const alerts = computeCiSummaryAlerts(allJson, rows(ago(45), ago(600), ago(1)), DATE);
  assert.deepEqual(alerts.filter((a) => a.type === 'ci_stall').map((a) => a.msg), ['CI 멈춤 의심 (마지막 완료 45분 전)']);
});
