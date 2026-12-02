// scripts/test/ci-watch-m0-1202-e.test.mjs  M0-1202-E — v1.33 regression
//
// 범위:
//   REQ1 formatHubStuckReason — stuck 미해결 (red) · stuck 해결됨 (yellow) · 수면만 (gray) ·
//                              필드 없음 (null · 60분 이하) · 필드 없음+60분 초과 ("원인 정보 없음")
//   REQ2 classifyMainCiFailure — Checkout cancelled (env) · 실제 테스트 실패 (code) · jobs 빈 (code)
//   R5  scanR0Reviews         — 본문 중간 언급 ID 거짓 매칭 방지 · R0-* 제외 · 신호 패턴 매칭

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, utimesSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  buildPipelineView,
  formatHubStuckReason,
} from '../watch/pipeline-view.mjs';
import { classifyMainCiFailure, computeMainCiAlerts } from '../ci-watch.mjs';
import { scanR0Reviews } from '../watch/sources-local.mjs';

// ─── REQ1 formatHubStuckReason ──────────────────────────────────────────────

test('REQ1-a: stuck 미해결 → red · "(API 오류: ... · 깨어 N분)"', () => {
  const r = formatHubStuckReason({
    stuck: { kind: 'api_error', line: 'Stream idle timeout - partial response',
             since: '2026-12-02T17:58:00Z', resolved_at: null },
    awake_s: 46 * 60,
    slept_s: 183 * 60,
    totalMin: 229,
  });
  assert.equal(r.color, 'red');
  assert.equal(r.kind, 'stuck_unresolved');
  assert.match(r.text, /API 오류: Stream idle timeout - partial response/);
  assert.match(r.text, /깨어 46분/);
  assert.ok(r.text.startsWith('(') && r.text.endsWith(')'), 'paren-wrapped');
});

test('REQ1-b: stuck 해결됨 → yellow · "(API 오류 → 이어감 HH:MM)"', () => {
  const r = formatHubStuckReason({
    stuck: { kind: 'api_error', line: 'x', resolved_at: '2026-12-02T14:44:00Z' },
    awake_s: 10 * 60,
    slept_s: 0,
    totalMin: 229,
  });
  assert.equal(r.color, 'yellow');
  assert.equal(r.kind, 'stuck_resolved');
  assert.match(r.text, /API 오류 → 이어감/);
  // WIB (UTC+7): 14:44 UTC → 21:44
  assert.match(r.text, /21:44/);
});

test('REQ1-c: stuck 없고 수면만 → gray · "(Mac 잠 N분 · 깨어 M분)"', () => {
  const r = formatHubStuckReason({
    stuck: null, awake_s: 46 * 60, slept_s: 183 * 60, totalMin: 229,
  });
  assert.equal(r.color, 'gray');
  assert.equal(r.kind, 'sleep_only');
  assert.match(r.text, /Mac 잠 183분/);
  assert.match(r.text, /깨어 46분/);
});

test('REQ1-d: 필드 전무 + 60분 이하 → null (reason 미표시)', () => {
  const r = formatHubStuckReason({
    stuck: null, awake_s: null, slept_s: null, totalMin: 30,
  });
  assert.equal(r, null);
});

test('REQ1-e: 필드 전무 + 60분 초과 → red · "(원인 정보 없음 · 러너 v8.9 필요)"', () => {
  const r = formatHubStuckReason({
    stuck: null, awake_s: null, slept_s: null, totalMin: 100,
  });
  assert.equal(r.color, 'red');
  assert.equal(r.kind, 'no_info');
  assert.match(r.text, /원인 정보 없음/);
  assert.match(r.text, /러너 v8\.9 필요/);
});

test('REQ1-f: kind 한글 라벨 — idle_no_landing/asking_user/continuation-stuck', () => {
  const kinds = {
    idle_no_landing:      '입력 대기',
    asking_user:          '질문 대기',
    'continuation-stuck': '이어가기 실패',
  };
  for (const [kind, label] of Object.entries(kinds)) {
    const r = formatHubStuckReason({
      stuck: { kind, line: 'x', resolved_at: null },
      awake_s: null, slept_s: null, totalMin: 70,
    });
    assert.equal(r.color, 'red');
    assert.match(r.text, new RegExp(label), `kind=${kind} 라벨 "${label}" 포함`);
  }
});

test('REQ1-g: buildPipelineView → hub 카드에 stuck 정보 반영 (reason + reasonColor)', () => {
  const root = mkdtempSync(join(tmpdir(), 'cw-m0-1202-e-'));
  mkdirSync(join(root, 'queue', 'm1'), { recursive: true });
  mkdirSync(join(root, 'status', 'claims'), { recursive: true });
  mkdirSync(join(root, 'status', 'runners'), { recursive: true });
  mkdirSync(join(root, 'status', 'ci'), { recursive: true });

  const NOW_MS = new Date('2026-12-02T14:00:00Z').getTime();
  const NOW    = new Date(NOW_MS);
  const allJson = { hubs: { m1: {
    current: 'M1-1202-D',
    started_at: new Date(NOW_MS - 229 * 60_000).toISOString(),
    stuck: { kind: 'api_error',
             line: 'Stream idle timeout - partial response',
             resolved_at: null },
    awake_s: 46 * 60,
    slept_s: 183 * 60,
  }}};

  const view = buildPipelineView({ repoRoot: root, now: NOW, nowMs: NOW_MS, allJson });
  const card = view.cards.find(c => c.id === 'M1-1202-D');
  assert.ok(card, 'hub 카드 존재');
  assert.equal(card.column, 'hub');
  assert.equal(card.reasonColor, 'red');
  assert.match(card.reason, /API 오류/);
  assert.match(card.reason, /Stream idle timeout/);
});

test('REQ1-h: buildPipelineView → stuck/sleep 필드 없음 + 60분 초과 → "원인 정보 없음"', () => {
  const root = mkdtempSync(join(tmpdir(), 'cw-m0-1202-e-'));
  mkdirSync(join(root, 'queue', 'm0'), { recursive: true });
  mkdirSync(join(root, 'status', 'claims'), { recursive: true });
  mkdirSync(join(root, 'status', 'runners'), { recursive: true });
  mkdirSync(join(root, 'status', 'ci'), { recursive: true });

  const NOW_MS = new Date('2026-12-02T14:00:00Z').getTime();
  const NOW    = new Date(NOW_MS);
  // 옛 러너: stuck/awake_s/slept_s 필드가 없는 all.json
  const allJson = { hubs: { m0: {
    current: 'M0-1202-X',
    started_at: new Date(NOW_MS - 120 * 60_000).toISOString(),
  }}};
  const view = buildPipelineView({ repoRoot: root, now: NOW, nowMs: NOW_MS, allJson });
  const card = view.cards.find(c => c.id === 'M0-1202-X');
  assert.ok(card, 'hub 카드 존재');
  assert.equal(card.reasonColor, 'red');
  assert.match(card.reason, /원인 정보 없음/);
});

// ─── REQ2 classifyMainCiFailure ─────────────────────────────────────────────

test('REQ2-a: 모든 실패 job 이 Checkout cancelled → env', () => {
  const jobs = [
    { name: 'heavy-mac-cd', conclusion: 'cancelled', steps: [
      { name: 'Set up job', conclusion: 'success' },
      { name: 'Checkout',   conclusion: 'cancelled' },
    ]},
  ];
  assert.equal(classifyMainCiFailure({ jobs }), 'env');
});

test('REQ2-b: 실패 job 중 하나라도 테스트 실패 → code', () => {
  const jobs = [
    { name: 'unit', conclusion: 'failure', steps: [
      { name: 'Checkout', conclusion: 'success' },
      { name: 'Run tests', conclusion: 'failure' },
    ]},
    { name: 'build-heavy', conclusion: 'cancelled', steps: [
      { name: 'Checkout', conclusion: 'cancelled' },
    ]},
  ];
  assert.equal(classifyMainCiFailure({ jobs }), 'code');
});

test('REQ2-c: cancelled 뿐이고 steps 정보 없음 → env (보수적 분류)', () => {
  const jobs = [{ name: 'build', conclusion: 'cancelled', steps: [] }];
  assert.equal(classifyMainCiFailure({ jobs }), 'env');
});

test('REQ2-d: jobs 비어있음 → code (알 수 없음)', () => {
  assert.equal(classifyMainCiFailure({ jobs: [] }), 'code');
  assert.equal(classifyMainCiFailure({ jobs: null }), 'code');
});

test('REQ2-e: computeMainCiAlerts — failureKind=env → severity=yellow · "환경 실패"', () => {
  const nowMs = new Date('2026-11-28T10:00:00Z').getTime();
  const alerts = computeMainCiAlerts({
    'CuriocityDevAi/storeport': {
      commit: 'abc1234567890abcdef',
      commitAtMs: nowMs - 10 * 60_000,
      latestRun: {
        status: 'completed',
        conclusion: 'cancelled',
        durationMs: 60_000,
        jobsCount: 1,
        failureKind: 'env',
      },
    },
  }, nowMs);
  assert.equal(alerts.length, 1);
  assert.equal(alerts[0].type, 'main_ci_env_failure');
  assert.equal(alerts[0].severity, 'yellow');
  assert.match(alerts[0].msg, /환경 실패/);
  assert.match(alerts[0].msg, /재실행/);
});

test('REQ2-f: computeMainCiAlerts — failureKind=code 또는 미설정 → severity=red · "머지 금지"', () => {
  const nowMs = new Date('2026-11-28T10:00:00Z').getTime();
  const alerts = computeMainCiAlerts({
    'CuriocityDevAi/storeport': {
      commit: 'abc1234567890abcdef',
      commitAtMs: nowMs - 10 * 60_000,
      latestRun: {
        status: 'completed',
        conclusion: 'failure',
        durationMs: 500_000,
        jobsCount: 3,
        // failureKind 미설정 → code 로 취급
      },
    },
  }, nowMs);
  assert.equal(alerts.length, 1);
  assert.equal(alerts[0].type, 'main_ci_failure');
  assert.equal(alerts[0].severity, 'red');
  assert.match(alerts[0].msg, /머지 금지/);
});

// ─── R5 scanR0Reviews 거짓 매칭 수정 ────────────────────────────────────────

function _mkRelayRoot() {
  const root = mkdtempSync(join(tmpdir(), 'cw-r5-'));
  mkdirSync(join(root, 'queue', 'm1'), { recursive: true });
  mkdirSync(join(root, 'r0'), { recursive: true });
  mkdirSync(join(root, 'status', 'claims'), { recursive: true });
  mkdirSync(join(root, 'status', 'runners'), { recursive: true });
  mkdirSync(join(root, 'status', 'ci'), { recursive: true });
  return root;
}

function _stamp(path, mtimeMs) {
  const t = new Date(mtimeMs);
  utimesSync(path, t, t);
}

test('R5-a: 본문 중간에 언급된 ID (R0-1201-T) 는 target 으로 쓰지 않는다', () => {
  const root = _mkRelayRoot();
  const NOW_MS = new Date('2026-12-02T14:00:00Z').getTime();

  // R0 가 PR #116 리뷰했는데 본문에 "R0-1201-T 재발부" 가 들어 있어 거짓 매칭되던 케이스.
  const r0Path = join(root, 'r0', 'R0-1202-A-report.md');
  writeFileSync(r0Path, [
    'PR #116 APPROVE · 잔여 정리 0건',
    '',
    '## 잔여 정리 (REQ 0)',
    '- R0-1201-T worktree: 없음 (이미 정리됨)',
    '- storeport-sim-wts: 비어있음',
  ].join('\n'));
  _stamp(r0Path, NOW_MS - 10 * 60_000);

  const reviews = scanR0Reviews({ repoRoot: root });
  // R0-1201-T 는 target 후보에서 제외 (R0-* 는 reviewer 전용).
  // 다른 M*/T* ID 도 머리글에 없으므로 target 전혀 없음.
  assert.equal(reviews.size, 0,
    `리뷰 map 이 비어 있어야 함 (실제: [${[...reviews.keys()].join(',')}])`);
});

test('R5-b: "<reviewer> — <TARGET> 리뷰" 포맷 → target 정상 추출', () => {
  const root = _mkRelayRoot();
  const NOW_MS = new Date('2026-12-02T14:00:00Z').getTime();
  const r0Path = join(root, 'r0', 'R0-1202-B-report.md');
  writeFileSync(r0Path, 'APPROVE\n\nR0-1202-B — M1-1202-K 리뷰\nPR: x');
  _stamp(r0Path, NOW_MS - 10 * 60_000);

  const reviews = scanR0Reviews({ repoRoot: root });
  assert.equal(reviews.size, 1);
  assert.ok(reviews.has('M1-1202-K'));
  assert.equal(reviews.get('M1-1202-K').reviewerId, 'R0-1202-B');
});

test('R5-c: knownIds 제공 + target 이 알려지지 않은 ID → 거부', () => {
  const root = _mkRelayRoot();
  const NOW_MS = new Date('2026-12-02T14:00:00Z').getTime();
  const r0Path = join(root, 'r0', 'R0-1202-C-report.md');
  // target "M1-9999-ZZ" 는 랜덤 — knownIds 에 없으면 거부.
  writeFileSync(r0Path, 'APPROVE\n\nR0-1202-C — M1-9999-ZZ 리뷰\nPR: x');
  _stamp(r0Path, NOW_MS - 5 * 60_000);

  const reviews = scanR0Reviews({ repoRoot: root }, { knownIds: new Set(['M1-1202-A']) });
  assert.equal(reviews.size, 0);
});
