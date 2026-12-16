// scripts/test/ci-watch-w112.test.mjs  M2-1126-I — W2보완 + W10 테스트
//
// 커버:
//   W2보완-1: isMarkerJob — 'changes-filter' 는 마커
//   W2보완-2: isMarkerJob — 'markers-and-forbidden' 는 마커
//   W2보완-3: isCountableJob — changes-filter/markers-and-forbidden 는 카운트 제외
//   W10-1: renderLayout — '클라우드 오늘' 줄 등장 (폭 100)
//   W10-2: renderLayout — 쓴 건수/한도 · PR · PT · 잡 (폭 100)
//   W10-3: renderLayout — 동일 형태 (폭 140)
//   M1-1215-A 칸: 0건 · 2/8 · 8/8 · 9/8(빨강) · 한도 못 읽음(지난 값 / 모름)
//   M1-1215-A 값: 세는 잡 규칙 · 한도 응답 읽기 · 마지막 값 + extra

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  isMarkerJob,
  isCountableJob,
  renderLayout,
  renderCompact,
} from '../watch/ci-watch-render.mjs';
import * as render from '../watch/ci-watch-render.mjs';
import * as facts from '../watch/export-facts.mjs';
import { stripAnsi } from '../watch/text-width.mjs';

// ─── 공통 헬퍼 ───────────────────────────────────────────────────────────────

function makeLayoutData(overrides = {}) {
  const allJson = {
    at: new Date().toISOString(),
    ci_runners: [
      { name: 'Youngkyus-MacBook-Pro-M1',    status: 'online', busy: false },
      { name: 'curiocity-mac-light',         status: 'online', busy: false },
      { name: 'curiocity-mac-fork',          status: 'online', busy: false },
      { name: 'curiocity-mac-fork-light',    status: 'online', busy: false },
    ],
    ci: { data: { heavy: { in_progress: [] }, light: { in_progress: [] } } },
    hubs: {
      m0: { current: null }, m1: { current: null },
      m2: { current: null }, m3: { current: null }, r0: { current: null },
    },
    git_state: { ahead: 0, behind: 0, rebase_in_progress: false, needs_human: false },
  };
  return {
    allJson,
    runState: { heavy: { inProgress: [], queued: [] }, light: { inProgress: [], queued: [] } },
    cloudData:   { realCount: 18, quotaCount: 2, limit: 8, limitState: 'live', totalMin: 12, last3: [] },
    runnerAlerts: [],
    ciAlerts:    [],
    ciDimAlerts: [],
    timeStr:     '2026/11/26 15:15:00',
    fullMode:    false,
    todayStats:  null,
    cloudTodayCount: 3,
    cloudLimit:  8,
    lastCiByRepo: [],
    countdownSec: 30,
    hubReportStatus: {},
    hubPending:  {},
    spinnerFrame: 0,
    terminalWidth: 100,
    version:     '1.12',
    versionNote: '',
    poolWaitStats:        {},
    hubWaitStats:         {},
    todayMachineStats:    null,
    todayPoolMachineStats: null,
    machineRecentStats:   null,
    summaryPR:   null,
    summaryPT:   null,
    summaryJobs: null,
    cloudPR:     3,
    cloudPT:     4,
    ...overrides,
  };
}

// ─── W2보완-1~3: MARKER_JOBS 보완 ────────────────────────────────────────────

test('W2보완-1: isMarkerJob — changes-filter 는 마커', () => {
  assert.equal(isMarkerJob('changes-filter'), true);
});

test('W2보완-2: isMarkerJob — markers-and-forbidden 는 마커', () => {
  assert.equal(isMarkerJob('markers-and-forbidden'), true);
});

test('W2보완-3: isCountableJob — changes-filter/markers-and-forbidden 는 카운트 제외', () => {
  assert.equal(isCountableJob({ job: 'changes-filter', conclusion: 'success' }), false);
  assert.equal(isCountableJob({ job: 'markers-and-forbidden', conclusion: 'success' }), false);
});

// ─── W10-1: 클라우드 오늘 줄 등장 (폭 100) ───────────────────────────────────

test('W10-1: renderLayout — "클라우드 오늘" 줄 등장 (폭 100)', () => {
  const lines = renderLayout(makeLayoutData({ terminalWidth: 100 }));
  const text  = stripAnsi(lines.join('\n'));
  assert.ok(text.includes('클라우드 오늘'),
    `클라우드 오늘 줄 미등장\n...${text.slice(-600)}`);
});

// ─── W10-2 (M1-1215-A): 쓴 건수/한도 · PR · PT · 잡 (폭 100) ────────────────

test('W10-2 (M1-1215-A): renderLayout — PR 3 · PT 4 · 잡 18 · 2/8건 (폭 100)', () => {
  const lines = renderLayout(makeLayoutData({ terminalWidth: 100, cloudPR: 3, cloudPT: 4 }));
  const foundLine = lines.map(l => stripAnsi(l)).find(l => l.includes('클라우드 오늘'));
  assert.ok(foundLine, '클라우드 오늘 줄 없음');
  assert.ok(foundLine.includes('PR 3'),  `PR 3 없음: "${foundLine}"`);
  assert.ok(foundLine.includes('PT 4'),  `PT 4 없음: "${foundLine}"`);
  assert.ok(foundLine.includes('잡 18'), `잡 18 없음: "${foundLine}"`);
  assert.ok(foundLine.includes('2/8건'), `2/8건 없음: "${foundLine}"`);
});

// ─── W10-3: 동일 형태 폭 140 ─────────────────────────────────────────────────

test('W10-3: renderLayout — 클라우드 오늘 줄 등장 (폭 140)', () => {
  const lines = renderLayout(makeLayoutData({ terminalWidth: 140, cloudPR: 3, cloudPT: 4 }));
  const foundLine = lines.map(l => stripAnsi(l)).find(l => l.includes('클라우드 오늘'));
  assert.ok(foundLine, '클라우드 오늘 줄 없음 (폭 140)');
  assert.ok(foundLine.includes('PR 3') && foundLine.includes('PT 4') && foundLine.includes('잡 18'),
    `PR/PT/잡 없음 (폭 140): "${foundLine}"`);
});

// ─── M1-1215-A: 한도 칸 ─────────────────────────────────────────────────────

const OLD_WORDS = /넘김|zero-cloud|위반|지출 한도/;
const CELLS = [
  { name: '0건',                 used: 0, limit: 8,    state: 'live',    want: '0/8건',          red: false },
  { name: '한도 안 (2/8)',       used: 2, limit: 8,    state: 'live',    want: '2/8건',          red: false },
  { name: '한도와 같음 (8/8)',   used: 8, limit: 8,    state: 'live',    want: '8/8건',          red: false },
  { name: '한도 넘음 (9/8)',     used: 9, limit: 8,    state: 'live',    want: '9/8건 한도 넘음', red: true },
  { name: '못 읽음 · 지난 값',   used: 2, limit: 8,    state: 'last',    want: '2/8건(한도는 지난 값)', red: false },
  { name: '못 읽음 · 값 없음',   used: 9, limit: null, state: 'unknown', want: '9건(한도 모름)', red: false },
];

for (const c of CELLS) {
  test(`M1-1215-A 칸: ${c.name}`, () => {
    const data = makeLayoutData({
      cloudData: { realCount: c.used, quotaCount: c.used, limit: c.limit, limitState: c.state, totalMin: 0, last3: [] },
      cloudTodayCount: c.used, cloudLimit: c.limit,
    });
    for (const [label, lines] of [['renderLayout', renderLayout(data)], ['renderCompact', renderCompact(data)]]) {
      const plain = lines.map(l => stripAnsi(l));
      const i = plain.findIndex(l => /클라우드 오늘|cloud 잡 오늘/.test(l));
      assert.ok(i >= 0, `${label}: 클라우드 줄 없음`);
      assert.ok(plain[i].includes(c.want), `${label}: "${c.want}" 없음: "${plain[i]}"`);
      assert.equal(lines[i].includes('\x1b[31m'), c.red, `${label}: 빨강 여부: "${plain[i]}"`);
      assert.ok(!OLD_WORDS.test(plain.join('\n')), `${label}: 옛 문구가 남음: "${plain.find(l => OLD_WORDS.test(l))}"`);
    }
  });
}

test('M1-1215-A 건수: 한도에 세는 잡 = heavy-cloud · 건너뜀 제외 · 러너 받은 취소는 포함', () => {
  const recs = [
    { job: 'heavy-cloud', conclusion: 'success',   runner_name: 'GitHub Actions 1' },
    { job: 'heavy-cloud', conclusion: 'failure',   runner_name: 'GitHub Actions 2' },
    { job: 'heavy-cloud', conclusion: 'cancelled', runner_name: 'GitHub Actions 3' },
    { job: 'heavy-cloud', conclusion: 'cancelled', runner_name: null },
    { job: 'heavy-cloud', conclusion: 'skipped',   runner_name: null },
    { job: 'some-ubuntu-job', conclusion: 'success', runner_name: 'GitHub Actions 4' },
  ];
  assert.equal(recs.filter(r => render.isQuotaJob(r)).length, 3);
});

test('M1-1215-A 값: 응답 하나에서 rate 잔여와 CLOUD_DAILY_LIMIT 를 읽는다', () => {
  const out = 'HTTP/2.0 200 OK\r\nX-Ratelimit-Remaining: 4940\r\n\r\n#!/bin/bash\nCLOUD_DAILY_LIMIT=8\n';
  assert.deepEqual(facts.parseRouteResponse(out), { remaining: 4940, limit: 8 });
  assert.deepEqual(facts.parseRouteResponse('HTTP/2.0 404 Not Found\r\nX-Ratelimit-Remaining: 10\r\n\r\n{}'), { remaining: 10, limit: null });
});

test('M1-1215-A 값: 지금 읽음 = live · 못 읽으면 지난 값 · 아무것도 없으면 모름 · extra 더함', () => {
  const dir = mkdtempSync(join(tmpdir(), 'cloud-limit-'));
  try {
    const path = join(dir, 'sub', 'cloud-limit.json');
    const nowMs = Date.parse('2026-12-15T05:00:00Z');
    assert.deepEqual(facts.resolveCloudLimit({ path, nowMs, readOk: false, extra: 5 }), { limit: null, limitState: 'unknown' });
    facts.saveCloudLimit(8, { path, nowMs });
    assert.deepEqual(facts.resolveCloudLimit({ path, nowMs, readOk: true, extra: 0 }), { limit: 8, limitState: 'live' });
    assert.deepEqual(facts.resolveCloudLimit({ path, nowMs, readOk: true, extra: 5 }), { limit: 13, limitState: 'live' });
    assert.deepEqual(facts.resolveCloudLimit({ path, nowMs, readOk: false, extra: 0 }), { limit: 8, limitState: 'last' });
    assert.deepEqual(facts.resolveCloudLimit({ path, nowMs: nowMs + 25 * 3600_000, readOk: true, extra: 0 }), { limit: 8, limitState: 'last' });
    facts.saveCloudLimit(null, { path, nowMs }); // 못 읽은 값은 덮어쓰지 않는다
    assert.equal(facts.resolveCloudLimit({ path, nowMs, readOk: false, extra: 0 }).limit, 8);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
