// scripts/test/ci-wait.test.mjs · M1-1130-G
//
// CI-WAIT 핸드오프 단위 테스트 — 가짜 gh 응답 주입.
//   · CI-WAIT 파싱 (여러 형식)
//   · completed 감지 → 결과 포맷
//   · 실패 run 로그 수집
//   · min-interval · expiry 가드
//   · 큐 파일 생성 (idempotent)

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

import {
  parseCiWait,
  checkCiWaitTargets,
  fetchFailedJobLogs,
  formatCiWaitQueueFile,
  listCiWaitClaims,
  writeCiWaitQueueFile,
  shouldCheckNow,
  isExpired,
  CI_WAIT_MIN_INTERVAL_MS,
  CI_WAIT_EXPIRY_MS,
} from '../lib/ci-wait.mjs';
import { isClaudePaneIdleFromScreen } from '../lib/pane-busy.mjs';
import { RUNNER_SCOPE_PREFIXES } from '../lib/main-guard.mjs';

test('parseCiWait: 기본 PR·run 혼합 블록', () => {
  const text = [
    '# M1-1130-G 리포트',
    '',
    'PR 만들었고 CI 기다리면 됨.',
    '',
    'CI-WAIT:',
    '- CuriocityDevAi/agilo-medusa-pos-fork#321',
    '- CuriocityDevAi/storeport:run:46307923448',
    'then: 전부 초록이면 PR 머지 + 리허설 재실행',
    '',
  ].join('\n');
  const out = parseCiWait(text);
  assert.ok(out, 'parse 결과가 있어야 함');
  assert.equal(out.targets.length, 2);
  assert.deepEqual(out.targets[0], { repo: 'CuriocityDevAi/agilo-medusa-pos-fork', pr: 321 });
  assert.deepEqual(out.targets[1], { repo: 'CuriocityDevAi/storeport', run: 46307923448 });
  assert.match(out.then, /머지/);
});

test('parseCiWait: CI-WAIT 블록 없으면 null', () => {
  assert.equal(parseCiWait('# 리포트 본문\n내용\n'), null);
  assert.equal(parseCiWait(''), null);
  assert.equal(parseCiWait(null), null);
});

test('parseCiWait: targets 없이 then 만 있으면 null', () => {
  const text = 'CI-WAIT:\nthen: 머지만 하면 됨\n';
  assert.equal(parseCiWait(text), null);
});

test('parseCiWait: 블록 뒤 ## 헤더에서 멈춤', () => {
  const text = [
    'CI-WAIT:',
    '- a/b#1',
    'then: 머지',
    '',
    '## 다음 섹션',
    '- a/b#999 (이건 매칭 안 됨)',
  ].join('\n');
  const out = parseCiWait(text);
  assert.equal(out.targets.length, 1);
  assert.equal(out.targets[0].pr, 1);
});

test('checkCiWaitTargets: PR 하나가 success 로 완료', () => {
  const ghFn = (args) => {
    if (args[0] === 'pr' && args[1] === 'view') {
      return { ok: true, stdout: JSON.stringify({ headRefOid: 'abc', url: 'https://g/x/y/pull/1', number: 1 }), stderr: '' };
    }
    if (args[0] === 'api' && args[1].startsWith('repos/')) {
      return {
        ok: true,
        stdout: JSON.stringify([
          { id: 111, name: 'build', status: 'completed', conclusion: 'success', html_url: 'u1' },
          { id: 112, name: 'test', status: 'completed', conclusion: 'success', html_url: 'u2' },
        ]),
        stderr: '',
      };
    }
    throw new Error('unexpected: ' + args.join(' '));
  };
  const r = checkCiWaitTargets({ targets: [{ repo: 'x/y', pr: 1 }], ghFn });
  assert.equal(r.allDone, true);
  assert.equal(r.failures.length, 0);
  assert.equal(r.results[0].conclusion, 'success');
});

test('checkCiWaitTargets: PR 하나가 아직 in_progress', () => {
  const ghFn = (args) => {
    if (args[0] === 'pr') return { ok: true, stdout: JSON.stringify({ headRefOid: 'abc', url: 'u', number: 1 }), stderr: '' };
    return {
      ok: true,
      stdout: JSON.stringify([
        { id: 111, name: 'build', status: 'in_progress', conclusion: null, html_url: 'u1' },
      ]),
      stderr: '',
    };
  };
  const r = checkCiWaitTargets({ targets: [{ repo: 'x/y', pr: 1 }], ghFn });
  assert.equal(r.allDone, false);
  assert.equal(r.results[0].status, 'in_progress');
});

test('checkCiWaitTargets: 실패 run 수집', () => {
  const ghFn = (args) => {
    if (args[0] === 'pr') return { ok: true, stdout: JSON.stringify({ headRefOid: 'abc', url: 'u', number: 1 }), stderr: '' };
    return {
      ok: true,
      stdout: JSON.stringify([
        { id: 111, name: 'build', status: 'completed', conclusion: 'failure', html_url: 'u1' },
        { id: 112, name: 'test', status: 'completed', conclusion: 'success', html_url: 'u2' },
      ]),
      stderr: '',
    };
  };
  const r = checkCiWaitTargets({ targets: [{ repo: 'x/y', pr: 1 }], ghFn });
  assert.equal(r.allDone, true);
  assert.equal(r.failures.length, 1);
  assert.equal(r.results[0].conclusion, 'failure');
});

test('checkCiWaitTargets: run 직접 조회 — cancelled', () => {
  const ghFn = (args) => {
    if (args[0] === 'api' && args[1].includes('/actions/runs/')) {
      return {
        ok: true,
        stdout: JSON.stringify({ id: 999, status: 'completed', conclusion: 'cancelled', html_url: 'ur', name: 'w' }),
        stderr: '',
      };
    }
    throw new Error('unexpected');
  };
  const r = checkCiWaitTargets({ targets: [{ repo: 'x/y', run: 999 }], ghFn });
  assert.equal(r.allDone, true);
  assert.equal(r.cancelled, true);
  assert.equal(r.failures.length, 1);
});

test('fetchFailedJobLogs: 실패 job 로그 끝 N 줄', () => {
  const longLog = Array.from({ length: 300 }, (_, i) => `line${i}`).join('\n');
  const ghFn = (args) => {
    if (args[0] === 'api' && args[1].endsWith('/jobs')) {
      return { ok: true, stdout: JSON.stringify([{ id: 42, name: 'build', conclusion: 'failure' }]), stderr: '' };
    }
    if (args[0] === 'run' && args[1] === 'view' && args.includes('--log-failed')) {
      return { ok: true, stdout: longLog, stderr: '' };
    }
    throw new Error('unexpected: ' + args.join(' '));
  };
  const tails = fetchFailedJobLogs({
    failures: [{ target: { repo: 'x/y', pr: 1 }, failed_runs: [{ id: 111 }] }],
    ghFn,
    tailLines: 80,
  });
  assert.equal(tails.length, 1);
  assert.equal(tails[0].job_name, 'build');
  const lineCount = tails[0].tail.split('\n').length;
  assert.ok(lineCount <= 80, `tail 줄 수 ${lineCount} > 80`);
  assert.ok(tails[0].tail.includes('line299'));
  assert.ok(!tails[0].tail.includes('line0'));
});

test('formatCiWaitQueueFile: 성공 케이스 포맷', () => {
  const body = formatCiWaitQueueFile({
    originalId: 'M1-1130-G',
    hub: 'm1',
    targets: [{ repo: 'x/y', pr: 1 }],
    results: [{ target: { repo: 'x/y', pr: 1 }, status: 'completed', conclusion: 'success', pr_url: 'u' }],
    failures: [],
    failureLogs: [],
    then: '머지 + 리허설',
  });
  assert.match(body, /M1-1130-G-ci/);
  assert.match(body, /✅ x\/y#1/);
  assert.match(body, /## 끝나면 할 일[\s\S]*머지 \+ 리허설/);
});

test('shouldCheckNow · isExpired 가드', () => {
  const now = 1_000_000_000_000;
  assert.equal(shouldCheckNow({ lastCheckedAtMs: null, nowMs: now }), true);
  assert.equal(shouldCheckNow({ lastCheckedAtMs: now - 30_000, nowMs: now }), false);
  assert.equal(shouldCheckNow({ lastCheckedAtMs: now - 70_000, nowMs: now }), true);

  assert.equal(isExpired({ sinceMs: now - 30 * 60_000, nowMs: now }), false);
  assert.equal(isExpired({ sinceMs: now - 100 * 60_000, nowMs: now }), true);
});

test('writeCiWaitQueueFile: idempotent', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ci-wait-'));
  try {
    const r1 = writeCiWaitQueueFile({ queueDir: dir, hub: 'm1', originalId: 'X', body: 'A\n' });
    assert.equal(r1.created, true);
    assert.equal(readFileSync(r1.file, 'utf8'), 'A\n');
    const r2 = writeCiWaitQueueFile({ queueDir: dir, hub: 'm1', originalId: 'X', body: 'B\n' });
    assert.equal(r2.created, false);
    // 기존 내용 보존.
    assert.equal(readFileSync(r2.file, 'utf8'), 'A\n');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('listCiWaitClaims: state=ci-wait 만 반환', () => {
  const dir = mkdtempSync(join(tmpdir(), 'claims-'));
  try {
    writeFileSync(join(dir, 'A.json'), JSON.stringify({ id: 'A', state: 'ci-wait', hub: 'm1', at: '2026-11-30T00:00:00Z' }));
    writeFileSync(join(dir, 'B.json'), JSON.stringify({ id: 'B', state: 'started', hub: 'm1', at: '2026-11-30T00:00:00Z' }));
    writeFileSync(join(dir, 'C.json'), JSON.stringify({ id: 'C', state: 'done', hub: 'm1', at: '2026-11-30T00:00:00Z' }));
    writeFileSync(join(dir, 'D.json'), JSON.stringify({ id: 'D', state: 'ci-wait-expired', hub: 'm1', at: '2026-11-30T00:00:00Z' }));
    const out = listCiWaitClaims(dir);
    assert.equal(out.length, 1);
    assert.equal(out[0].id, 'A');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// ───────── pane-busy 확장 테스트 (사고 M0-1130-G 재발 방지) ─────────

test('pane-busy: ✻ Proofing… busy 로 판정 (사고 M0-1130-G)', () => {
  const screen = '✻ Proofing… (11m 27s · ↓ 30.0k tokens)      ';
  assert.equal(isClaudePaneIdleFromScreen(screen), false);
});

test('pane-busy: 스트리밍 토큰 상태 busy', () => {
  const screen = 'Doing work (3m 2s · ↑ 1.2k tokens)';
  assert.equal(isClaudePaneIdleFromScreen(screen), false);
});

test('pane-busy: 입력 대기 shell prompt — idle', () => {
  const screen = '⏵⏵ bypass permissions on (shift+tab to cycle)';
  assert.equal(isClaudePaneIdleFromScreen(screen), true);
});

test('pane-busy: 리포트 본문 중 ✻ 유사자 없음 — idle', () => {
  // 리포트 전형적 문구.
  const screen = '# 리포트\n\n수정 결과: ...\n';
  assert.equal(isClaudePaneIdleFromScreen(screen), true);
});

// ───────── 수정 요청 1: status/ci-wait/ RUNNER_SCOPE_PREFIXES 미포함 (빨강 → 초록) ─────────

test('수정 요청 1 (빨강): status/ci-wait/ 가 RUNNER_SCOPE_PREFIXES 에 없어 outOfScope 오탐', () => {
  const path = 'status/ci-wait/M1-1130-G.json';
  const inScope = RUNNER_SCOPE_PREFIXES.some((pre) => path.startsWith(pre));
  assert.equal(inScope, true, 'status/ci-wait/ 가 scope 에 있어야 staged 파일이 foreign 으로 오탐되지 않음');
});

// ───────── 수정 요청 2: * 불릿 false-positive (빨강 → 초록) + 스피너 정상 사례 ─────────

test('수정 요청 2 (빨강): * Testing... 이 busy 로 오탐됨', () => {
  assert.equal(isClaudePaneIdleFromScreen('* Testing...'), true, '* 불릿은 idle 이어야 함');
});

test('수정 요청 2 (빨강): * Starting... 이 busy 로 오탐됨', () => {
  assert.equal(isClaudePaneIdleFromScreen('* Starting...'), true, '* 불릿은 idle 이어야 함');
});

test('수정 요청 2 (빨강): * Building... 이 busy 로 오탐됨', () => {
  assert.equal(isClaudePaneIdleFromScreen('* Building...'), true, '* 불릿은 idle 이어야 함');
});

test('수정 요청 2: - Testing... 불릿 — idle (수정 전후 모두 통과)', () => {
  assert.equal(isClaudePaneIdleFromScreen('- Testing...'), true);
});

test('수정 요청 2: ✻ Proofing… 스피너 — busy', () => {
  assert.equal(isClaudePaneIdleFromScreen('✻ Proofing…'), false);
});

test('수정 요청 2: ✶ Testing… 스피너 — busy', () => {
  assert.equal(isClaudePaneIdleFromScreen('✶ Testing…'), false);
});
