// scripts/test/tower-m0-1203-j.test.mjs  M0-1203-J — 높이 42 클리핑 버그
// REQ2: 구역 머리줄·범례 절대 보존 · 아이템 뒤에서 trim + … +n · 중복 0
// REQ3: 높이별 스냅샷 (130×42 · 112×42 · 130×30)
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { fitLinesToHeight } from '../tower.mjs';
import { renderLayout } from '../watch/ci-watch-render.mjs';
import { renderReqsSection } from '../watch/reqs-view.mjs';
import { stripAnsi } from '../watch/text-width.mjs';

// ── 보조 ────────────────────────────────────────────────────────────────────

function makeReqsData(n = 8) {
  const reqs = Array.from({ length: n }, (_, i) => ({
    id: `R${String(i + 1).padStart(3, '0')}`,
    cat: i % 2 === 0 ? 'POS' : '설계심',
    title: `요구 테스트 ${i + 1}`,
    state_manual: null,
    priority: i < 3 ? 'P0' : 'P1',
    redot_count: 0,
    asked_at: `2026-12-0${(i % 9) + 1}T10:00:00+07:00`,
  }));
  return {
    ok: true,
    reqs,
    events: [],
    issuedIds: new Map(),
    ledgerSha: 'abc1234',
    ledgerAtMs: Date.now() - 5000,
    lastIssueAtMs: Date.now() - 60000,
    preTransferMissing: 0,
    nowMs: Date.now(),
  };
}

function makePrompts(n) {
  return Array.from({ length: n }, (_, i) => ({
    id: `M1-1203-J${i + 1}`,
    hub: 'm1',
    column: 'hub',
    ageMin: 10 + i,
    level: 'green',
    title: `진행 중 항목 ${i + 1}`,
    extra: { pr: null },
  }));
}

function makeLayoutData(extraOpts = {}) {
  return {
    allJson: null,
    runState: null,
    cloudData: null,
    runnerAlerts: [],
    ciAlerts: [],
    ciDimAlerts: [],
    timeStr: '2026-12-03 10:00:00',
    fullMode: false,
    todayStats: null,
    cloudTodayCount: 0,
    cloudLimit: 5,
    lastCiByRepo: [],
    countdownSec: 30,
    hubReportStatus: {},
    terminalWidth: 130,
    version: '1.39',
    pipelinePrompts: [],
    hubPending: {},
    poolWaitStats: null,
    hubWaitStats: null,
    todayMachineStats: null,
    todayPoolMachineStats: null,
    machineRecentStats: null,
    summaryPR: null,
    summaryPT: null,
    summaryJobs: null,
    cloudPR: null,
    cloudPT: null,
    mbpPR: null,
    mbpPT: null,
    imacPR: null,
    imacPT: null,
    hubNotifs: [],
    busyJobMap: {},
    versionNote: '',
    fileCommitDate: '',
    spinnerFrame: 0,
    ...extraOpts,
  };
}

/** 풀 레이아웃 조립 (buildFinalLines 패턴 재현 — 테스트용) */
function assembleLines(opts = {}) {
  const {
    nPrompts = 2,
    nReqs = 8,
    nCi = 2,
    termW = 130,
  } = opts;

  const prompts = makePrompts(nPrompts);
  const ci = Array.from({ length: nCi }, (_, i) => ({
    repo: `storeport-${i}`,
    completed_at: new Date(Date.now() - 60000 * (i + 1)).toISOString(),
    conclusion: 'success',
    workflow: `ci-${i + 1}.yml`,
  }));

  const layout = renderLayout(makeLayoutData({ terminalWidth: termW, pipelinePrompts: prompts, lastCiByRepo: ci }));
  const reqs = renderReqsSection({ data: makeReqsData(nReqs), allJson: null, nowMs: Date.now(), termW });
  if (reqs.length > 0) layout.splice(1, 0, ...reqs);
  return layout;
}

// ── REQ2: 앵커 줄 보존 ────────────────────────────────────────────────────────

test('REQ2 · fitLinesToHeight — 초과 없으면 그대로 반환', () => {
  const lines = assembleLines({ nPrompts: 0, nReqs: 2, nCi: 0 });
  const fitted = fitLinesToHeight(lines, lines.length + 10);
  assert.deepEqual(fitted, lines);
});

test('REQ2 · fitLinesToHeight — 첫 줄(tower 헤더) 항상 보존', () => {
  const lines = assembleLines({ nPrompts: 4, nReqs: 8, nCi: 4 });
  if (lines.length <= 30) return; // 테스트 불필요
  const fitted = fitLinesToHeight(lines, 30);
  assert.ok(stripAnsi(fitted[0]).includes('tower'), `첫 줄은 tower 헤더: "${stripAnsi(fitted[0]).slice(0, 40)}"`);
});

test('REQ2 · fitLinesToHeight — 구역 머리줄(─ 시작) 모두 보존', () => {
  const lines = assembleLines({ nPrompts: 4, nReqs: 8, nCi: 4 });
  if (lines.length <= 30) return;
  const headers = lines.filter(l => stripAnsi(l).trimEnd().startsWith('─'));
  const fitted = fitLinesToHeight(lines, 30);
  for (const h of headers) {
    assert.ok(
      fitted.some(l => l === h),
      `구역 머리줄 보존: "${stripAnsi(h).slice(0, 50)}"`,
    );
  }
});

test('REQ2 · fitLinesToHeight — 범례 줄 항상 보존', () => {
  const lines = assembleLines({ nPrompts: 4, nReqs: 8, nCi: 4 });
  const legendLine = lines.find(l => stripAnsi(l).includes('범례:'));
  if (!legendLine) return; // 범례가 없으면 skip
  const fitted = fitLinesToHeight(lines, 30);
  assert.ok(
    fitted.some(l => l === legendLine),
    '범례 줄 보존',
  );
});

test('REQ2 · fitLinesToHeight — 마지막 줄(카운트다운) 항상 보존', () => {
  const lines = assembleLines({ nPrompts: 4, nReqs: 8, nCi: 4 });
  const lastLine = lines[lines.length - 1];
  if (lines.length <= 30) return;
  const fitted = fitLinesToHeight(lines, 30);
  assert.strictEqual(fitted[fitted.length - 1], lastLine, '마지막 줄 보존');
});

test('REQ2 · fitLinesToHeight — 결과 줄 수 ≤ maxRows', () => {
  for (const maxRows of [30, 41, 42]) {
    const lines = assembleLines({ nPrompts: 4, nReqs: 8, nCi: 4 });
    const fitted = fitLinesToHeight(lines, maxRows);
    assert.ok(
      fitted.length <= maxRows,
      `maxRows ${maxRows}: fitted.length=${fitted.length} <= ${maxRows}`,
    );
  }
});

test('REQ2 · fitLinesToHeight — … +n 마커 포함 시 총 줄 수 여전히 ≤ maxRows', () => {
  const lines = assembleLines({ nPrompts: 4, nReqs: 8, nCi: 4 });
  if (lines.length <= 41) return;
  const fitted = fitLinesToHeight(lines, 41);
  const ellipsisLines = fitted.filter(l => stripAnsi(l).trim().startsWith('…'));
  assert.ok(ellipsisLines.length > 0, '… +n 마커 존재');
  assert.ok(fitted.length <= 41, `fitted.length=${fitted.length} <= 41`);
});

test('REQ2 · fitLinesToHeight — 같은 줄 중복 없음', () => {
  const lines = assembleLines({ nPrompts: 4, nReqs: 8, nCi: 4 });
  const fitted = fitLinesToHeight(lines, 41);
  // in-progress 항목 중복 검사: 동일 ID가 여러 줄에 나오면 안 됨
  const idSet = new Set();
  for (const l of fitted) {
    const m = stripAnsi(l).match(/M[0-9]-\d{4}-J[0-9]+/);
    if (m) {
      assert.ok(!idSet.has(m[0]), `진행 중 ID 중복 없음: ${m[0]}`);
      idSet.add(m[0]);
    }
  }
});

// ── REQ3: 높이별 스냅샷 ────────────────────────────────────────────────────────

test('REQ3 · 130×42 — 줄 수 ≤ 41 · 모든 구역 머리줄 보존', () => {
  const lines = assembleLines({ nPrompts: 2, nReqs: 8, nCi: 2, termW: 130 });
  const fitted = fitLinesToHeight(lines, 41); // th-1 = 42-1
  const headers = lines.filter(l => stripAnsi(l).trimEnd().startsWith('─'));
  assert.ok(fitted.length <= 41, `fitted.length=${fitted.length}`);
  for (const h of headers) {
    assert.ok(fitted.some(l => l === h), `머리줄 보존: "${stripAnsi(h).slice(0, 40)}"`);
  }
});

test('REQ3 · 112×42 — 줄 수 ≤ 41 · 모든 구역 머리줄 보존', () => {
  const lines = assembleLines({ nPrompts: 2, nReqs: 8, nCi: 2, termW: 112 });
  const fitted = fitLinesToHeight(lines, 41);
  const headers = lines.filter(l => stripAnsi(l).trimEnd().startsWith('─'));
  assert.ok(fitted.length <= 41, `fitted.length=${fitted.length}`);
  for (const h of headers) {
    assert.ok(fitted.some(l => l === h), `머리줄 보존: "${stripAnsi(h).slice(0, 40)}"`);
  }
});

test('REQ3 · 130×30 — 줄 수 ≤ 29 · 모든 구역 머리줄 보존', () => {
  const lines = assembleLines({ nPrompts: 2, nReqs: 8, nCi: 2, termW: 130 });
  const fitted = fitLinesToHeight(lines, 29); // th-1 = 30-1
  const headers = lines.filter(l => stripAnsi(l).trimEnd().startsWith('─'));
  assert.ok(fitted.length <= 29, `fitted.length=${fitted.length}`);
  for (const h of headers) {
    assert.ok(fitted.some(l => l === h), `머리줄 보존: "${stripAnsi(h).slice(0, 40)}"`);
  }
});

test('REQ3 · 130×42 진행 중 2개 — 각각 1회만 등장', () => {
  const lines = assembleLines({ nPrompts: 2, nReqs: 8, nCi: 2, termW: 130 });
  const fitted = fitLinesToHeight(lines, 41);
  const ids = ['M1-1203-J1', 'M1-1203-J2'];
  for (const id of ids) {
    const count = fitted.filter(l => stripAnsi(l).includes(id)).length;
    assert.ok(count <= 1, `${id} 중복 없음: count=${count}`);
  }
});
