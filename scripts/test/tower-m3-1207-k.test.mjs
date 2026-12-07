// scripts/test/tower-m3-1207-k.test.mjs  M3-1207-K — 진행 중 섹션 제거 · 연결없는 프롬프트 → reqs 하단
//
// 커버:
//   renderLayout 에 진행 중 섹션(CW-PROG) 없음
//   ●진행 N 은 여전히 pipelinePrompts.length 반영
//   renderReqsSection unlinkedPrompts → 출력에 포함
//   computeUnlinkedPrompts: isDone/linked 프롬프트 제외
//   buildFinalLines 커서 offset: ciCursor 는 nReqs 기준 (nInProg 오프셋 없음)

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { renderLayout } from '../watch/ci-watch-render.mjs';
import { renderReqsSection } from '../watch/reqs-view.mjs';
import { computeUnlinkedPrompts } from '../tower.mjs';
import { stripAnsi } from '../watch/text-width.mjs';

function makePrompt(id, column = 'hub', isDone = false, reqRefs = []) {
  return { id, hub: id.slice(0, 2).toLowerCase(), column, ageMin: 5,
    level: 'green', mark: '●', title: `${id} 제목`, extra: {}, isDone, reqRefs };
}

function makeLayoutData(overrides = {}) {
  return {
    allJson: {
      at: new Date().toISOString(), runner: 'v8.3.2', pid: 1,
      ci_runners: [], ci: { data: { heavy: { in_progress: [] }, light: { in_progress: [] } } },
      hubs: { m0: { current: null }, m1: { current: null }, m2: { current: null }, m3: { current: null }, r0: { current: null } },
      git_state: { ahead: 0, behind: 0, rebase_in_progress: false, needs_human: false },
    },
    runState: { heavy: { inProgress: [], queued: [] }, light: { inProgress: [], queued: [] } },
    cloudData: { realCount: 0, limit: 5, totalMin: 0, last3: [] },
    runnerAlerts: [], ciAlerts: [], ciDimAlerts: [],
    timeStr: '2026/12/07 10:00:00', fullMode: false,
    todayStats: { 'mac-heavy': { jobs: 0, avg_run_min: 0 }, 'mac-light': { jobs: 0, avg_run_min: 0 }, cloud: { jobs: 0 } },
    cloudTodayCount: 0, cloudLimit: 5, lastCiByRepo: [],
    countdownSec: 30, hubReportStatus: {},
    hubPending: { m0: [], m1: [], m2: [], m3: [], r0: [] },
    spinnerFrame: 0, terminalWidth: 140, version: '1.26', versionNote: '',
    fileCommitDate: '2026-12-07', poolWaitStats: {}, hubWaitStats: {},
    todayMachineStats: { mbp: { jobs: 0, avgRun: 0 }, imac: { jobs: 0, avgRun: 0 } },
    todayPoolMachineStats: null, machineRecentStats: null,
    pipelinePrompts: [
      makePrompt('M0-1207-K', 'hub'),
      makePrompt('M1-1207-K', 'ci_running'),
      makePrompt('M2-1207-K', 'review'),
    ],
    allPromptEntries: [],
    ...overrides,
  };
}

// ─── 진행 중 섹션 없음 ──────────────────────────────────────────────────────
test('진행 중 섹션 없음: renderLayout 출력에 ─ 진행 중 ( 없음', () => {
  const data = makeLayoutData();
  const lines = renderLayout(data).map(stripAnsi);
  assert.ok(!lines.some(l => l.startsWith('─ 진행 중 (')), '진행 중 섹션 없어야 함');
});

// ─── ●진행 N 유지 ───────────────────────────────────────────────────────────
test('●진행 N: 머리줄 ●진행 3 — pipelinePrompts.length 반영', () => {
  const data = makeLayoutData();
  const head = renderLayout(data).map(stripAnsi)[0];
  const m = head.match(/●진행\s+(\d+)/);
  assert.ok(m, `머리줄 ●진행 N 패턴 없음: "${head}"`);
  assert.strictEqual(Number(m[1]), 3, `머리줄 ●진행 ${m[1]} ≠ 3`);
});

// ─── renderReqsSection unlinkedPrompts 출력 ─────────────────────────────────
test('연결 없는 진행 프롬프트 renderReqsSection 에 표시: unlinkedPrompts ID 가 출력에 포함됨', () => {
  const unlinked = [makePrompt('M3-1207-K-UNLINKED', 'hub')];
  const lines = renderReqsSection({
    data: { ok: true, reqs: [], events: [], issuedIds: new Map(),
      ledgerSha: null, ledgerAtMs: null, lastIssueAtMs: null, preTransferMissing: 0, nowMs: Date.now() },
    allJson: null, nowMs: Date.now(), termW: 140, cursor: -1,
    unlinkedPrompts: unlinked,
  }).map(stripAnsi);
  assert.ok(lines.some(l => l.includes('M3-1207-K-UNLINKED')), 'unlinkedPrompts ID 가 출력에 포함되어야 함');
});

// ─── computeUnlinkedPrompts ──────────────────────────────────────────────────
test('isDone=true 프롬프트 unlinkedPrompts 제외: computeUnlinkedPrompts 가 완료 프롬프트 제거', () => {
  const all = [
    makePrompt('A', 'hub', false),
    makePrompt('B', 'hub', true),
    makePrompt('C', 'hub', false, ['REQ-001']),
    makePrompt('D', 'hub', false),
  ];
  const pByR = new Map([['REQ-001', [all[2]]]]);
  const result = computeUnlinkedPrompts(all, pByR);
  assert.deepStrictEqual(result.map(p => p.id), ['A', 'D'],
    `expected [A, D], got [${result.map(p => p.id).join(', ')}]`);
});

// ─── 커서 offset: ciCursor ───────────────────────────────────────────────────
test('커서 offset: ciCursor 는 nReqs 기준 (진행 중 오프셋 없음)', () => {
  const data = makeLayoutData({
    pipelinePrompts: [makePrompt('M0-K', 'hub'), makePrompt('M1-K', 'hub')],
    lastCiByRepo: [{ repo: 'storeport', branch: 'main', sha: 'abc', status: 'success', runMin: 5 }],
  });
  assert.doesNotThrow(() => renderLayout(data), '커서 범위 초과 없어야 함');
});

// ─── 폭 112 ─────────────────────────────────────────────────────────────────
test('폭 112 — 진행 중 섹션 없음', () => {
  const data = makeLayoutData({ terminalWidth: 112 });
  const lines = renderLayout(data).map(stripAnsi);
  assert.ok(!lines.some(l => l.startsWith('─ 진행 중 (')), '진행 중 섹션 없어야 함');
});

// ─── 폭 157 ─────────────────────────────────────────────────────────────────
test('폭 157 — 진행 중 섹션 없음', () => {
  const data = makeLayoutData({ terminalWidth: 157 });
  const lines = renderLayout(data).map(stripAnsi);
  assert.ok(!lines.some(l => l.startsWith('─ 진행 중 (')), '진행 중 섹션 없어야 함');
});
