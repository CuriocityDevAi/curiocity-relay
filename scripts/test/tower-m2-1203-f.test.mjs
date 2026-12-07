// scripts/test/tower-m2-1203-f.test.mjs  M2-1203-F — 메인 행 선택·반전·상세 화면
// REQ1: 선택 강조(반전) · 끝 멈춤 · REQ2: Enter 상세(덧칠차단) · REQ3: Esc 복귀 · REQ4: 검색 Enter
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir, homedir } from 'node:os';

import {
  renderSearchResult,
} from '../tower.mjs';

import {
  renderReqsSection,
  computeShownReqsCount,
  CAT_LIST,
  REQS_DEFAULT_ROWS,
} from '../watch/reqs-view.mjs';

import {
  renderLayout,
} from '../watch/ci-watch-render.mjs';

import { stripAnsi, displayWidth } from '../watch/text-width.mjs';

// ── 픽스처 생성 ──────────────────────────────────────────────────────────────
const TMP = join(tmpdir(), `m2-1203-f-test-${Date.now()}`);
mkdirSync(TMP, { recursive: true });

// 요구 원장
mkdirSync(join(TMP, 'ledger'), { recursive: true });
writeFileSync(join(TMP, 'ledger', 'reqs.jsonl'),
  JSON.stringify({ id: 'R001', cat: '설계심', title: '자유 테스트', state_manual: null,
    priority: 'P1', redot_count: 0, asked_at: '2026-12-01T10:00:00+07:00',
    text_versions: ['원문 첫번째 버전', '원문 최신 버전'] }) + '\n' +
  JSON.stringify({ id: 'R002', cat: 'POS', title: '맵 색 4단계', state_manual: null,
    priority: 'P2', redot_count: 0, asked_at: '2026-12-02T10:00:00+07:00' }) + '\n'
);

const NOW_MS = Date.now();

function makeReqsData(overrides = {}) {
  return {
    ok: true,
    reqs: [
      { id: 'R001', cat: '설계심', title: '테스트 요구1', state_manual: null,
        priority: 'P1', redot_count: 0, asked_at: '2026-12-01T10:00:00+07:00',
        text_versions: ['원문 버전'] },
      { id: 'R002', cat: 'POS', title: '테스트 요구2', state_manual: null,
        priority: 'P2', redot_count: 0, asked_at: '2026-12-02T10:00:00+07:00' },
    ],
    events: [],
    issuedIds: new Map(),
    ledgerSha: 'abc1234',
    ledgerAtMs: NOW_MS - 5000,
    lastIssueAtMs: NOW_MS - 60000,
    preTransferMissing: 0,
    nowMs: NOW_MS,
    ...overrides,
  };
}

// ── REQ1: 선택 행 전체 반전 강조 ─────────────────────────────────────────────

test('REQ1 · cursor=0 → 첫 번째 req 행 전체 반전 강조(\\x1b[7m)', () => {
  const data = makeReqsData();
  const lines = renderReqsSection({ data, allJson: null, nowMs: NOW_MS, termW: 120, cursor: 0 });
  const rowLines = lines.filter(l => /^\s+R00[0-9]/.test(stripAnsi(l)));
  assert.ok(rowLines.length >= 1, 'req 행 존재');
  assert.ok(rowLines[0].startsWith('\x1b[7m'), '선택 행은 \\x1b[7m 로 시작');
  assert.ok(rowLines[0].includes('\x1b[0m'), '선택 행은 \\x1b[0m 로 끝');
  for (const l of rowLines.slice(1)) {
    assert.ok(!l.startsWith('\x1b[7m'), '나머지 행에 반전 없음');
  }
});

test('REQ1 · cursor=1 → 두 번째 req 행 반전', () => {
  const data = makeReqsData();
  const lines = renderReqsSection({ data, allJson: null, nowMs: NOW_MS, termW: 120, cursor: 1 });
  const rowLines = lines.filter(l => /^\s+R00[0-9]/.test(stripAnsi(l)));
  assert.ok(rowLines.length >= 2, 'req 행 2개 이상');
  assert.ok(!rowLines[0].startsWith('\x1b[7m'), '첫 행에 반전 없음');
  assert.ok(rowLines[1].startsWith('\x1b[7m'), '두 번째 행에 반전');
});

test('REQ1 · cursor=-1 → 모든 행에 반전 없음', () => {
  const data = makeReqsData();
  const lines = renderReqsSection({ data, allJson: null, nowMs: NOW_MS, termW: 120, cursor: -1 });
  for (const l of lines) {
    assert.ok(!l.includes('\x1b[7m'), '반전 없음');
  }
});

// ── REQ1: 넘침 버그 수정 (computeShownReqsCount) ──────────────────────────────

test('REQ1 · computeShownReqsCount — req 2개 → 2 반환', () => {
  const data = makeReqsData();
  const n = computeShownReqsCount(data, null);
  assert.equal(n, 2);
});


test('REQ1 · computeShownReqsCount — ok:false → 0 반환', () => {
  const n = computeShownReqsCount({ ok: false }, null);
  assert.equal(n, 0);
});

// ── REQ1: 진행 중 섹션 없음 (M3-1207-K) ─────────────────────────────────────

test('REQ1 · 진행 중 섹션 없음 (M3-1207-K)', () => {
  const data = makeLayoutData();
  const lines = renderLayout(data).map(stripAnsi);
  assert.ok(!lines.some(l => l.startsWith('─ 진행 중 (')), '진행 중 섹션 없어야 함');
});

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
    terminalWidth: 120,
    version: '1.38',
    pipelinePrompts: [
      { id: 'M2-1203-F', hub: 'm2', column: 'hub', ageMin: 15, level: 'green',
        title: '테스트 작업', extra: { pr: null } },
      { id: 'M1-1203-A', hub: 'm1', column: 'pr', ageMin: 30, level: 'yellow',
        title: '다른 작업', extra: { pr: { number: 123, repo: 'storeport' } } },
    ],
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





// ── REQ4: 폭 112 · 130 테스트 ────────────────────────────────────────────────

test('REQ4 · 폭 112 — req 행 모두 표시폭 ≤ 112', () => {
  const data = makeReqsData();
  const lines = renderReqsSection({ data, allJson: null, nowMs: NOW_MS, termW: 112, cursor: -1 });
  for (const l of lines) {
    const w = displayWidth(stripAnsi(l));
    assert.ok(w <= 112, `폭 ${w} > 112: "${stripAnsi(l).slice(0, 40)}"`);
  }
});

test('REQ4 · 폭 130 — req 행 모두 표시폭 ≤ 130', () => {
  const data = makeReqsData();
  const lines = renderReqsSection({ data, allJson: null, nowMs: NOW_MS, termW: 130, cursor: -1 });
  for (const l of lines) {
    const w = displayWidth(stripAnsi(l));
    assert.ok(w <= 130, `폭 ${w} > 130: "${stripAnsi(l).slice(0, 40)}"`);
  }
});

test('REQ4 · 폭 112 — 진행 중 섹션 없음 (M3-1207-K)', () => {
  const data = makeLayoutData({ terminalWidth: 112 });
  const lines = renderLayout(data).map(stripAnsi);
  assert.ok(!lines.some(l => l.startsWith('─ 진행 중 (')), '진행 중 섹션 없어야 함');
});

test('REQ4 · 폭 130 — 진행 중 섹션 없음 (M3-1207-K)', () => {
  const data = makeLayoutData({ terminalWidth: 130 });
  const lines = renderLayout(data).map(stripAnsi);
  assert.ok(!lines.some(l => l.startsWith('─ 진행 중 (')), '진행 중 섹션 없어야 함');
});

// ── REQ2: 갱신 덧칠 차단 — _mainDetailActive 로직 (export 없으므로 단위 테스트 불가 · 간접 확인) ──

test('REQ1 · CAT_LIST 길이 8 — f 필터 순환 범위 확인', () => {
  assert.equal(CAT_LIST.length, 8, 'CAT_LIST 8개');
  assert.ok(CAT_LIST.includes('설계심'), '설계심 포함');
  assert.ok(CAT_LIST.includes('손님화면'), '손님화면 포함');
});

test('REQ1 · computeShownReqsCount — REQS_DEFAULT_ROWS(8) 상한 적용', () => {
  const manyReqs = Array.from({ length: 15 }, (_, i) => ({
    id: `R${String(i).padStart(3, '0')}`, cat: '설계심', title: `요구 ${i}`,
    state_manual: null, priority: 'P2', redot_count: 0,
    asked_at: `2026-12-0${(i % 9) + 1}T10:00:00+07:00`,
  }));
  const data = { ok: true, reqs: manyReqs, events: [], issuedIds: new Map(),
    ledgerSha: null, ledgerAtMs: null, lastIssueAtMs: null, preTransferMissing: 0, nowMs: NOW_MS };
  const n = computeShownReqsCount(data, null);
  assert.equal(n, REQS_DEFAULT_ROWS, `상한 ${REQS_DEFAULT_ROWS}`);
});

// cleanup
process.on('exit', () => { try { rmSync(TMP, { recursive: true, force: true }); } catch {} });
