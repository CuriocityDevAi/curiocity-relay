// scripts/test/hub-runner-pane-busy-stable.test.mjs — M3-1130-W (v8.5)
//
// 테스트 A: busy 판정 — 백그라운드 표시(pattern 3) 제거 후 idle 판정 확인
// 테스트 B: report-stable 착지 override — pane busy 중에도 isReportStable=true 면 착지
// 테스트 C: isIsolatedReportStable 중간 보고 필터 — isCollectedReportFinal 거침 (M3-1130-Y)
//
// 테스트는 injected clock + fake interval 로 실제 시간을 안 씀.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { isClaudePaneIdleFromScreen, BUSY_PATTERNS } from '../lib/pane-busy.mjs';
import { waitForLandingAwake } from '../lib/land-detect-v2.mjs';
import { isReportFinalAtPath } from '../lib/report-final.mjs';

// ─────────────────────────────────────────────────────────────
// 테스트 A: pane-busy 판정 (pattern 3 제거 확인)
// ─────────────────────────────────────────────────────────────

test('A1: 백그라운드 표시만 있는 화면 → idle (pattern 3 제거됨)', () => {
  // M1-1130-X 에서 관찰된 화면: 보고서 완료 후에도 "2 shells, 1 monitor" 남음
  const screen = `> Task completed successfully\n⏵⏵ bypass permissions on · 2 shells, 1 monitor\n`;
  assert.equal(isClaudePaneIdleFromScreen(screen), true,
    '백그라운드 표시(N shells, N monitors)만으로는 busy 로 판정되면 안 됨');
});

test('A2: 백그라운드 표시 + thinking → busy (다른 패턴에 의해)', () => {
  // M3-1129-C 사례: 백그라운드 표시 + thinking 이 같이 있으면 busy
  const screen = `· Hand over 리허설 실행… (almost done thinking)\n⏵⏵ bypass permissions on · 2 shells, 1 monitor\n`;
  assert.equal(isClaudePaneIdleFromScreen(screen), false,
    '(2) thinking 패턴이 있으면 busy 로 판정돼야 함');
});

test('A3: "to interrupt" 있는 화면 → busy', () => {
  const screen = `Press Esc to interrupt\n`;
  assert.equal(isClaudePaneIdleFromScreen(screen), false);
});

test('A4: ◼/◻ todo 있는 화면 → busy', () => {
  const screen = `◼ M3-1129-C Hand over spec 추가\n◻ check:pr & push\n`;
  assert.equal(isClaudePaneIdleFromScreen(screen), false);
});

test('A5: ✻ Proofing… → busy', () => {
  const screen = `✻ Proofing… (11m 27s · ↓ 30.0k tokens)\n`;
  assert.equal(isClaudePaneIdleFromScreen(screen), false);
});

test('A6: pattern(3)이 BUSY_PATTERNS 에서 제거됨 — N shells, M monitors 단독 불매치', () => {
  const bgText = '3 shells, 2 monitors';
  const matched = BUSY_PATTERNS.some((re) => re.test(bgText));
  assert.equal(matched, false,
    'pattern(3) 이 제거됐으므로 "N shells, M monitors" 단독 텍스트는 매치 안 돼야 함');
});

// ─────────────────────────────────────────────────────────────
// 테스트 B: report-stable 착지 override (land-detect-v2.mjs)
// ─────────────────────────────────────────────────────────────

/** fake 클록 + fake setInterval */
function makeFakeClock() {
  const state = { tMs: 0, pendingTimers: [], activeInterval: null };
  const now = () => state.tMs;
  const setIntervalFn = (cb, ms) => {
    const h = { cb, ms, nextAt: state.tMs + ms, cancelled: false };
    state.activeInterval = h;
    return h;
  };
  const clearIntervalFn = (h) => {
    if (h) h.cancelled = true;
    if (state.activeInterval === h) state.activeInterval = null;
  };
  const setTimeoutFn = (cb, ms) => {
    const h = { cb, at: state.tMs + ms, cancelled: false };
    state.pendingTimers.push(h);
    return h;
  };
  async function advance(deltaMs) {
    const target = state.tMs + deltaMs;
    for (let safety = 0; safety < 100000; safety++) {
      const iv = state.activeInterval;
      const ivFireAt = iv && !iv.cancelled ? Math.max(iv.nextAt, state.tMs) : Infinity;
      const nextTimer = state.pendingTimers.find((t) => !t.cancelled);
      const timerFireAt = nextTimer ? Math.max(nextTimer.at, state.tMs) : Infinity;
      const nextAt = Math.min(ivFireAt, timerFireAt);
      if (nextAt > target || !Number.isFinite(nextAt)) { state.tMs = target; return; }
      state.tMs = nextAt;
      if (nextAt === ivFireAt && iv && !iv.cancelled) {
        iv.nextAt = state.tMs + iv.ms;
        try { iv.cb(); } catch { /* resolve 후 */ }
        await Promise.resolve(); await Promise.resolve();
      } else if (nextTimer && !nextTimer.cancelled) {
        state.pendingTimers = state.pendingTimers.filter((t) => t !== nextTimer);
        try { nextTimer.cb(); } catch { /* noop */ }
        await Promise.resolve(); await Promise.resolve();
      }
    }
    throw new Error('advance: safety 초과');
  }
  return { now, setIntervalFn, clearIntervalFn, setTimeoutFn, advance, state };
}

test('B1: report 존재 + pane busy 고정 + isReportStable=false → idle 안 됨', { timeout: 5000 }, async () => {
  const clock = makeFakeClock();
  const logs = [];
  const p = waitForLandingAwake({
    reportExists: () => true,
    readClaim: () => null,
    getHead: () => { throw new Error('no git'); },
    fetchOriginReport: () => { throw new Error('no origin'); },
    headTouchesReport: () => false,
    isPaneIdle: () => false,              // 항상 busy
    isReportStable: () => false,          // 안정 아님
    logLine: (m) => logs.push(m),
    timeoutMs: 30_000,
    pollMs: 1_000,
    originPollInterval: 999,
    sigkillGraceMs: 10,
    remoteWaitMs: 5_000,
    now: clock.now, setIntervalFn: clock.setIntervalFn,
    clearIntervalFn: clock.clearIntervalFn, setTimeoutFn: clock.setTimeoutFn,
  });
  // 20초 진행 — idle streak 가 쌓이지 않으므로 착지 안 됨
  await clock.advance(20_000);
  // 타임아웃 전에는 resolve 안 됨 (pending 상태)
  let resolved = false;
  p.then(() => { resolved = true; });
  await Promise.resolve();
  assert.equal(resolved, false, 'isReportStable=false 면 pane busy 중 착지하면 안 됨');
});

test('B2: report 존재 + pane busy + isReportStable=true → idle streak 충족 후 착지', { timeout: 5000 }, async () => {
  const clock = makeFakeClock();
  const logs = [];
  const p = waitForLandingAwake({
    reportExists: () => true,
    readClaim: () => null,
    getHead: () => { throw new Error('no git'); },
    fetchOriginReport: () => { throw new Error('no origin'); },
    headTouchesReport: () => false,
    isPaneIdle: () => false,              // 항상 busy (백그라운드 프로세스 남아있음)
    isReportStable: () => true,           // report 안정 → pane busy 무시
    logLine: (m) => logs.push(m),
    timeoutMs: 60_000,
    pollMs: 1_000,
    paneIdleStreakThreshold: 3,
    originPollInterval: 999,
    sigkillGraceMs: 10,
    remoteWaitMs: 5_000,
    now: clock.now, setIntervalFn: clock.setIntervalFn,
    clearIntervalFn: clock.clearIntervalFn, setTimeoutFn: clock.setTimeoutFn,
  });
  // paneIdleStreakThreshold=3 이므로 3번 poll 후 remoteWaitMs(5s) 넘겨야 착지
  await clock.advance(10_000);
  const result = await p;
  assert.ok(['report-origin', 'head-moved', 'needs-proxy-land'].includes(result.reason),
    `착지 이유 = ${result.reason} (report 계열 기대)`);
  const stableLog = logs.find((l) => l.includes('리포트 안정'));
  assert.ok(stableLog, 'report 안정 override 로그가 있어야 함');
});

test('B3: pane busy 상태에서 isReportStable 로그 확인', { timeout: 5000 }, async () => {
  const clock = makeFakeClock();
  const logs = [];
  let stableCallCount = 0;
  const p = waitForLandingAwake({
    reportExists: () => true,
    readClaim: () => null,
    getHead: () => { throw new Error('no git'); },
    fetchOriginReport: () => { throw new Error('no origin'); },
    headTouchesReport: () => false,
    isPaneIdle: () => false,
    isReportStable: () => { stableCallCount++; return stableCallCount >= 2; },  // 2번째 호출부터 true
    logLine: (m) => logs.push(m),
    timeoutMs: 60_000,
    pollMs: 1_000,
    paneIdleStreakThreshold: 3,
    originPollInterval: 999,
    sigkillGraceMs: 10,
    remoteWaitMs: 5_000,
    now: clock.now, setIntervalFn: clock.setIntervalFn,
    clearIntervalFn: clock.clearIntervalFn, setTimeoutFn: clock.setTimeoutFn,
  });
  await clock.advance(15_000);
  const result = await p;
  assert.ok(result.reason !== 'timeout', `timeout 이면 안 됨 (got: ${result.reason})`);
  assert.ok(stableCallCount >= 2, `isReportStable 가 최소 2번 호출돼야 함 (got: ${stableCallCount})`);
});

// ─────────────────────────────────────────────────────────────
// 테스트 C: isIsolatedReportStable 중간 보고 필터 (M3-1130-Y)
// isCollectedReportFinal(hub, id) 가 거치게 하는 패치 검증.
// isCollectedReportFinal 은 isReportFinalAtPath 를 호출하므로 lib 함수를 직접 테스트.
// ─────────────────────────────────────────────────────────────

test('C1: isCollectedReportFinal 체인 — 중간 보고는 false, 최종은 true', () => {
  const tmpDir = mkdtempSync(join(tmpdir(), 'report-stable-'));
  const reportPath = join(tmpDir, 'report.md');
  try {
    // v8.9 규칙: 첫 줄이 [중간 보고] 또는 [진행 중] 으로 시작할 때만 중간 보고
    writeFileSync(reportPath, '[진행 중] 작업 중입니다.', 'utf8');
    assert.equal(isReportFinalAtPath(reportPath), false,
      '[진행 중] 접두어 → isReportFinalAtPath false');

    writeFileSync(reportPath, '# M3-1130-Y 완료\n\n수정 완료.', 'utf8');
    assert.equal(isReportFinalAtPath(reportPath), true,
      '최종 리포트 → isReportFinalAtPath true');
  } finally {
    rmSync(tmpDir, { recursive: true, force: true });
  }
});
