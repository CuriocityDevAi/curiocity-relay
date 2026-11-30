// scripts/test/ci-watch-w131.test.mjs  M1-1130-AF — 진행 숫자 불일치 재현 테스트 (v1.31)
//
// 뿌리: 웹 ci-watch "진행 1" vs 터미널 "진행 3" — PR 없는 started claim 이 pipelinePrompts 에서 빠짐.
// 원인: collectData 가 readAllJson()으로 읽은 allJson 을 buildExtendedView 에 전달하지 않아
//       내부에서 readAllJsonGit()을 재호출, git push 전 로컬 최신본과 불일치.
//
// 커버:
//   F131-inprog-no-pr: started 2건(PR 없음) → buildExtendedView inProgress 에 모두 포함
//   F131-render-3:     pipelinePrompts 3건(hub×2+pr×1) → 머리 ●진행 3 · 진행구역 3줄 · 허브큐 2줄 작업 중
//   F131-web-eq-term:  pipelinePrompts.length = 터미널 ●진행 N (동일 출처)
//   F131-w126-preserved: v1.26 보존 — pipelinePrompts 4건 → ●진행 4 (회귀 방지)

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { buildExtendedView } from '../watch/collect-view.mjs';
import { renderLayout } from '../watch/ci-watch-render.mjs';
import { stripAnsi } from '../watch/text-width.mjs';

const NOW_MS = new Date('2026-11-30T12:00:00Z').getTime();
const NOW    = new Date(NOW_MS);

function makeFixture() {
  const root = mkdtempSync(join(tmpdir(), 'ci-watch-w131-'));
  for (const hub of ['m0', 'm1', 'm2', 'm3', 'r0']) {
    mkdirSync(join(root, 'queue', hub), { recursive: true });
  }
  mkdirSync(join(root, 'status', 'claims'), { recursive: true });
  mkdirSync(join(root, 'status', 'runners'), { recursive: true });
  mkdirSync(join(root, 'status', 'ci'), { recursive: true });
  mkdirSync(join(root, 'status', 'pipeline'), { recursive: true });
  mkdirSync(join(root, 'm0'), { recursive: true });
  mkdirSync(join(root, 'm2'), { recursive: true });
  mkdirSync(join(root, 'r0'), { recursive: true });
  return root;
}

function makePrompt(id, column, prNum = null) {
  return {
    id,
    hub: id.slice(0, 2).toLowerCase(),
    column,
    ageMin: 5,
    level: 'green',
    mark: '●',
    title: `${id} 제목`,
    extra: prNum ? { pr: { number: prNum } } : {},
  };
}

function makeLayoutData(overrides = {}) {
  return {
    allJson: {
      at: new Date().toISOString(),
      runner: 'v8.3.9',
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
    },
    runState: { heavy: { inProgress: [], queued: [] }, light: { inProgress: [], queued: [] } },
    cloudData: { realCount: 0, limit: 5, totalMin: 0, last3: [] },
    runnerAlerts: [],
    ciAlerts: [],
    ciDimAlerts: [],
    timeStr: '2026/11/30 21:25:00',
    fullMode: false,
    todayStats: { 'mac-heavy': { jobs: 0, avg_run_min: 0 }, 'mac-light': { jobs: 0, avg_run_min: 0 }, cloud: { jobs: 0 } },
    cloudTodayCount: 0,
    cloudLimit: 5,
    lastCiByRepo: [],
    countdownSec: 30,
    hubReportStatus: {},
    hubPending: { m0: [], m1: [], m2: [], m3: [], r0: [] },
    spinnerFrame: 0,
    terminalWidth: 140,
    version: '1.31',
    versionNote: '',
    fileCommitDate: '2026-11-30',
    poolWaitStats: {},
    hubWaitStats: {},
    todayMachineStats: { mbp: { jobs: 0, avgRun: 0 }, imac: { jobs: 0, avgRun: 0 } },
    todayPoolMachineStats: null,
    machineRecentStats: null,
    pipelinePrompts: [],
    ...overrides,
  };
}

// ─── F131-inprog-no-pr: PR 없는 started 2건 → buildExtendedView inProgress 포함 ──
test('F131-inprog-no-pr: started 2건(PR 없음) → buildExtendedView inProgress 에 모두 포함', () => {
  const root = makeFixture();

  // M0-1130-XA, M2-1130-XB — 큐 파일 + started claim
  for (const [hub, id] of [['m0', 'M0-1130-XA'], ['m2', 'M2-1130-XB']]) {
    writeFileSync(join(root, 'queue', hub, `${id}.md`), `원장 대사: "${id} 테스트"\n내용`);
    writeFileSync(join(root, 'status', 'claims', `${id}.json`),
      JSON.stringify({ id, hub, state: 'started', at: new Date(NOW_MS - 5 * 60_000).toISOString() }));
  }

  const allJson = {
    hubs: {
      m0: { current: 'M0-1130-XA', started_at: new Date(NOW_MS - 5 * 60_000).toISOString() },
      m1: { current: null },
      m2: { current: 'M2-1130-XB', started_at: new Date(NOW_MS - 3 * 60_000).toISOString() },
      m3: { current: null },
      r0: { current: null },
    },
  };

  const view = buildExtendedView({ repoRoot: root, now: NOW, nowMs: NOW_MS, allJson, skipGh: true });

  const xa = view.inProgress.find(c => c.id === 'M0-1130-XA');
  const xb = view.inProgress.find(c => c.id === 'M2-1130-XB');
  assert.ok(xa, 'M0-1130-XA(PR 없음, started) 가 inProgress 에 포함돼야 함');
  assert.equal(xa.column, 'hub', 'M0-1130-XA column=hub');
  assert.ok(xb, 'M2-1130-XB(PR 없음, started) 가 inProgress 에 포함돼야 함');
  assert.equal(xb.column, 'hub', 'M2-1130-XB column=hub');
});

// ─── F131-render-3: hub×2 + pr×1 → ●진행 3 · 진행구역 3줄 · 허브큐 2줄 작업 중 ──
test('F131-render-3: pipelinePrompts 3건(hub×2+pr×1) → 머리 ●진행 3 · 진행구역 3줄 · 허브큐 2줄 작업 중', () => {
  const prompts = [
    makePrompt('M0-1130-XA', 'hub'),       // started, no PR
    makePrompt('M2-1130-XB', 'hub'),       // started, no PR
    makePrompt('M1-1130-XC', 'pr', 501),   // has PR, in PR stage
  ];
  const data = makeLayoutData({
    pipelinePrompts: prompts,
    allJson: {
      at: new Date().toISOString(),
      runner: 'v8.3.9',
      pid: 1,
      ci_runners: [],
      ci: { data: { heavy: { in_progress: [] }, light: { in_progress: [] } } },
      hubs: {
        m0: { current: 'M0-1130-XA', started_at: new Date(NOW_MS - 5 * 60_000).toISOString() },
        m1: { current: 'M1-1130-XC', started_at: new Date(NOW_MS - 20 * 60_000).toISOString() },
        m2: { current: 'M2-1130-XB', started_at: new Date(NOW_MS - 3 * 60_000).toISOString() },
        m3: { current: null },
        r0: { current: null },
      },
      git_state: { ahead: 0, behind: 0, rebase_in_progress: false, needs_human: false },
    },
  });

  const lines = renderLayout(data).map(stripAnsi);

  // 머리 ●진행 3
  const head = lines[0];
  const m = head.match(/●진행\s+(\d+)/);
  assert.ok(m, `머리 ●진행 N 패턴 없음: "${head}"`);
  assert.strictEqual(Number(m[1]), 3, `머리 ●진행 ${m[1]} ≠ 3 (pipelinePrompts.length=3)`);

  // 진행구역 제목 (3)
  const progTitleIdx = lines.findIndex(l => l.startsWith('─ 진행 중 ('));
  assert.ok(progTitleIdx >= 0, '진행 중 섹션 제목 없음');
  assert.ok(lines[progTitleIdx].includes('(3)'), `진행 중 제목에 (3) 없음: "${lines[progTitleIdx]}"`);

  // 진행구역 본문 3줄 (mark 로 시작)
  const progBody = [];
  for (let i = progTitleIdx + 1; i < lines.length; i++) {
    if (lines[i].startsWith('─')) break;
    if (/^\s*[●▲■○]/.test(lines[i]) && !lines[i].startsWith('    └')) progBody.push(lines[i]);
  }
  assert.strictEqual(progBody.length, 3, `진행구역 본문 ${progBody.length}줄 ≠ 3`);

  // 허브큐 섹션에 "작업 중" 2줄 (m0·m2 가 active, m1 도 active 이므로 총 3줄이지만 prompt 기준 m0·m2 가 no-PR)
  const activeBusyLines = lines.filter(l => l.includes('작업 중'));
  assert.ok(activeBusyLines.length >= 2,
    `허브큐 "작업 중" 줄 ${activeBusyLines.length}개 < 2 (m0·m2 must show 작업 중)`);
});

// ─── F131-web-eq-term: pipelinePrompts.length = 터미널 prog 수 (동일 출처) ─────
test('F131-web-eq-term: pipelinePrompts.length 가 터미널 ●진행 N 과 일치', () => {
  // 웹: prog = (d.pipelinePrompts || []).length  (ui.js:138)
  // 터미널: totalInProgress = pipelinePrompts.length  (ci-watch-render.mjs:798)
  // 둘 다 같은 d.pipelinePrompts 를 사용 → 항상 같아야 함
  const prompts = [
    makePrompt('M0-1130-XA', 'hub'),
    makePrompt('M2-1130-XB', 'hub'),
    makePrompt('M1-1130-XC', 'pr', 501),
  ];
  const data = makeLayoutData({ pipelinePrompts: prompts });

  const webProg  = (data.pipelinePrompts || []).length;  // web ui.js 계산 방식
  const lines    = renderLayout(data).map(stripAnsi);
  const head     = lines[0];
  const m        = head.match(/●진행\s+(\d+)/);
  const termProg = m ? Number(m[1]) : -1;

  assert.strictEqual(webProg, 3, `웹 prog ${webProg} ≠ 3`);
  assert.strictEqual(termProg, webProg,
    `터미널 ●진행 ${termProg} ≠ 웹 prog ${webProg} — 출처가 달라짐`);
});

// ─── F131-w126-preserved: v1.26 보존 테스트 (회귀 방지) ──────────────────────
test('F131-w126-preserved: pipelinePrompts 4건 → 머리 ●진행 4 (v1.26 보존)', () => {
  const prompts = [
    makePrompt('M0-1130-PA', 'hub'),
    makePrompt('M1-1130-PB', 'hub'),
    makePrompt('M2-1130-PC', 'hub'),
    makePrompt('R0-1130-PD', 'review', 111),
  ];
  const data = makeLayoutData({ pipelinePrompts: prompts });
  const head = renderLayout(data).map(stripAnsi)[0];
  const m = head.match(/●진행\s+(\d+)/);
  assert.ok(m, `머리 ●진행 N 없음: "${head}"`);
  assert.strictEqual(Number(m[1]), 4, `●진행 ${m[1]} ≠ 4`);
});
