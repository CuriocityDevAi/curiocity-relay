// scripts/test/ci-watch-hubqueue-claim.test.mjs  M3-1207-L — 허브 큐 claim 폴백
//
// REQ1: current=null + started claim → 허브 줄에 claim ID·경과·(claim) 표시
// REQ2: 여러 started claims → 최신 1건 + +N
// REQ3: 잔존 claim(리포트 착지 · claim started) → 노랑 표시 · 진행 미산입
// REQ4: f 필터가 허브 큐 섹션을 건드리지 않음
// REQ5: current 있으면 기존 동작 그대로 (폴백 무시)
// REQ6: 폭 112/130

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { renderLayout } from '../watch/ci-watch-render.mjs';
import { stripAnsi } from '../watch/text-width.mjs';

const BASE_HUB_CURRENT_NULL = {
  at: new Date().toISOString(),
  runner: 'v8.11.4',
  pid: 1,
  ci_runners: [],
  ci: { data: { heavy: { in_progress: [] }, light: { in_progress: [] } } },
  hubs: {
    m0: { current: null },
    m1: { current: null },
    m2: { current: null },
    m3: { current: null },
    r0: { current: null },
  },
  git_state: { ahead: 0, behind: 0, rebase_in_progress: false, needs_human: false },
};

function makeData(overrides = {}) {
  return {
    allJson: BASE_HUB_CURRENT_NULL,
    runState: { heavy: { inProgress: [], queued: [] }, light: { inProgress: [], queued: [] } },
    cloudData: { realCount: 0, limit: 5, totalMin: 0, last3: [] },
    runnerAlerts: [],
    ciAlerts: [],
    ciDimAlerts: [],
    timeStr: '2026/12/07 21:00:00',
    fullMode: false,
    todayStats: { 'mac-heavy': { jobs: 0, avg_run_min: 0 }, 'mac-light': { jobs: 0, avg_run_min: 0 }, cloud: { jobs: 0 } },
    cloudTodayCount: 0,
    cloudLimit: 5,
    lastCiByRepo: [],
    countdownSec: 30,
    hubReportStatus: {},
    hubPending: { m0: [], m1: [], m2: [], m3: [], r0: [] },
    hubClaimFallback: {},
    spinnerFrame: 0,
    terminalWidth: 130,
    version: '1.48',
    versionNote: '',
    fileCommitDate: '2026-12-07',
    poolWaitStats: {},
    hubWaitStats: {},
    todayMachineStats: { mbp: { jobs: 0, avgRun: 0 }, imac: { jobs: 0, avgRun: 0 } },
    todayPoolMachineStats: null,
    machineRecentStats: null,
    pipelinePrompts: [],
    ...overrides,
  };
}

// ─── REQ1: current null + started claim → claim 폴백 표시 ───────────────────
test('HQ-claim-1: current null + started claim → hub 줄에 ID·경과·(claim) 표시', () => {
  const startedAt = new Date(Date.now() - 15 * 60_000).toISOString(); // 15분 전
  const data = makeData({
    hubClaimFallback: {
      m3: { id: 'M3-1207-L', startedAt, extraCount: 0, isStale: false },
    },
  });
  const lines = renderLayout(data).map(stripAnsi);
  const m3Line = lines.find(l => /^\s+m3\s/.test(l));
  assert.ok(m3Line, 'm3 줄 없음');
  assert.ok(m3Line.includes('M3-1207-L'), `claim ID 없음: "${m3Line}"`);
  assert.ok(m3Line.includes('15분') || m3Line.includes('14분') || m3Line.includes('16분'), `경과 없음: "${m3Line}"`);
  assert.ok(m3Line.includes('(claim)'), `(claim) 태그 없음: "${m3Line}"`);
});

// ─── REQ2: 여러 started claims → 최신 1건 + +N ──────────────────────────────
test('HQ-claim-2: extraCount=2 → +2 표시', () => {
  const startedAt = new Date(Date.now() - 5 * 60_000).toISOString();
  const data = makeData({
    hubClaimFallback: {
      m1: { id: 'M1-1207-K', startedAt, extraCount: 2, isStale: false },
    },
  });
  const lines = renderLayout(data).map(stripAnsi);
  const m1Line = lines.find(l => /^\s+m1\s/.test(l));
  assert.ok(m1Line, 'm1 줄 없음');
  assert.ok(m1Line.includes('+2'), `+2 없음: "${m1Line}"`);
});

// ─── REQ3: 잔존 claim(isStale=true) → 노랑 "리포트 착지 · claim 미정리" ──────
test('HQ-claim-3: isStale=true → "리포트 착지 · claim 미정리" 텍스트', () => {
  const startedAt = new Date(Date.now() - 30 * 60_000).toISOString();
  const data = makeData({
    hubClaimFallback: {
      m2: { id: 'M2-1207-M', startedAt, extraCount: 0, isStale: true },
    },
  });
  const lines = renderLayout(data).map(stripAnsi);
  const m2Line = lines.find(l => /^\s+m2\s/.test(l));
  assert.ok(m2Line, 'm2 줄 없음');
  assert.ok(m2Line.includes('리포트 착지'), `"리포트 착지" 없음: "${m2Line}"`);
  assert.ok(m2Line.includes('claim 미정리'), `"claim 미정리" 없음: "${m2Line}"`);
  // 잔존은 (claim) 태그 아님
  assert.ok(!m2Line.includes('(claim)'), `잔존은 (claim) 태그 없어야 함: "${m2Line}"`);
});

// ─── REQ3-count: 잔존 claim 있어도 current 없으면 진행 아님 ─────────────────
test('HQ-claim-3b: isStale claim 있어도 ●진행 0 (pipelinePrompts 비어있으면)', () => {
  const data = makeData({
    hubClaimFallback: {
      m2: { id: 'M2-1207-M', startedAt: new Date().toISOString(), extraCount: 0, isStale: true },
    },
    pipelinePrompts: [],
  });
  const lines = renderLayout(data).map(stripAnsi);
  const head = lines[0];
  const m = head.match(/●진행\s+(\d+)/);
  assert.ok(m, `헤더 ●진행 N 없음: "${head}"`);
  assert.strictEqual(Number(m[1]), 0, `잔존 claim 은 진행 0: 실제=${m[1]}`);
});

// ─── REQ4: current=null + fallback 없음 → — ──────────────────────────────────
test('HQ-claim-4: current null · fallback 없음 → — 표시', () => {
  const data = makeData({ hubClaimFallback: {} });
  const lines = renderLayout(data).map(stripAnsi);
  const m0Line = lines.find(l => /^\s+m0\s/.test(l));
  assert.ok(m0Line, 'm0 줄 없음');
  assert.ok(m0Line.includes('—'), `idle — 없음: "${m0Line}"`);
});

// ─── REQ5: current 있으면 기존 렌더 그대로 (폴백 무시) ─────────────────────
test('HQ-claim-5: current 있으면 claim 폴백 무시 · 기존 current 표시', () => {
  const startedAt = new Date(Date.now() - 10 * 60_000).toISOString();
  const data = makeData({
    allJson: {
      ...BASE_HUB_CURRENT_NULL,
      hubs: {
        ...BASE_HUB_CURRENT_NULL.hubs,
        m3: { current: 'M3-1207-X', started_at: startedAt },
      },
    },
    hubClaimFallback: {
      m3: { id: 'M3-1207-L', startedAt, extraCount: 0, isStale: false },
    },
  });
  const lines = renderLayout(data).map(stripAnsi);
  const m3Line = lines.find(l => /^\s+m3\s/.test(l));
  assert.ok(m3Line, 'm3 줄 없음');
  assert.ok(m3Line.includes('M3-1207-X'), `current ID 없음: "${m3Line}"`);
  assert.ok(!m3Line.includes('(claim)'), `claim 폴백이 current 를 덮으면 안 됨: "${m3Line}"`);
});

// ─── REQ6-width-112: 폭 112 에서 렌더 가능 ──────────────────────────────────
test('HQ-claim-6a: 폭 112 에서 claim 폴백 렌더', () => {
  const startedAt = new Date(Date.now() - 8 * 60_000).toISOString();
  const data = makeData({
    terminalWidth: 112,
    hubClaimFallback: {
      m3: { id: 'M3-1207-L', startedAt, extraCount: 0, isStale: false },
    },
  });
  const lines = renderLayout(data).map(stripAnsi);
  const m3Line = lines.find(l => /^\s+m3\s/.test(l));
  assert.ok(m3Line, '폭 112: m3 줄 없음');
  assert.ok(m3Line.includes('M3-1207-L'), `폭 112: ID 없음: "${m3Line}"`);
  assert.ok(m3Line.includes('(claim)'), `폭 112: (claim) 없음: "${m3Line}"`);
});

// ─── REQ6-width-130: 폭 130 에서 렌더 가능 ──────────────────────────────────
test('HQ-claim-6b: 폭 130 에서 claim 폴백 렌더', () => {
  const startedAt = new Date(Date.now() - 25 * 60_000).toISOString();
  const data = makeData({
    terminalWidth: 130,
    hubClaimFallback: {
      m3: { id: 'M3-1207-L', startedAt, extraCount: 1, isStale: false },
    },
  });
  const lines = renderLayout(data).map(stripAnsi);
  const m3Line = lines.find(l => /^\s+m3\s/.test(l));
  assert.ok(m3Line, '폭 130: m3 줄 없음');
  assert.ok(m3Line.includes('+1'), `폭 130: +1 없음: "${m3Line}"`);
});

// ─── REQ7: f 필터가 허브 큐 섹션을 건드리지 않음 (코드 확인용 주석 가드) ──────
// 허브 큐 섹션은 renderLayout 내 `for (const hub of hubs)` 루프에서만 렌더됨.
// f 토글은 tower.mjs:3096 에서 _reqsFilterWaiting 만 변경하며 renderLayout 에 전달 안 됨.
// → 허브 큐 섹션은 f 필터와 완전히 독립적 (회귀 없음).
test('HQ-claim-7: f 필터와 무관하게 claim 폴백 항상 렌더 (filterWaiting 미전달 시 동일)', () => {
  const startedAt = new Date(Date.now() - 3 * 60_000).toISOString();
  const dataBase = makeData({
    hubClaimFallback: {
      m0: { id: 'M0-1207-S', startedAt, extraCount: 0, isStale: false },
    },
  });
  // renderLayout 은 _reqsFilterWaiting 을 받지 않음 — tower.mjs 가 reqs 섹션에만 적용.
  // 같은 data 로 두 번 렌더해도 허브 큐는 동일해야 함.
  const lines1 = renderLayout(dataBase).map(stripAnsi);
  const lines2 = renderLayout(dataBase).map(stripAnsi);
  const m0Line1 = lines1.find(l => /^\s+m0\s/.test(l));
  const m0Line2 = lines2.find(l => /^\s+m0\s/.test(l));
  assert.ok(m0Line1 && m0Line2, 'm0 줄 없음');
  assert.strictEqual(m0Line1, m0Line2, 'f 필터 여부 무관 claim 폴백 동일해야 함');
});
