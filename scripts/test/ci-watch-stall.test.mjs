// scripts/test/ci-watch-stall.test.mjs  M2-1129-N — ci_stall 오경보 수정 검증
//
// 커버:
//   STALL-recent:   최근(10분 전) 완료 run 이 있으면 ci_stall 미발생
//   STALL-stale:    60분 전 완료만 있으면 ci_stall 발생
//   STALL-no-active: 활성 잡 없으면 ci_stall 미발생 (완료가 아무리 오래됐어도)
//   STALL-no-completed: 완료 타임스탬프 없는 항목만 있으면 ci_stall 미발생
//   HEAVY-MAC-label: heavy-mac-pos · heavy-mac-cd 도 humanJobLabel 에서 인식

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { computeCiSummaryAlerts } from '../ci-watch.mjs';
import { humanJobLabel } from '../watch/collect-view.mjs';

// anyActive = true 인 allJson (heavy.queued > 0)
function makeActiveAllJson() {
  return {
    ci: {
      data: {
        heavy: { queued: 2, oldest_queued_min: 5, in_progress: [] },
        light: { queued: 0, oldest_queued_min: 0, in_progress: [] },
        cloud_in_progress: [],
      },
    },
  };
}

// anyActive = false 인 allJson
function makeIdleAllJson() {
  return {
    ci: {
      data: {
        heavy: { queued: 0, oldest_queued_min: 0, in_progress: [] },
        light: { queued: 0, oldest_queued_min: 0, in_progress: [] },
        cloud_in_progress: [],
      },
    },
  };
}

function isoMinutesAgo(min) {
  return new Date(Date.now() - min * 60_000).toISOString();
}

// ── STALL-recent: 최근 완료 → ci_stall 없음 ─────────────────────────────────

test('STALL-recent: 10분 전 완료 run 있으면 ci_stall 미발생', () => {
  const lastCiByRepo = [
    { repo: 'CuriocityDevAi/storeport',              completed_at: isoMinutesAgo(10) },
    { repo: 'CuriocityDevAi/agilo-medusa-pos-fork',  completed_at: isoMinutesAgo(8) },
  ];
  const alerts = computeCiSummaryAlerts(makeActiveAllJson(), lastCiByRepo, '2026-11-29');
  const stallAlerts = alerts.filter(a => a.type === 'ci_stall');
  assert.equal(stallAlerts.length, 0,
    `최근 완료 있는데 ci_stall 발생: ${JSON.stringify(stallAlerts)}`);
});

// ── STALL-stale: 60분 전 완료 → ci_stall 발생 ───────────────────────────────

test('STALL-stale: 60분 전 완료만 있으면 ci_stall 발생', () => {
  const lastCiByRepo = [
    { repo: 'CuriocityDevAi/storeport',              completed_at: isoMinutesAgo(60) },
    { repo: 'CuriocityDevAi/agilo-medusa-pos-fork',  completed_at: isoMinutesAgo(90) },
  ];
  const alerts = computeCiSummaryAlerts(makeActiveAllJson(), lastCiByRepo, '2026-11-29');
  const stallAlerts = alerts.filter(a => a.type === 'ci_stall');
  assert.ok(stallAlerts.length > 0,
    `60분 전 완료인데 ci_stall 미발생: ${JSON.stringify(alerts)}`);
  assert.ok(stallAlerts[0].msg.includes('분 전'),
    `ci_stall 메시지에 "분 전" 없음: "${stallAlerts[0].msg}"`);
});

// ── STALL-no-active: 활성 잡 없으면 ci_stall 미발생 ─────────────────────────

test('STALL-no-active: 활성 잡 없으면 ci_stall 미발생 (완료 아무리 오래됐어도)', () => {
  const lastCiByRepo = [
    { repo: 'CuriocityDevAi/storeport',  completed_at: isoMinutesAgo(120) },
  ];
  const alerts = computeCiSummaryAlerts(makeIdleAllJson(), lastCiByRepo, '2026-11-29');
  const stallAlerts = alerts.filter(a => a.type === 'ci_stall');
  assert.equal(stallAlerts.length, 0,
    `idle 상태인데 ci_stall 발생: ${JSON.stringify(stallAlerts)}`);
});

// ── STALL-no-completed: completed_at 없는 항목만 → ci_stall 미발생 ───────────

test('STALL-no-completed: completed_at 없는 항목만 있으면 ci_stall 미발생', () => {
  const lastCiByRepo = [
    { repo: 'CuriocityDevAi/storeport',              completed_at: null },
    { repo: 'CuriocityDevAi/agilo-medusa-pos-fork',  completed_at: null },
  ];
  const alerts = computeCiSummaryAlerts(makeActiveAllJson(), lastCiByRepo, '2026-11-29');
  const stallAlerts = alerts.filter(a => a.type === 'ci_stall');
  assert.equal(stallAlerts.length, 0,
    `completed_at 없는데 ci_stall 발생: ${JSON.stringify(stallAlerts)}`);
});

// ── STALL-boundary: 정확히 30분 → ci_stall 미발생, 31분 → 발생 ──────────────

test('STALL-boundary: 30분 전 완료 → ci_stall 미발생', () => {
  const lastCiByRepo = [{ repo: 'CuriocityDevAi/storeport', completed_at: isoMinutesAgo(30) }];
  const alerts = computeCiSummaryAlerts(makeActiveAllJson(), lastCiByRepo, '2026-11-29');
  assert.equal(alerts.filter(a => a.type === 'ci_stall').length, 0,
    '30분은 경계값 — ci_stall 없어야 함');
});

test('STALL-boundary: 31분 전 완료 → ci_stall 발생', () => {
  const lastCiByRepo = [{ repo: 'CuriocityDevAi/storeport', completed_at: isoMinutesAgo(31) }];
  const alerts = computeCiSummaryAlerts(makeActiveAllJson(), lastCiByRepo, '2026-11-29');
  assert.ok(alerts.filter(a => a.type === 'ci_stall').length > 0,
    '31분이면 ci_stall 발생해야 함');
});

// ── HEAVY-MAC-label: heavy-mac-pos / heavy-mac-cd 레이블 인식 ────────────────

test('HEAVY-MAC-label: heavy-mac → 전체 검사 (기존 동작 유지)', () => {
  assert.equal(humanJobLabel('heavy-mac'), '전체 검사');
});

test('HEAVY-MAC-label: heavy-mac-pos → 전체 검사 (POS)', () => {
  assert.equal(humanJobLabel('heavy-mac-pos'), '전체 검사 (POS)');
});

test('HEAVY-MAC-label: heavy-mac-cd → 전체 검사 (CD)', () => {
  assert.equal(humanJobLabel('heavy-mac-cd'), '전체 검사 (CD)');
});

test('HEAVY-MAC-label: 대소문자 무시 — HEAVY-MAC-POS', () => {
  assert.equal(humanJobLabel('HEAVY-MAC-POS'), '전체 검사 (POS)');
});
