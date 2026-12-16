// scripts/test/hub-runner-gh-watchdog.test.mjs · M0-1119-T — gh-runner-watchdog 단위 테스트.
//
// 커버리지 ([REQ] 1~4):
//   T1  judgeStuck — queued>0 & in_progress=0 & oldest_queued_min>=N → stuck.
//   T2  judgeStuck — in_progress 하나라도 있으면 stuck=false (job 보호).
//   T3  judgeStuck — queued=0 → stuck=false.
//   T4  judgeStuck — ciData=null → stuck=false (no-ci-data).
//   T5  runOnce — stuck 판정 시 execFn 호출 · lastRestartAt 기록 · jsonl 기록.
//   T6  runOnce — cooldown 30분 안이면 execFn 호출 안 함.
//   T7  runOnce — cooldown 지나고 여전히 stuck → consec++ → 재시도.
//   T8  runOnce — 2회 연속 실패 → max-failures · alert 기록 · 이후 execFn 호출 안 함.
//   T9  runOnce — execFn throw 시 consec++ · 2회 exec 실패 → alert.
//   T10 runOnce — stuck 아니면 execFn 호출 안 함 (job 보호 포함).
//   T11 runOnce — 재시작 성공(다음 회차 not stuck) → consec/alert 모두 reset.
//   T12 runOnce — 설정 runnerPaths 의 경로가 그대로 execFn 에 전달.
//   T13 withinCooldown — 경계값.
// M0-1119-U 추가 ([REQ] 1~3):
//   T14 runOnce — ci.partial=true → 재시작 통째 skip · exec 0.
//   T15 runOnce — repos_failed.length>0 → skip · exec 0.
//   T16 runOnce — ci.at 이 6분보다 오래됨 → skip · exec 0.
//   T17 runOnce — stop 직전 Runner.Worker alive → skip · exec 0.
//   T18 isDataIncomplete — ciData null · partial · repos_failed · stale · 정상 5경우.
// M1-1125-G 추가 (REQ1~4):
//   T20 DEFAULT_RUNNER_PATHS 에 fork-heavy · fork-light 포함.
//   T21 sleepGapMs>0 + kickstartFn → offline 러너 kickstart · online 러너 skip.
//   T22 sleepGapMs>0 · Runner.Worker alive → kickstart skip (busy 러너 보호).
//   T23 data-partial + GH offline (minOfflineTicks=1) + in_progress=0 + no Worker → partial-but-safe restart.
//   T24 data-partial + GH online → data-partial skip (기존 동작 유지).
// M0-1127-D 추가 (REQ2):
//   T25 checkLaunchdRegisteredFn → false → 모든 경로에서 skip(launchd-disabled) · exec/kickstart 0.
//   T26 이전 false → 이번 true → warn "등록됨" 1회 · 감시 재개(exec 호출).
// M2-1203-R 추가 (partial 오판·svc.sh 실패 수정):
//   T27 buildSvcCmd — cd runnerDir 포함 명령 반환.
//   T28 partialOfflineTicks — offline tick 1 → unstable skip; tick 2 → restart.
//   T29 consecutivePartialFailures 통상 경로 경유 후 리셋 안 됨 · backoff cooldown 증가.
//   T30 consecutivePartialFailures maxFailures → max-failures skip.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tmpdir } from 'node:os';
import { mkdtempSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

import {
  judgeStuck,
  runOnce,
  withinCooldown,
  isDataIncomplete,
  hasRunningWorker,
  buildSvcCmd,
  DEFAULT_STUCK_THRESHOLD_MIN,
  DEFAULT_COOLDOWN_MS,
  DEFAULT_STALE_CACHE_MS,
  DEFAULT_RUNNER_PATHS,
  DEFAULT_MIN_PARTIAL_OFFLINE_TICKS,
  _resetGhRunnerWatchdog,
  defaultCheckLaunchdRegistered,
} from '../lib/gh-runner-watchdog.mjs';

function makeCiData(overrides = {}) {
  return {
    heavy: {
      queued: 0,
      queued_prs: [],
      oldest_queued_min: null,
      oldest_queued_pr: null,
      in_progress: [],
    },
    light: {
      queued: 0,
      oldest_queued_min: null,
      oldest_queued_pr: null,
      in_progress: [],
    },
    ...overrides,
  };
}

function tmp() {
  return mkdtempSync(join(tmpdir(), 'gh-watchdog-'));
}

function withEnv() {
  const root = tmp();
  const stateFile = join(root, '.cache', 'gh-runner-watchdog-state.json');
  const execCalls = [];
  const execFn = async (svc, timeout) => { execCalls.push({ svc, timeout }); };
  const records = [];
  const recordFn = (rec) => { records.push(rec); };
  const runnerPaths = { 'mac-heavy': '/svc-heavy', 'mac-light': '/svc-light' };
  // M0-1119-U: 기본은 "worker 없음" — 실 pgrep 호출 방지 (test 머신에 actions-runner 가 있어도 안전).
  const workerCheckFn = async () => false;
  return { root, stateFile, execCalls, execFn, records, recordFn, runnerPaths, workerCheckFn };
}

test('T1: judgeStuck — queued>0 · in_progress=0 · oldest>=N → stuck', () => {
  const ci = makeCiData({
    heavy: { queued: 3, oldest_queued_min: 12, oldest_queued_pr: '#401', in_progress: [] },
  });
  const r = judgeStuck(ci, 'mac-heavy');
  assert.equal(r.stuck, true);
  assert.equal(r.queued, 3);
  assert.equal(r.oldest_queued_min, 12);
});

test('T2: judgeStuck — in_progress 하나라도 있으면 not stuck (job 보호)', () => {
  const ci = makeCiData({
    heavy: { queued: 3, oldest_queued_min: 12, in_progress: [{ job: 'x' }] },
  });
  const r = judgeStuck(ci, 'mac-heavy');
  assert.equal(r.stuck, false);
  assert.equal(r.reason, 'job-running');
});

test('T3: judgeStuck — queued=0 → not stuck', () => {
  const ci = makeCiData({
    heavy: { queued: 0, oldest_queued_min: null, in_progress: [] },
  });
  const r = judgeStuck(ci, 'mac-heavy');
  assert.equal(r.stuck, false);
  assert.equal(r.reason, 'no-queue');
});

test('T4: judgeStuck — ciData null → not stuck', () => {
  const r = judgeStuck(null, 'mac-heavy');
  assert.equal(r.stuck, false);
  assert.equal(r.reason, 'no-ci-data');
});

test('T4b: judgeStuck — oldest_queued_min < threshold → not stuck', () => {
  const ci = makeCiData({
    heavy: { queued: 2, oldest_queued_min: 4, in_progress: [] },
  });
  const r = judgeStuck(ci, 'mac-heavy', { thresholdMin: 8 });
  assert.equal(r.stuck, false);
  assert.equal(r.reason, 'below-threshold');
});

test('T5: runOnce — stuck 판정시 execFn 호출 + jsonl 기록 + state 기록', async () => {
  _resetGhRunnerWatchdog();
  const env = withEnv();
  const ciData = makeCiData({
    heavy: { queued: 3, oldest_queued_min: 20, oldest_queued_pr: 'repo:#1', in_progress: [] },
  });
  const now = 1_000_000;
  const res = await runOnce({
    device: 'imac',
    ciData,
    repoRoot: env.root,
    runnerPaths: env.runnerPaths,
    stateFile: env.stateFile,
    execFn: env.execFn,
    workerCheckFn: env.workerCheckFn,
    recordFn: env.recordFn,
    now,
  });
  assert.equal(env.execCalls.length, 1);
  assert.equal(env.execCalls[0].svc, '/svc-heavy');
  assert.equal(env.records.length, 1);
  assert.match(env.records[0].reason, /queued=3/);
  assert.equal(env.records[0].result.ok, true);
  const state = JSON.parse(readFileSync(env.stateFile, 'utf8'));
  assert.equal(state.lastRestartAt['mac-heavy'], now);
  assert.equal(state.pendingVerification['mac-heavy'], true);
  assert.equal(res.actions.find((a) => a.kind === 'mac-heavy').action, 'restart');
});

test('T6: runOnce — cooldown 30분 안이면 execFn 호출 안 함', async () => {
  _resetGhRunnerWatchdog();
  const env = withEnv();
  const ciData = makeCiData({
    heavy: { queued: 3, oldest_queued_min: 20, in_progress: [] },
  });
  // First restart at t=1_000_000.
  const t0 = 1_000_000;
  await runOnce({ device: 'imac', ciData, repoRoot: env.root, runnerPaths: env.runnerPaths, stateFile: env.stateFile, execFn: env.execFn, workerCheckFn: env.workerCheckFn, recordFn: env.recordFn, now: t0 });
  assert.equal(env.execCalls.length, 1);
  // Second invocation within 30m — must skip.
  const t1 = t0 + 10 * 60_000;
  const res = await runOnce({ device: 'imac', ciData, repoRoot: env.root, runnerPaths: env.runnerPaths, stateFile: env.stateFile, execFn: env.execFn, workerCheckFn: env.workerCheckFn, recordFn: env.recordFn, now: t1 });
  assert.equal(env.execCalls.length, 1, 'cooldown blocked a second exec');
  const heavy = res.actions.find((a) => a.kind === 'mac-heavy');
  assert.equal(heavy.action, 'skip');
  assert.equal(heavy.reason, 'cooldown');
});

test('T7: runOnce — cooldown 지나고 stuck 여전 → consec=1 · 재시도', async () => {
  _resetGhRunnerWatchdog();
  const env = withEnv();
  const ciData = makeCiData({
    heavy: { queued: 3, oldest_queued_min: 20, in_progress: [] },
  });
  const t0 = 1_000_000;
  await runOnce({ device: 'imac', ciData, repoRoot: env.root, runnerPaths: env.runnerPaths, stateFile: env.stateFile, execFn: env.execFn, workerCheckFn: env.workerCheckFn, recordFn: env.recordFn, now: t0 });
  const t1 = t0 + DEFAULT_COOLDOWN_MS + 1;
  await runOnce({ device: 'imac', ciData, repoRoot: env.root, runnerPaths: env.runnerPaths, stateFile: env.stateFile, execFn: env.execFn, workerCheckFn: env.workerCheckFn, recordFn: env.recordFn, now: t1 });
  assert.equal(env.execCalls.length, 2, '2 restart attempts across cooldowns');
  const state = JSON.parse(readFileSync(env.stateFile, 'utf8'));
  assert.equal(state.consecutiveFailures['mac-heavy'], 1);
});

test('T8: runOnce — 2회 연속 실패 → max-failures · alert · 이후 exec 호출 안 함', async () => {
  _resetGhRunnerWatchdog();
  const env = withEnv();
  const ciData = makeCiData({
    heavy: { queued: 3, oldest_queued_min: 20, oldest_queued_pr: 'repo:#1', in_progress: [] },
  });
  const t0 = 1_000_000;
  await runOnce({ device: 'imac', ciData, repoRoot: env.root, runnerPaths: env.runnerPaths, stateFile: env.stateFile, execFn: env.execFn, workerCheckFn: env.workerCheckFn, recordFn: env.recordFn, now: t0 });
  const t1 = t0 + DEFAULT_COOLDOWN_MS + 1;
  await runOnce({ device: 'imac', ciData, repoRoot: env.root, runnerPaths: env.runnerPaths, stateFile: env.stateFile, execFn: env.execFn, workerCheckFn: env.workerCheckFn, recordFn: env.recordFn, now: t1 });
  const t2 = t1 + DEFAULT_COOLDOWN_MS + 1;
  const res = await runOnce({ device: 'imac', ciData, repoRoot: env.root, runnerPaths: env.runnerPaths, stateFile: env.stateFile, execFn: env.execFn, workerCheckFn: env.workerCheckFn, recordFn: env.recordFn, now: t2 });
  // After 2 consecutive failures (first restart didn't fix, second didn't either),
  // the third tick (cooldown elapsed) must NOT exec.
  assert.equal(env.execCalls.length, 2, 'third attempt blocked by max-failures');
  const state = JSON.parse(readFileSync(env.stateFile, 'utf8'));
  assert.equal(state.alerted['mac-heavy'], true);
  assert.ok(state.alert, 'alert set in state');
  assert.equal(state.alert.kind, 'mac-heavy');
  assert.ok(res.alert, 'alert present in result');
  const heavy = res.actions.find((a) => a.kind === 'mac-heavy');
  assert.equal(heavy.action, 'skip');
  assert.equal(heavy.reason, 'max-failures');
});

test('T9: runOnce — execFn throw 시 consec 증가 · 2회 exec 실패 → alert', async () => {
  _resetGhRunnerWatchdog();
  const env = withEnv();
  const ciData = makeCiData({
    heavy: { queued: 3, oldest_queued_min: 20, in_progress: [] },
  });
  let calls = 0;
  const failingExec = async () => { calls++; throw new Error('svc.sh not found'); };
  const t0 = 1_000_000;
  await runOnce({ device: 'imac', ciData, repoRoot: env.root, runnerPaths: env.runnerPaths, stateFile: env.stateFile, execFn: failingExec, workerCheckFn: env.workerCheckFn, recordFn: env.recordFn, now: t0 });
  const t1 = t0 + DEFAULT_COOLDOWN_MS + 1;
  const res = await runOnce({ device: 'imac', ciData, repoRoot: env.root, runnerPaths: env.runnerPaths, stateFile: env.stateFile, execFn: failingExec, workerCheckFn: env.workerCheckFn, recordFn: env.recordFn, now: t1 });
  assert.equal(calls, 2, '2 exec attempts');
  const state = JSON.parse(readFileSync(env.stateFile, 'utf8'));
  assert.equal(state.consecutiveFailures['mac-heavy'], 2);
  assert.equal(state.alerted['mac-heavy'], true);
  assert.ok(res.alert);
  assert.match(res.alert.reason, /exec failed/i);
});

test('T10: runOnce — stuck 아니면 execFn 호출 안 함 (in_progress 보호)', async () => {
  _resetGhRunnerWatchdog();
  const env = withEnv();
  // Scenario: queued=3 but one job already running on the runner → safe, don't restart.
  const ciData = makeCiData({
    heavy: { queued: 3, oldest_queued_min: 20, in_progress: [{ job: 'x' }] },
  });
  const t0 = 1_000_000;
  const res = await runOnce({ device: 'imac', ciData, repoRoot: env.root, runnerPaths: env.runnerPaths, stateFile: env.stateFile, execFn: env.execFn, workerCheckFn: env.workerCheckFn, recordFn: env.recordFn, now: t0 });
  assert.equal(env.execCalls.length, 0, 'job-running protection');
  const heavy = res.actions.find((a) => a.kind === 'mac-heavy');
  assert.equal(heavy.action, 'skip');
  assert.equal(heavy.reason, 'job-running');
});

test('T11: runOnce — 재시작 후 다음 회차 not stuck → consec/alerted/alert reset', async () => {
  _resetGhRunnerWatchdog();
  const env = withEnv();
  const stuckCi = makeCiData({
    heavy: { queued: 3, oldest_queued_min: 20, in_progress: [] },
  });
  // Force 2 failures to get into alerted state.
  let t = 1_000_000;
  await runOnce({ device: 'imac', ciData: stuckCi, repoRoot: env.root, runnerPaths: env.runnerPaths, stateFile: env.stateFile, execFn: env.execFn, workerCheckFn: env.workerCheckFn, recordFn: env.recordFn, now: t });
  t += DEFAULT_COOLDOWN_MS + 1;
  await runOnce({ device: 'imac', ciData: stuckCi, repoRoot: env.root, runnerPaths: env.runnerPaths, stateFile: env.stateFile, execFn: env.execFn, workerCheckFn: env.workerCheckFn, recordFn: env.recordFn, now: t });
  t += DEFAULT_COOLDOWN_MS + 1;
  await runOnce({ device: 'imac', ciData: stuckCi, repoRoot: env.root, runnerPaths: env.runnerPaths, stateFile: env.stateFile, execFn: env.execFn, workerCheckFn: env.workerCheckFn, recordFn: env.recordFn, now: t });
  let state = JSON.parse(readFileSync(env.stateFile, 'utf8'));
  assert.equal(state.alerted['mac-heavy'], true);
  // Recovery: not stuck next tick.
  const okCi = makeCiData({
    heavy: { queued: 0, oldest_queued_min: null, in_progress: [{ job: 'x' }] },
  });
  t += 60_000;
  const res = await runOnce({ device: 'imac', ciData: okCi, repoRoot: env.root, runnerPaths: env.runnerPaths, stateFile: env.stateFile, execFn: env.execFn, workerCheckFn: env.workerCheckFn, recordFn: env.recordFn, now: t });
  state = JSON.parse(readFileSync(env.stateFile, 'utf8'));
  assert.equal(state.consecutiveFailures['mac-heavy'], 0);
  assert.equal(state.alerted['mac-heavy'], false);
  assert.equal(state.alert, null);
  assert.equal(res.alert, null);
});

test('T12: runOnce — runnerPaths 가 execFn 에 그대로 전달', async () => {
  _resetGhRunnerWatchdog();
  const env = withEnv();
  const ciData = makeCiData({
    light: { queued: 2, oldest_queued_min: 15, oldest_queued_pr: 'repo:#5', in_progress: [] },
  });
  const paths = { 'mac-light': '/custom/path/svc.sh' };
  const res = await runOnce({ device: 'imac', ciData, repoRoot: env.root, runnerPaths: paths, stateFile: env.stateFile, execFn: env.execFn, workerCheckFn: env.workerCheckFn, recordFn: env.recordFn, now: 1_000_000 });
  assert.equal(env.execCalls.length, 1);
  assert.equal(env.execCalls[0].svc, '/custom/path/svc.sh');
  const light = res.actions.find((a) => a.kind === 'mac-light');
  assert.equal(light.action, 'restart');
});

test('T13: withinCooldown — 경계 테스트', () => {
  const state = { lastRestartAt: { 'mac-heavy': 1000 } };
  assert.equal(withinCooldown(state, 'mac-heavy', 1000, 500), true);
  assert.equal(withinCooldown(state, 'mac-heavy', 1499, 500), true);
  assert.equal(withinCooldown(state, 'mac-heavy', 1500, 500), false);
  assert.equal(withinCooldown(state, 'mac-light', 10_000, 500), false);  // 기록 없음
});

// ---- M0-1119-U: 실행 중 job 을 죽일 수 있는 경로 봉쇄 ----

test('T14: runOnce — ci.partial=true → 재시작 skip · exec 0', async () => {
  _resetGhRunnerWatchdog();
  const env = withEnv();
  const ciData = {
    ...makeCiData({ heavy: { queued: 3, oldest_queued_min: 20, oldest_queued_pr: 'repo:#1', in_progress: [] } }),
    partial: true,
  };
  const res = await runOnce({
    device: 'imac',
    ciData, repoRoot: env.root, runnerPaths: env.runnerPaths,
    stateFile: env.stateFile, execFn: env.execFn,
    workerCheckFn: env.workerCheckFn, recordFn: env.recordFn,
    now: 1_000_000,
  });
  assert.equal(env.execCalls.length, 0, 'partial 이면 exec 금지');
  const heavy = res.actions.find((a) => a.kind === 'mac-heavy');
  const light = res.actions.find((a) => a.kind === 'mac-light');
  assert.equal(heavy.action, 'skip');
  assert.equal(heavy.reason, 'data-partial');
  assert.equal(light.reason, 'data-partial');
});

test('T15: runOnce — repos_failed 하나라도 있으면 skip · exec 0', async () => {
  _resetGhRunnerWatchdog();
  const env = withEnv();
  const ciData = {
    ...makeCiData({ heavy: { queued: 3, oldest_queued_min: 20, in_progress: [] } }),
    repos_failed: [{ repo: 'storeport', error: '500 rate limit' }],
  };
  const res = await runOnce({
    device: 'imac',
    ciData, repoRoot: env.root, runnerPaths: env.runnerPaths,
    stateFile: env.stateFile, execFn: env.execFn,
    workerCheckFn: env.workerCheckFn, recordFn: env.recordFn,
    now: 1_000_000,
  });
  assert.equal(env.execCalls.length, 0, 'repos_failed 이면 exec 금지');
  const heavy = res.actions.find((a) => a.kind === 'mac-heavy');
  assert.equal(heavy.reason, 'data-repos-failed');
});

test('T16: runOnce — ci.at 이 6분보다 오래됨 → skip · exec 0', async () => {
  _resetGhRunnerWatchdog();
  const env = withEnv();
  const now = Date.parse('2026-11-19T10:00:00Z');
  const atOld = new Date(now - (DEFAULT_STALE_CACHE_MS + 1_000)).toISOString();  // 6분 1초 전
  const ciData = {
    ...makeCiData({ heavy: { queued: 3, oldest_queued_min: 20, in_progress: [] } }),
    at: atOld,
  };
  const res = await runOnce({
    device: 'imac',
    ciData, repoRoot: env.root, runnerPaths: env.runnerPaths,
    stateFile: env.stateFile, execFn: env.execFn,
    workerCheckFn: env.workerCheckFn, recordFn: env.recordFn,
    now,
  });
  assert.equal(env.execCalls.length, 0, 'stale cache 이면 exec 금지');
  const heavy = res.actions.find((a) => a.kind === 'mac-heavy');
  assert.equal(heavy.reason, 'data-stale');

  // 6분 안쪽이면 다시 통과.
  _resetGhRunnerWatchdog();
  const env2 = withEnv();
  const atFresh = new Date(now - (DEFAULT_STALE_CACHE_MS - 1_000)).toISOString();  // 5분 59초 전
  const ciData2 = {
    ...makeCiData({ heavy: { queued: 3, oldest_queued_min: 20, in_progress: [] } }),
    at: atFresh,
  };
  await runOnce({
    device: 'imac',
    ciData: ciData2, repoRoot: env2.root, runnerPaths: env2.runnerPaths,
    stateFile: env2.stateFile, execFn: env2.execFn,
    workerCheckFn: env2.workerCheckFn, recordFn: env2.recordFn,
    now,
  });
  assert.equal(env2.execCalls.length, 1, 'fresh cache 이면 exec 통과');
});

test('T17: runOnce — stop 직전 Runner.Worker alive → skip · exec 0 · 기록 없음', async () => {
  _resetGhRunnerWatchdog();
  const env = withEnv();
  const ciData = makeCiData({
    heavy: { queued: 3, oldest_queued_min: 20, oldest_queued_pr: 'repo:#1', in_progress: [] },
  });
  // ci-health 는 "stuck" 이라고 보고하지만, 실제로 Mac 에서 Runner.Worker 가 돌고 있는 상황.
  // 셸 주입 방지 확인: workerCheckFn 은 runnerDir 을 인자로 받는다 (셸 아님).
  const workerCalls = [];
  const workerCheckFn = async (runnerDir) => {
    workerCalls.push(runnerDir);
    return true;
  };
  const res = await runOnce({
    device: 'imac',
    ciData, repoRoot: env.root, runnerPaths: env.runnerPaths,
    stateFile: env.stateFile, execFn: env.execFn,
    workerCheckFn, recordFn: env.recordFn,
    now: 1_000_000,
  });
  assert.equal(env.execCalls.length, 0, 'worker 살아있으면 exec 금지');
  assert.ok(workerCalls.length >= 1, 'workerCheckFn 이 호출되었다');
  // runnerDir = dirname('/svc-heavy') = '/'
  assert.equal(workerCalls[0], '/');
  const heavy = res.actions.find((a) => a.kind === 'mac-heavy');
  assert.equal(heavy.action, 'skip');
  assert.equal(heavy.reason, 'worker-running');
  // 재시작 안 했으니 lastRestartAt 도 없다.
  const state = JSON.parse(readFileSync(env.stateFile, 'utf8'));
  assert.equal(state.lastRestartAt['mac-heavy'], undefined);
});

test('T18: isDataIncomplete — null/partial/repos_failed/stale/정상 5경우', () => {
  const now = Date.parse('2026-11-19T10:00:00Z');
  assert.equal(isDataIncomplete(null, now).incomplete, true);
  assert.equal(isDataIncomplete(null, now).reason, 'no-ci-data');

  assert.equal(isDataIncomplete({ partial: true, at: new Date(now).toISOString() }, now).reason, 'data-partial');

  assert.equal(
    isDataIncomplete({ repos_failed: [{ repo: 'x', error: 'e' }], at: new Date(now).toISOString() }, now).reason,
    'data-repos-failed',
  );

  const stale = new Date(now - (DEFAULT_STALE_CACHE_MS + 1)).toISOString();
  assert.equal(isDataIncomplete({ at: stale }, now).reason, 'data-stale');

  const fresh = new Date(now - 60_000).toISOString();
  assert.equal(isDataIncomplete({ at: fresh, repos_failed: [] }, now).incomplete, false);
});

test('T19: hasRunningWorker — workerCheckFn 가 throw 하면 "있음" 으로 판정 (안전측)', async () => {
  const bombCheck = async () => { throw new Error('pgrep missing'); };
  const result = await hasRunningWorker('/path/to/svc.sh', { workerCheckFn: bombCheck });
  assert.equal(result, true, '예외 시 재시작 봉쇄');
});

// ---- M1-1125-G: fork 러너 + sleep-wake + partial-but-safe ----

test('T20: DEFAULT_RUNNER_PATHS 에 fork-heavy · fork-light 포함 (storeport 2대 유지)', () => {
  assert.ok('mac-heavy' in DEFAULT_RUNNER_PATHS, 'mac-heavy 존재');
  assert.ok('mac-light' in DEFAULT_RUNNER_PATHS, 'mac-light 존재');
  assert.ok('fork-heavy' in DEFAULT_RUNNER_PATHS, 'fork-heavy 추가됨');
  assert.ok('fork-light' in DEFAULT_RUNNER_PATHS, 'fork-light 추가됨');
  // M1-1217-F: iMac ci-box 폴더 (setup.sh _runner_dir 규칙).
  assert.ok(DEFAULT_RUNNER_PATHS['fork-heavy'].includes('actions-runner-ci-box-fork-heavy'), 'fork-heavy 경로 확인');
  assert.ok(DEFAULT_RUNNER_PATHS['fork-light'].includes('actions-runner-ci-box-fork-light'), 'fork-light 경로 확인');
});

test('T21: sleepGapMs>0 + kickstartFn → offline 러너 kickstart · online 러너 skip', async () => {
  _resetGhRunnerWatchdog();
  const root = mkdtempSync(join(tmpdir(), 'gh-watchdog-'));
  const stateFile = join(root, '.cache', 'gh-runner-watchdog-state.json');
  const kickCalls = [];
  const kickstartFn = async (label, uid) => { kickCalls.push({ label, uid }); };
  const execCalls = [];
  const execFn = async (svc) => { execCalls.push(svc); };
  const workerCheckFn = async () => false;

  const runnerPaths = { 'mac-heavy': '/svc-heavy', 'mac-light': '/svc-light' };
  const runnerLabels = { 'mac-heavy': 'label-heavy', 'mac-light': 'label-light' };
  const runnerGhNames = {
    'mac-heavy': { repo: 'org/repo1', name: 'runner-heavy' },
    'mac-light': { repo: 'org/repo1', name: 'runner-light' },
  };
  // heavy → offline, light → online
  const fetchRunnerStatusesFn = async (repo) => [
    { name: 'runner-heavy', status: 'offline', busy: false },
    { name: 'runner-light', status: 'online', busy: false },
  ];

  const ciData = makeCiData();
  ciData.at = new Date(1_000_000).toISOString();

  const res = await runOnce({
    device: 'imac',
    ciData,
    repoRoot: root,
    runnerPaths,
    runnerLabels,
    runnerGhNames,
    sleepGapMs: 60_000,  // sleep detected
    stateFile,
    execFn,
    kickstartFn,
    fetchRunnerStatusesFn,
    workerCheckFn,
    recordFn: () => {},
    now: 1_000_000,
  });

  assert.equal(kickCalls.length, 1, 'offline 러너만 kickstart');
  assert.equal(kickCalls[0].label, 'label-heavy');
  assert.equal(execCalls.length, 0, 'sleep-wake 경로에서는 execFn 미호출');

  const wakeActions = res.actions.filter((a) => a.event === 'wake');
  const kicked = wakeActions.find((a) => a.kind === 'mac-heavy' && a.action === 'kickstart');
  const skipped = wakeActions.find((a) => a.kind === 'mac-light' && a.action === 'skip');
  assert.ok(kicked, 'heavy kickstart action');
  assert.ok(skipped, 'light skip action (online)');
  assert.equal(skipped.reason, 'wake-online');
});

test('T22: sleepGapMs>0 · Runner.Worker alive → kickstart skip (busy 러너 보호)', async () => {
  _resetGhRunnerWatchdog();
  const root = mkdtempSync(join(tmpdir(), 'gh-watchdog-'));
  const stateFile = join(root, '.cache', 'gh-runner-watchdog-state.json');
  const kickCalls = [];
  const kickstartFn = async (label) => { kickCalls.push(label); };
  // heavy: offline on GH but Runner.Worker alive locally
  const workerCheckFn = async (runnerDir) => runnerDir.includes('heavy');  // heavy has worker
  const fetchRunnerStatusesFn = async () => [
    { name: 'runner-heavy', status: 'offline', busy: false },
  ];

  const runnerPaths = { 'mac-heavy': '/heavy/svc.sh' };
  const runnerLabels = { 'mac-heavy': 'label-heavy' };
  const runnerGhNames = { 'mac-heavy': { repo: 'org/repo', name: 'runner-heavy' } };
  const ciData = makeCiData();
  ciData.at = new Date(1_000_000).toISOString();

  const res = await runOnce({
    device: 'imac',
    ciData,
    repoRoot: root,
    runnerPaths,
    runnerLabels,
    runnerGhNames,
    sleepGapMs: 90_000,
    stateFile,
    execFn: async () => {},
    kickstartFn,
    fetchRunnerStatusesFn,
    workerCheckFn,
    recordFn: () => {},
    now: 1_000_000,
  });

  assert.equal(kickCalls.length, 0, 'Runner.Worker alive → kickstart 금지');
  const wakeAction = res.actions.find((a) => a.event === 'wake' && a.kind === 'mac-heavy');
  assert.ok(wakeAction, 'wake action 존재');
  assert.equal(wakeAction.action, 'skip');
  assert.equal(wakeAction.reason, 'wake-worker-running');
});

test('T23: data-partial + GH offline (minOfflineTicks=1) + in_progress=0 + no Worker → partial-but-safe restart', async () => {
  _resetGhRunnerWatchdog();
  const root = mkdtempSync(join(tmpdir(), 'gh-watchdog-'));
  const stateFile = join(root, '.cache', 'gh-runner-watchdog-state.json');
  const execCalls = [];
  const execFn = async (svc) => { execCalls.push(svc); };
  const workerCheckFn = async () => false;
  // GH says offline for heavy
  const fetchRunnerStatusesFn = async () => [
    { name: 'runner-heavy', status: 'offline', busy: false },
    { name: 'runner-light', status: 'online', busy: false },
  ];

  const runnerPaths = { 'mac-heavy': '/svc-heavy', 'mac-light': '/svc-light' };
  const runnerGhNames = {
    'mac-heavy': { repo: 'org/repo', name: 'runner-heavy' },
    'mac-light': { repo: 'org/repo', name: 'runner-light' },
  };
  const ciData = {
    ...makeCiData({
      heavy: { queued: 2, oldest_queued_min: 20, in_progress: [] },
    }),
    partial: true,
  };

  const res = await runOnce({
    device: 'imac',
    ciData,
    repoRoot: root,
    runnerPaths,
    runnerGhNames,
    stateFile,
    execFn,
    fetchRunnerStatusesFn,
    workerCheckFn,
    recordFn: () => {},
    minOfflineTicks: 1,  // M2-1203-R: bypass stability check for this test
    now: 1_000_000,
  });

  assert.equal(execCalls.length, 1, 'partial-but-safe: offline + no worker → restart');
  assert.equal(execCalls[0], '/svc-heavy');
  const heavyAction = res.actions.find((a) => a.kind === 'mac-heavy');
  assert.equal(heavyAction.action, 'restart');
  assert.equal(heavyAction.reason, 'partial-but-safe');
  // light: GH online → skip with data-partial
  const lightAction = res.actions.find((a) => a.kind === 'mac-light');
  assert.equal(lightAction.action, 'skip');
  assert.equal(lightAction.reason, 'data-partial');
});

test('T24: data-partial · fetchRunnerStatusesFn 미주입 → 기존 동작(전체 skip) 유지', async () => {
  _resetGhRunnerWatchdog();
  const root = mkdtempSync(join(tmpdir(), 'gh-watchdog-'));
  const stateFile = join(root, '.cache', 'gh-runner-watchdog-state.json');
  const execCalls = [];
  const execFn = async (svc) => { execCalls.push(svc); };

  const runnerPaths = { 'mac-heavy': '/svc-heavy', 'mac-light': '/svc-light' };
  const ciData = {
    ...makeCiData({
      heavy: { queued: 2, oldest_queued_min: 20, in_progress: [] },
    }),
    partial: true,
  };

  // fetchRunnerStatusesFn 미전달 → 기존 skip-all 동작
  const res = await runOnce({
    device: 'imac',
    ciData,
    repoRoot: root,
    runnerPaths,
    stateFile,
    execFn,
    workerCheckFn: async () => false,
    recordFn: () => {},
    now: 1_000_000,
  });

  assert.equal(execCalls.length, 0, 'fetchRunnerStatusesFn 없으면 exec 금지');
  for (const a of res.actions) {
    assert.equal(a.action, 'skip');
    assert.equal(a.reason, 'data-partial');
  }
});

// M0-1127-D: launchd 등록 여부 체크 (꺼진 맥북 러너 조용히 건너뜀)
test('T25: checkLaunchdRegisteredFn → false → 모든 경로에서 skip(launchd-disabled) · exec 0', async () => {
  _resetGhRunnerWatchdog();
  const root = tmp();
  const stateFile = join(root, '.cache', 'st.json');
  const execCalls = [];
  const kicked = [];
  const ciData = makeCiData({
    partial: true,
    heavy: { queued: 2, oldest_queued_min: 20, in_progress: [] },
    light: { queued: 0, in_progress: [] },
  });
  const res = await runOnce({
    device: 'imac',
    ciData,
    repoRoot: root,
    stateFile,
    runnerPaths: { 'mac-heavy': '/svc-heavy', 'mac-light': '/svc-light' },
    runnerLabels: { 'mac-heavy': 'label-heavy', 'mac-light': 'label-light' },
    runnerGhNames: {
      'mac-heavy': { repo: 'org/r', name: 'rn-heavy' },
      'mac-light': { repo: 'org/r', name: 'rn-light' },
    },
    checkLaunchdRegisteredFn: async () => false,
    fetchRunnerStatusesFn: async () => [
      { name: 'rn-heavy', status: 'offline', busy: false },
      { name: 'rn-light', status: 'offline', busy: false },
    ],
    execFn: async (svc) => { execCalls.push(svc); },
    kickstartFn: async (lbl) => { kicked.push(lbl); },
    workerCheckFn: async () => false,
    recordFn: () => {},
    now: 1_000_000,
  });
  assert.equal(execCalls.length, 0, 'exec 호출 없어야 함');
  assert.equal(kicked.length, 0, 'kickstart 호출 없어야 함');
  for (const a of res.actions) {
    assert.equal(a.action, 'skip');
    assert.equal(a.reason, 'launchd-disabled');
  }
});

test('T26: 이전 false → 이번 true → warn "등록됨" 1회 · 감시 재개(exec 호출)', async () => {
  _resetGhRunnerWatchdog();
  const root = tmp();
  const stateFile = join(root, '.cache', 'st.json');
  const execCalls = [];
  const warns = [];
  const ciData = makeCiData({
    heavy: { queued: 2, oldest_queued_min: 20, in_progress: [] },
    light: { queued: 0, in_progress: [] },
  });

  // 1st tick: not registered → skip, log "미등록"
  await runOnce({
    device: 'imac',
    ciData,
    repoRoot: root,
    stateFile,
    runnerPaths: { 'mac-heavy': '/svc-heavy' },
    runnerLabels: { 'mac-heavy': 'label-heavy' },
    checkLaunchdRegisteredFn: async () => false,
    execFn: async (svc) => { execCalls.push(svc); },
    workerCheckFn: async () => false,
    recordFn: () => {},
    warn: (m) => { warns.push(m); },
    now: 1_000_000,
  });
  assert.equal(execCalls.length, 0);
  assert.ok(warns.some((w) => w.includes('미등록')), '첫 tick 미등록 로그 필요');

  const warnsBefore = warns.length;

  // 2nd tick (same stateFile): now registered
  await runOnce({
    device: 'imac',
    ciData,
    repoRoot: root,
    stateFile,
    runnerPaths: { 'mac-heavy': '/svc-heavy' },
    runnerLabels: { 'mac-heavy': 'label-heavy' },
    checkLaunchdRegisteredFn: async () => true,
    execFn: async (svc) => { execCalls.push(svc); },
    workerCheckFn: async () => false,
    recordFn: () => {},
    warn: (m) => { warns.push(m); },
    now: 2_000_000,
  });
  assert.ok(warns.slice(warnsBefore).some((w) => w.includes('등록됨')), '재개 로그 필요');
  assert.equal(execCalls.length, 1, '감시 재개 → exec 호출');
});

// M2-1203-R: T27~T30 — svc.sh cd 수정 · partialOfflineTicks · consecutivePartialFailures

test('T27: buildSvcCmd — cd runnerDir 포함 명령 반환', () => {
  const cmd = buildSvcCmd('/home/user/actions-runner');
  assert.ok(cmd.includes('cd "/home/user/actions-runner"'), 'cd to runner dir');
  assert.ok(cmd.includes('./svc.sh stop'), 'stop included');
  assert.ok(cmd.includes('./svc.sh start'), 'start included');
});

test('T28: partialOfflineTicks — offline tick 1 → unstable skip; tick 2 → restart', async () => {
  _resetGhRunnerWatchdog();
  const root = mkdtempSync(join(tmpdir(), 'gh-watchdog-'));
  const stateFile = join(root, '.cache', 'st.json');
  const execCalls = [];
  const common = {
    ciData: { partial: true, heavy: { queued: 0, in_progress: [] }, light: { queued: 0, in_progress: [] } },
    repoRoot: root,
    stateFile,
    runnerPaths: { 'mac-heavy': '/svc-h' },
    runnerGhNames: { 'mac-heavy': { repo: 'org/r', name: 'rn-h' } },
    fetchRunnerStatusesFn: async () => [{ name: 'rn-h', status: 'offline', busy: false }],
    execFn: async (svc) => { execCalls.push(svc); },
    workerCheckFn: async () => false,
    recordFn: () => {},
    // default minOfflineTicks = DEFAULT_MIN_PARTIAL_OFFLINE_TICKS (2)
  };

  // Tick 1: offline → unstable (ticks=1 < 2)
  const r1 = await runOnce({ device: 'imac', ...common, now: 1_000_000 });
  assert.equal(execCalls.length, 0, 'tick 1: unstable → no restart');
  const a1 = r1.actions.find((a) => a.kind === 'mac-heavy');
  assert.equal(a1.action, 'skip');
  assert.equal(a1.reason, 'partial-offline-unstable');
  assert.equal(a1.offline_ticks, 1);

  // Tick 2: offline again (same stateFile) → stable → restart
  const r2 = await runOnce({ device: 'imac', ...common, now: 1_060_000 });
  assert.equal(execCalls.length, 1, 'tick 2: stable offline → restart');
  const a2 = r2.actions.find((a) => a.kind === 'mac-heavy');
  assert.equal(a2.action, 'restart');
  assert.equal(a2.reason, 'partial-but-safe');
});

test('T29: consecutivePartialFailures — 통상 경로 경유 후 리셋 안 됨 · 2번째 시도 backoff cooldown', async () => {
  _resetGhRunnerWatchdog();
  const root = mkdtempSync(join(tmpdir(), 'gh-watchdog-'));
  const stateFile = join(root, '.cache', 'st.json');
  const execCalls = [];
  const errors = [];
  const partialOpts = {
    ciData: { partial: true, heavy: { queued: 0, in_progress: [] }, light: { queued: 0, in_progress: [] } },
    repoRoot: root,
    stateFile,
    runnerPaths: { 'mac-heavy': '/svc-h' },
    runnerGhNames: { 'mac-heavy': { repo: 'org/r', name: 'rn-h' } },
    fetchRunnerStatusesFn: async () => [{ name: 'rn-h', status: 'offline', busy: false }],
    execFn: async () => { throw new Error('svc fail'); },
    workerCheckFn: async () => false,
    recordFn: () => {},
    warn: (m) => { errors.push(m); },
    minOfflineTicks: 1,
    cooldownMs: 60_000,
  };
  const normalOpts = {
    ciData: { partial: false, heavy: { queued: 0, in_progress: [] }, light: { queued: 0, in_progress: [] } },
    repoRoot: root,
    stateFile,
    runnerPaths: { 'mac-heavy': '/svc-h' },
    execFn: async (svc) => { execCalls.push(svc); },
    workerCheckFn: async () => false,
    recordFn: () => {},
  };

  // Tick 1: partial exec fails → consecutivePartialFailures = 1, lastPartialRestartAt set
  await runOnce({ device: 'imac', ...partialOpts, now: 1_000_000 });
  assert.ok(errors.some((e) => e.includes('exec 실패')), 'exec 실패 warn');

  // Tick 2: normal (non-partial) data — consecutivePartialFailures must NOT reset
  await runOnce({ device: 'imac', ...normalOpts, now: 1_030_000 });

  // Tick 3: partial again, within backoff (1 failure → cooldown×2^1=120s, elapsed=50s) → skip
  const r3 = await runOnce({ device: 'imac', ...partialOpts, now: 1_050_000 });
  const a3 = r3.actions.find((a) => a.kind === 'mac-heavy');
  assert.equal(a3.action, 'skip', 'within backoff cooldown → skip');
  assert.equal(a3.reason, 'cooldown');

  // Tick 4: after backoff elapsed (>120s since tick1) → should retry
  const r4 = await runOnce({ device: 'imac', ...partialOpts, now: 1_125_000 });
  const a4 = r4.actions.find((a) => a.kind === 'mac-heavy');
  assert.equal(a4.action, 'restart', 'backoff elapsed → retry');
  assert.equal(a4.result.ok, false, 'exec still fails');
});

test('T30: consecutivePartialFailures maxFailures → max-failures skip', async () => {
  _resetGhRunnerWatchdog();
  const root = mkdtempSync(join(tmpdir(), 'gh-watchdog-'));
  const stateFile = join(root, '.cache', 'st.json');
  const opts = {
    ciData: { partial: true, heavy: { queued: 0, in_progress: [] }, light: { queued: 0, in_progress: [] } },
    repoRoot: root,
    stateFile,
    runnerPaths: { 'mac-heavy': '/svc-h' },
    runnerGhNames: { 'mac-heavy': { repo: 'org/r', name: 'rn-h' } },
    fetchRunnerStatusesFn: async () => [{ name: 'rn-h', status: 'offline', busy: false }],
    execFn: async () => { throw new Error('svc fail'); },
    workerCheckFn: async () => false,
    recordFn: () => {},
    minOfflineTicks: 1,
    maxFailures: 2,
    cooldownMs: 1_000,
  };

  // Fail 1
  await runOnce({ device: 'imac', ...opts, now: 1_000_000 });
  // Fail 2 (after backoff: 1×1s=1s, so 2s elapsed is enough)
  await runOnce({ device: 'imac', ...opts, now: 1_002_000 });
  // Should now hit max-failures
  const r3 = await runOnce({ device: 'imac', ...opts, now: 1_010_000 });
  const a3 = r3.actions.find((a) => a.kind === 'mac-heavy');
  assert.equal(a3.action, 'skip', 'after maxFailures → skip');
  assert.equal(a3.reason, 'max-failures');
  assert.equal(a3.failures, 2);
});

// ---- M1-1217-F: 장비 배치(Air=허브 · iMac=CI 러너 4대 · MBP=개인용) 에 맞춘 감시 ----
//   T31 기본 감시 러너 = iMac ci-box 4대 (GitHub 이름 · launchd 레이블 · svc.sh 경로) · 맥북 이름 없음.
//   T32 CI_RUNNER_DEVICE = 'imac'.
//   T33 device=air → stuck · offline · sleep-wake 어떤 경로도 exec/kickstart 0 · 경보 0.
//   T34 device=imac 인데 svc.sh 가 없는 러너 → runner-not-installed skip · 실패 카운트 0 · 경보 0 (3틱).
//   T35 GH 목록에 옛 맥북 러너(offline)만 꺼져 있고 iMac 4대 online → wake kickstart 0.
//   T36 기기 이름은 device-config 에서 읽는다: 설정 파일 air/imac/깨짐 → 각각 skip/동작/skip.
import {
  DEFAULT_RUNNER_GH_NAMES,
  DEFAULT_RUNNER_LAUNCHD_LABELS,
  CI_RUNNER_DEVICE,
} from '../lib/gh-runner-watchdog.mjs';
import { writeFileSync as _wf } from 'node:fs';

const IMAC_GH = {
  'mac-heavy': { repo: 'CuriocityDevAi/storeport', name: 'ci-box-storeport-heavy-imac' },
  'mac-light': { repo: 'CuriocityDevAi/storeport', name: 'ci-box-storeport-light-imac' },
  'fork-heavy': { repo: 'CuriocityDevAi/agilo-medusa-pos-fork', name: 'ci-box-fork-heavy-imac' },
  'fork-light': { repo: 'CuriocityDevAi/agilo-medusa-pos-fork', name: 'ci-box-fork-light-imac' },
};
// 2026-12-17 gh api 실측 목록 모양 (이름 · 상태만).
const GH_LIVE = {
  'CuriocityDevAi/storeport': [
    { name: 'ci-box-storeport-heavy-imac', status: 'online', busy: false },
    { name: 'ci-box-storeport-light-imac', status: 'online', busy: false },
    { name: 'Youngkyus-MacBook-Pro-M1', status: 'offline', busy: false },
    { name: 'curiocity-mac-light', status: 'offline', busy: false },
  ],
  'CuriocityDevAi/agilo-medusa-pos-fork': [
    { name: 'ci-box-fork-heavy-imac', status: 'online', busy: false },
    { name: 'ci-box-fork-light-imac', status: 'online', busy: false },
    { name: 'curiocity-mac-fork', status: 'offline', busy: false },
    { name: 'curiocity-mac-fork-light', status: 'offline', busy: false },
  ],
};

function stuckHeavyCi(now) {
  return makeCiData({
    at: new Date(now).toISOString(),
    heavy: { queued: 2, queued_prs: ['#1'], oldest_queued_min: 30, oldest_queued_pr: '#1', in_progress: [] },
  });
}

test('T31: 기본 감시 러너 = iMac ci-box 4대 · 맥북 이름 없음', () => {
  assert.deepEqual(Object.keys(DEFAULT_RUNNER_GH_NAMES).sort(), ['fork-heavy', 'fork-light', 'mac-heavy', 'mac-light']);
  assert.deepEqual(DEFAULT_RUNNER_GH_NAMES, IMAC_GH);
  for (const [kind, gh] of Object.entries(DEFAULT_RUNNER_GH_NAMES)) {
    assert.equal(DEFAULT_RUNNER_LAUNCHD_LABELS[kind], `actions.runner.${gh.repo.replace('/', '-')}.${gh.name}`, `${kind} launchd 레이블 = setup.sh _plist_label 규칙`);
  }
  assert.deepEqual(DEFAULT_RUNNER_PATHS, {
    'mac-heavy': '~/actions-runner-ci-box-sp-heavy/svc.sh',
    'mac-light': '~/actions-runner-ci-box-sp-light/svc.sh',
    'fork-heavy': '~/actions-runner-ci-box-fork-heavy/svc.sh',
    'fork-light': '~/actions-runner-ci-box-fork-light/svc.sh',
  });
  const all = JSON.stringify([DEFAULT_RUNNER_GH_NAMES, DEFAULT_RUNNER_LAUNCHD_LABELS, DEFAULT_RUNNER_PATHS]);
  assert.ok(!/MacBook|Youngkyus|curiocity-mac-fork"|curiocity-mac-light"/.test(all), '옛 맥북 러너 이름이 기본값에 남지 않음');
});

test('T32: CI_RUNNER_DEVICE = imac', () => {
  assert.equal(CI_RUNNER_DEVICE, 'imac');
});

test('T33: device=air → exec · kickstart 0 · 경보 0 (stuck · wake · partial 모두)', async () => {
  _resetGhRunnerWatchdog();
  const root = mkdtempSync(join(tmpdir(), 'gh-watchdog-air-'));
  const stateFile = join(root, '.cache', 'st.json');
  const execd = [], kicked = [];
  const t0 = 10_000_000;
  for (const [i, ci] of [stuckHeavyCi(t0), stuckHeavyCi(t0 + 31 * 60_000), { ...stuckHeavyCi(t0 + 62 * 60_000), partial: true }].entries()) {
    const now = t0 + i * 31 * 60_000;
    const res = await runOnce({
      device: 'air',
      ciData: ci, repoRoot: root, stateFile, sleepGapMs: 600_000, now, minOfflineTicks: 1,
      fetchRunnerStatusesFn: async (repo) => GH_LIVE[repo].map((r) => ({ ...r, status: 'offline' })),
      kickstartFn: async (l) => { kicked.push(l); },
      execFn: async (s) => { execd.push(s); throw new Error('svc.sh not found'); },
      workerCheckFn: async () => false,
      recordFn: () => {},
    });
    assert.equal(res.alert, null, `tick ${i} 경보 없음`);
    assert.ok(res.actions.length > 0 && res.actions.every((a) => a.action === 'skip' && a.reason === 'not-ci-device'), `tick ${i} 전부 not-ci-device skip`);
  }
  assert.equal(execd.length, 0, 'Air 에서 svc.sh 호출 0');
  assert.equal(kicked.length, 0, 'Air 에서 kickstart 0');
  assert.equal(existsSync(stateFile), false, 'Air 에서는 상태 파일도 안 만든다');
});

test('T34: device=imac · svc.sh 없음 → runner-not-installed skip · 실패/경보 0 (3틱)', async () => {
  _resetGhRunnerWatchdog();
  const root = mkdtempSync(join(tmpdir(), 'gh-watchdog-noinst-'));
  const stateFile = join(root, '.cache', 'st.json');
  let execs = 0;
  let res;
  for (let i = 0; i < 3; i++) {
    const now = 20_000_000 + i * 31 * 60_000;
    res = await runOnce({
      device: 'imac',
      ciData: stuckHeavyCi(now), repoRoot: root, stateFile, now,
      runnerInstalledFn: () => false,
      execFn: async () => { execs++; throw new Error('svc.sh not found'); },
      workerCheckFn: async () => false,
      recordFn: () => {},
    });
  }
  assert.equal(execs, 0);
  assert.equal(res.alert, null);
  const heavy = res.actions.find((a) => a.kind === 'mac-heavy');
  assert.equal(heavy.reason, 'runner-not-installed');
  const st = JSON.parse(readFileSync(stateFile, 'utf8'));
  assert.equal(st.consecutiveFailures['mac-heavy'] || 0, 0);
});

test('T35: 옛 맥북 러너 offline · iMac 4대 online → wake kickstart 0 (기본 목록)', async () => {
  _resetGhRunnerWatchdog();
  const root = mkdtempSync(join(tmpdir(), 'gh-watchdog-live-'));
  const kicked = [];
  const res = await runOnce({
    device: 'imac',
    ciData: makeCiData({ at: new Date(30_000_000).toISOString() }), repoRoot: root,
    stateFile: join(root, '.cache', 'st.json'), sleepGapMs: 600_000, now: 30_000_000,
    runnerInstalledFn: () => true,
    fetchRunnerStatusesFn: async (repo) => GH_LIVE[repo],
    kickstartFn: async (l) => { kicked.push(l); },
    execFn: async () => {}, workerCheckFn: async () => false, recordFn: () => {},
  });
  assert.equal(kicked.length, 0, `kickstart 0 (실제: ${kicked.join(',')})`);
  assert.equal(res.actions.filter((a) => a.event === 'wake' && a.reason === 'wake-online').length, 4);
});

test('T36: 기기 이름은 device-config 에서 — air/imac/깨짐', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'gh-watchdog-devcfg-'));
  const cases = [
    ['{"device":"air"}', 'not-ci-device'],
    ['{"device":"imac","hubs_only":["r0"]}', 'no-stuck-or-ok'],
    ['{not json', 'not-ci-device'],
  ];
  for (const [i, [text, expect]] of cases.entries()) {
    _resetGhRunnerWatchdog();
    const p = join(dir, `c${i}.json`);
    _wf(p, text);
    const res = await runOnce({
      deviceConfigPath: p,
      ciData: makeCiData({ at: new Date(40_000_000).toISOString() }), repoRoot: dir,
      stateFile: join(dir, `st${i}.json`), now: 40_000_000,
      runnerInstalledFn: () => true,
      execFn: async () => {}, workerCheckFn: async () => false, recordFn: () => {},
    });
    const notCi = res.actions.every((a) => a.reason === 'not-ci-device');
    assert.equal(notCi, expect === 'not-ci-device', `case ${i} (${text})`);
  }
});

// ---- selftest 진입점 (hub-runner --selftest-watchdog-fork-wake 에서 호출) ----

export async function runSelftest() {
  const { test: nodeTest, run } = await import('node:test');
  // 위 test() 호출들이 이미 등록됨 — node:test 의 global registry 에 있음.
  // runSelftest 는 이미 실행된 테스트 결과로 판정.
  // 단순히 T20~T24 를 직접 실행해 PASS/FAIL 반환.
  const results = [];
  async function check(name, fn) {
    try {
      await fn();
      results.push({ name, ok: true });
    } catch (e) {
      results.push({ name, ok: false, error: e.message });
    }
  }

  await check('T20-fork-paths', () => {
    const { DEFAULT_RUNNER_PATHS: paths } = { DEFAULT_RUNNER_PATHS };
    // already imported above
    assert.ok('fork-heavy' in DEFAULT_RUNNER_PATHS);
    assert.ok('fork-light' in DEFAULT_RUNNER_PATHS);
  });

  await check('T21-sleep-wake-trigger', async () => {
    _resetGhRunnerWatchdog();
    const { mkdtempSync: mktmp } = await import('node:fs');
    const { tmpdir: td } = await import('node:os');
    const { join: pjoin } = await import('node:path');
    const root = mktmp(pjoin(td(), 'selftest-wake-'));
    const stateFile = pjoin(root, '.cache', 'st.json');
    const kicked = [];
    await runOnce({
      device: 'imac',
      ciData: null,
      repoRoot: root, stateFile,
      sleepGapMs: 60_000,
      runnerPaths: { 'fork-heavy': '/svc-fork' },
      runnerLabels: { 'fork-heavy': 'label-fork' },
      runnerGhNames: { 'fork-heavy': { repo: 'org/r', name: 'rn' } },
      fetchRunnerStatusesFn: async () => [{ name: 'rn', status: 'offline', busy: false }],
      kickstartFn: async (lbl) => { kicked.push(lbl); },
      workerCheckFn: async () => false,
      execFn: async () => {},
      recordFn: () => {},
      now: 1_000_000,
    });
    assert.equal(kicked.length, 1);
    assert.equal(kicked[0], 'label-fork');
  });

  await check('T22-busy-excluded', async () => {
    _resetGhRunnerWatchdog();
    const { mkdtempSync: mktmp } = await import('node:fs');
    const { tmpdir: td } = await import('node:os');
    const { join: pjoin } = await import('node:path');
    const root = mktmp(pjoin(td(), 'selftest-busy-'));
    const stateFile = pjoin(root, '.cache', 'st.json');
    const kicked = [];
    await runOnce({
      device: 'imac',
      ciData: null,
      repoRoot: root, stateFile,
      sleepGapMs: 60_000,
      runnerPaths: { 'fork-heavy': '/heavy/svc.sh' },
      runnerLabels: { 'fork-heavy': 'label-fork' },
      runnerGhNames: { 'fork-heavy': { repo: 'org/r', name: 'rn' } },
      fetchRunnerStatusesFn: async () => [{ name: 'rn', status: 'offline', busy: false }],
      kickstartFn: async (lbl) => { kicked.push(lbl); },
      workerCheckFn: async () => true,  // busy!
      execFn: async () => {},
      recordFn: () => {},
      now: 1_000_000,
    });
    assert.equal(kicked.length, 0, 'busy → skip');
  });

  await check('T23-partial-but-safe', async () => {
    _resetGhRunnerWatchdog();
    const { mkdtempSync: mktmp } = await import('node:fs');
    const { tmpdir: td } = await import('node:os');
    const { join: pjoin } = await import('node:path');
    const root = mktmp(pjoin(td(), 'selftest-pbs-'));
    const stateFile = pjoin(root, '.cache', 'st.json');
    const execd = [];
    const ciData = { partial: true, heavy: { queued: 1, oldest_queued_min: 10, in_progress: [] }, light: { queued: 0, in_progress: [] } };
    await runOnce({
      device: 'imac',
      ciData,
      repoRoot: root, stateFile,
      runnerPaths: { 'mac-heavy': '/svc-h' },
      runnerGhNames: { 'mac-heavy': { repo: 'org/r', name: 'rn' } },
      fetchRunnerStatusesFn: async () => [{ name: 'rn', status: 'offline', busy: false }],
      execFn: async (svc) => { execd.push(svc); },
      kickstartFn: async () => {},
      workerCheckFn: async () => false,
      recordFn: () => {},
      minOfflineTicks: 1,  // M2-1203-R: bypass stability check in selftest
      now: 1_000_000,
    });
    assert.equal(execd.length, 1, 'partial-but-safe execFn called');
  });

  const failed = results.filter((r) => !r.ok);
  if (failed.length > 0) {
    for (const f of failed) {
      console.error(`[selftest-watchdog-fork-wake] FAIL · ${f.name}: ${f.error}`);
    }
    return false;
  }
  console.log(`[selftest-watchdog-fork-wake] PASS · ${results.length} checks`);
  return true;
}
