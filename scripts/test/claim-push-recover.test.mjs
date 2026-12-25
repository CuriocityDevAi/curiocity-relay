// scripts/test/claim-push-recover.test.mjs · M2-1129-H
//
// claim push 거절 시 자가 복구 테스트.
// bare repo + clone 2개로 "ahead 1 · behind N · staged 파일 있음" 상황 재현.
//
// - master(main 브랜치): claim.mjs 수정 전 → 거절 후 exit(0) → push 미달성 (레드).
// - 브랜치(feat/M2-1129-H-*): claim.mjs 수정 후 → fetch+reset+reapply → push 성공 (그린).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const SCRIPTS_DIR = join(HERE, '..');
const CLAIM_MJS_SRC = join(SCRIPTS_DIR, 'claim.mjs');

function g(cwd, args) {
  return execFileSync('git', [
    '-c', 'user.email=test@test.test',
    '-c', 'user.name=Tester',
    '-c', 'init.defaultBranch=main',
    '-c', 'commit.gpgsign=false',
    ...args,
  ], { cwd, stdio: ['ignore', 'pipe', 'pipe'] }).toString();
}

function withTmp(fn) {
  const tmp = mkdtempSync(join(tmpdir(), 'claim-push-recover-'));
  try {
    return fn(tmp);
  } finally {
    try { rmSync(tmp, { recursive: true, force: true }); } catch { /* noop */ }
  }
}

// bare + 두 clone 초기화. cloneB/scripts/ 에 claim.mjs 복사.
function initSetup(tmp) {
  const bare = join(tmp, 'origin.git');
  const cloneA = join(tmp, 'cloneA'); // "다른 머신"
  const cloneB = join(tmp, 'cloneB'); // 러너가 사용하는 로컬 clone
  mkdirSync(bare, { recursive: true });
  g(bare, ['init', '--bare']);

  // cloneA: 초기 커밋 + push
  mkdirSync(cloneA, { recursive: true });
  g(cloneA, ['clone', bare, '.']);
  mkdirSync(join(cloneA, 'status', 'claims'), { recursive: true });
  mkdirSync(join(cloneA, 'scripts'), { recursive: true });
  writeFileSync(join(cloneA, 'README.md'), '# relay test\n');
  writeFileSync(join(cloneA, 'status', 'claims', 'INIT.json'), '{"state":"done"}\n');
  writeFileSync(join(cloneA, 'status', 'hubs.json'), '{"hubs":{}}\n');
  // build-hubs.mjs stub — claim.mjs 가 HERE+'/build-hubs.mjs' 를 호출
  writeFileSync(join(cloneA, 'scripts', 'build-hubs.mjs'), '#!/usr/bin/env node\n// noop stub\n');
  g(cloneA, ['add', '.']);
  g(cloneA, ['commit', '-m', 'init']);
  g(cloneA, ['push', 'origin', 'HEAD:main']);

  // cloneB: origin 에서 clone + scripts/claim.mjs 복사
  mkdirSync(cloneB, { recursive: true });
  g(cloneB, ['clone', bare, '.']);
  mkdirSync(join(cloneB, 'scripts'), { recursive: true });
  // 테스트 대상 claim.mjs 를 scripts/ 에 복사 (HERE = cloneB/scripts/ → REPO_ROOT = cloneB)
  cpSync(CLAIM_MJS_SRC, join(cloneB, 'scripts', 'claim.mjs'));
  mkdirSync(join(cloneB, 'scripts', 'lib'), { recursive: true });
  cpSync(join(SCRIPTS_DIR, 'lib', 'device-config.mjs'), join(cloneB, 'scripts', 'lib', 'device-config.mjs'));
  // build-hubs.mjs stub
  writeFileSync(join(cloneB, 'scripts', 'build-hubs.mjs'), '#!/usr/bin/env node\n// noop stub\n');

  return { bare, cloneA, cloneB };
}

// claim.mjs 실행 (cloneB/scripts/claim.mjs 사용 — REPO_ROOT = cloneB)
function runClaim(tmp, cloneB, id, state, note = '') {
  const runnerHome = join(tmp, 'runner-home');
  mkdirSync(runnerHome, { recursive: true });
  const args = [join(cloneB, 'scripts', 'claim.mjs'), id, state];
  if (note) args.push(note);
  return spawnSync(process.execPath, args, {
    cwd: cloneB,
    env: {
      ...process.env,
      HOME: runnerHome,
      GIT_AUTHOR_NAME: 'Tester',
      GIT_AUTHOR_EMAIL: 'test@test.test',
      GIT_COMMITTER_NAME: 'Tester',
      GIT_COMMITTER_EMAIL: 'test@test.test',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: 30_000,
  });
}

// bare repo HEAD SHA
function originHead(bare) {
  return g(bare, ['rev-parse', 'HEAD']).trim();
}

// --- 테스트 1: 정상 경로 (ahead 없음) ---

test('claim push 정상 경로 — ahead=0 · 직접 push 성공', () => {
  withTmp((tmp) => {
    const { bare, cloneB } = initSetup(tmp);
    const before = originHead(bare);
    const r = runClaim(tmp, cloneB, 'M2-9999-A', 'started', 'test note');
    assert.equal(r.status, 0, `claim.mjs exit!=0:\n${r.stderr.toString()}`);
    const after = originHead(bare);
    assert.notEqual(before, after, 'origin HEAD 가 advance 되어야 함');
    const claimOnOrigin = g(bare, ['show', 'HEAD:status/claims/M2-9999-A.json']);
    const data = JSON.parse(claimOnOrigin);
    assert.equal(data.id, 'M2-9999-A');
    assert.equal(data.state, 'started');
  });
});

// --- 테스트 2: 핵심 — ahead 1 · behind 3 · staged 파일 보존 ---
//   M0-1129-F 사고 재현: cloneB 가 커밋 1개(ahead 1), origin 은 N개 더 나아감(behind N).
//   claim.mjs 가 fetch+reset+reapply 로 복구해 push 해야 함.

test('claim push 복구 — ahead 1 · behind 3 · untracked 파일 보존', () => {
  withTmp((tmp) => {
    const { bare, cloneA, cloneB } = initSetup(tmp);

    // cloneB: claim 파일만 로컬에 커밋 (push 하지 않음 — ahead 1 시뮬레이션)
    mkdirSync(join(cloneB, 'status', 'claims'), { recursive: true });
    mkdirSync(join(cloneB, 'status', 'pipeline'), { recursive: true });
    writeFileSync(join(cloneB, 'status', 'claims', 'M2-9999-B.json'),
      '{"id":"M2-9999-B","hub":"m2","state":"started"}\n');
    writeFileSync(join(cloneB, 'status', 'hubs.json'), '{"hubs":{"m2":{}}}\n');
    g(cloneB, ['add', 'status/claims/M2-9999-B.json', 'status/hubs.json']);
    g(cloneB, ['commit', '-m', 'claim(m2): M2-9999-B started']);

    // cloneB: untracked 파일 (다른 프로세스가 쓴 파일 보존 테스트)
    writeFileSync(join(cloneB, 'status', 'pipeline', 'M2-9999-B.jsonl'),
      '{"event":"pick","at":"2026-11-29T06:03:00Z"}\n');

    // cloneA: N=3 커밋 push → origin 이 ahead
    for (let i = 1; i <= 3; i++) {
      mkdirSync(join(cloneA, 'status', 'claims'), { recursive: true });
      writeFileSync(join(cloneA, 'status', 'claims', `OTHER-${i}.json`),
        `{"id":"OTHER-${i}","state":"done"}\n`);
      g(cloneA, ['add', `status/claims/OTHER-${i}.json`]);
      g(cloneA, ['commit', '-m', `claim(m0): OTHER-${i} done`]);
    }
    g(cloneA, ['push', 'origin', 'HEAD:main']);

    // 사전 확인: ahead=1
    const aheadStr = g(cloneB, ['rev-list', '--count', 'HEAD', '^origin/main']).trim();
    assert.equal(aheadStr, '1', `ahead != 1 (got ${aheadStr})`);

    // 복구 실행
    const before = originHead(bare);
    const r = runClaim(tmp, cloneB, 'M2-9999-B', 'started', 'test note');
    const stderr = r.stderr.toString();
    assert.equal(r.status, 0, `claim.mjs exit!=0:\n${stderr}`);
    const after = originHead(bare);
    assert.notEqual(before, after, 'origin HEAD 가 advance 되어야 함');

    // origin 에 claim 파일 존재
    const claimOnOrigin = g(bare, ['show', 'HEAD:status/claims/M2-9999-B.json']);
    const data = JSON.parse(claimOnOrigin);
    assert.equal(data.id, 'M2-9999-B');
    assert.equal(data.state, 'started');

    // untracked pipeline 파일 보존 (--hard reset 에서도 untracked 는 삭제 안 됨)
    assert.ok(
      existsSync(join(cloneB, 'status', 'pipeline', 'M2-9999-B.jsonl')),
      'untracked pipeline 파일이 복구 후에도 보존되어야 함',
    );
  });
});

// --- 테스트 3: 최대 재시도 소진 → 경보 파일 생성 ---

test('claim push 3회 실패 → claim-push-failed.json + events/ 경보 생성', () => {
  withTmp((tmp) => {
    const { bare, cloneA, cloneB } = initSetup(tmp);
    const runnerHome = join(tmp, 'runner-home');
    mkdirSync(runnerHome, { recursive: true });

    // cloneB: 1개 커밋 (ahead 1)
    mkdirSync(join(cloneB, 'status', 'claims'), { recursive: true });
    writeFileSync(join(cloneB, 'status', 'claims', 'M2-9999-C.json'),
      '{"id":"M2-9999-C","hub":"m2","state":"started"}\n');
    writeFileSync(join(cloneB, 'status', 'hubs.json'), '{"hubs":{}}\n');
    g(cloneB, ['add', 'status/claims/M2-9999-C.json', 'status/hubs.json']);
    g(cloneB, ['commit', '-m', 'claim(m2): M2-9999-C started']);

    // cloneA: 3개 커밋 push
    for (let i = 1; i <= 3; i++) {
      mkdirSync(join(cloneA, 'status', 'claims'), { recursive: true });
      writeFileSync(join(cloneA, 'status', 'claims', `BLOCKER-${i}.json`),
        `{"id":"BLOCKER-${i}","state":"done"}\n`);
      g(cloneA, ['add', `status/claims/BLOCKER-${i}.json`]);
      g(cloneA, ['commit', '-m', `claim(m0): BLOCKER-${i} done`]);
    }
    g(cloneA, ['push', 'origin', 'HEAD:main']);

    // bare 를 readonly — 이후 push 를 모두 거절
    execFileSync('chmod', ['-R', 'a-w', bare]);

    const r = spawnSync(process.execPath, [join(cloneB, 'scripts', 'claim.mjs'), 'M2-9999-C', 'started'], {
      cwd: cloneB,
      env: {
        ...process.env,
        HOME: runnerHome,
        GIT_AUTHOR_NAME: 'Tester',
        GIT_AUTHOR_EMAIL: 'test@test.test',
        GIT_COMMITTER_NAME: 'Tester',
        GIT_COMMITTER_EMAIL: 'test@test.test',
      },
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: 60_000,
    });
    const stderr = r.stderr.toString();

    // 복원
    execFileSync('chmod', ['-R', 'u+w', bare]);

    // exit non-zero
    assert.notEqual(r.status, 0, `3회 실패 후 exit 0이면 안 됨:\n${stderr}`);

    // ~/.hub-runner/claim-push-failed.json 생성 (HOME=runnerHome → homedir()=runnerHome → ~/.hub-runner = runnerHome/.hub-runner)
    const alertFile = join(runnerHome, '.hub-runner', 'claim-push-failed.json');
    assert.ok(existsSync(alertFile), `claim-push-failed.json 미생성:\n${stderr}`);
    const alert = JSON.parse(readFileSync(alertFile, 'utf8'));
    assert.equal(alert.id, 'M2-9999-C');
    assert.ok(Date.parse(alert.claim_at) <= Date.parse(alert.at), 'claim_at = 못 올린 claim 의 시각');

    // events/runner-claim-push-failed-*.md 생성
    const eventsDir = join(cloneB, 'events');
    const eventFiles = existsSync(eventsDir) ? readdirSync(eventsDir) : [];
    assert.ok(
      eventFiles.some((f) => f.startsWith('runner-claim-push-failed-')),
      `events/runner-claim-push-failed-*.md 미생성 · files=${eventFiles.join(',')}`,
    );
  });
});

// --- 테스트 4: ahead 3 (서로 다른 ID) · behind 8 — 세 커밋 모두 origin 도달 (R0 재현) ---
// R0-1129-R inline 재현 스크립트를 테스트로 편입.

test('ahead-3 (서로 다른 ID) · behind 8 — 세 커밋 모두 origin 도달', () => {
  withTmp((tmp) => {
    const { bare, cloneA, cloneB } = initSetup(tmp);

    // cloneB: 3개 커밋 (각각 다른 ID, hubs.json 미포함)
    const aheadIds = ['M0-9999-X', 'M1-9999-Y', 'R0-9999-Z'];
    mkdirSync(join(cloneB, 'status', 'claims'), { recursive: true });
    for (const aheadId of aheadIds) {
      writeFileSync(
        join(cloneB, 'status', 'claims', `${aheadId}.json`),
        JSON.stringify({ id: aheadId, hub: 'm0', state: 'started', at: new Date().toISOString() }) + '\n',
      );
      g(cloneB, ['add', `status/claims/${aheadId}.json`]);
      g(cloneB, ['commit', '-m', `claim(m0): ${aheadId} started`]);
    }

    // origin: 8개 커밋 push (behind 8 시뮬레이션)
    mkdirSync(join(cloneA, 'status', 'claims'), { recursive: true });
    for (let i = 1; i <= 8; i++) {
      writeFileSync(join(cloneA, 'status', 'claims', `BEHIND-${i}.json`),
        JSON.stringify({ id: `BEHIND-${i}`, state: 'done' }) + '\n');
      g(cloneA, ['add', `status/claims/BEHIND-${i}.json`]);
      g(cloneA, ['commit', '-m', `claim: BEHIND-${i} done`]);
    }
    g(cloneA, ['push', 'origin', 'HEAD:main']);

    // 사전 확인: ahead=3
    const aheadStr = g(cloneB, ['rev-list', '--count', 'HEAD', '^origin/main']).trim();
    assert.equal(aheadStr, '3', `ahead != 3 (got ${aheadStr})`);

    // claim.mjs 실행 (새 ID)
    const r = runClaim(tmp, cloneB, 'M2-9999-W', 'started', 'test note');
    const stderr = r.stderr.toString();
    assert.equal(r.status, 0, `claim.mjs exit!=0:\n${stderr}`);

    // origin 에 ahead 3개 + 새 W 모두 도달 확인
    for (const aheadId of aheadIds) {
      const content = g(bare, ['show', `HEAD:status/claims/${aheadId}.json`]);
      assert.ok(JSON.parse(content).id === aheadId, `${aheadId} origin 미도달`);
    }
    const wContent = g(bare, ['show', 'HEAD:status/claims/M2-9999-W.json']);
    assert.equal(JSON.parse(wContent).id, 'M2-9999-W', 'M2-9999-W origin 미도달');
  });
});

// --- 테스트 5: staged status/ci/*.jsonl 보존 ---

test('staged status/ci/*.jsonl — rebase 복구 후 보존', () => {
  withTmp((tmp) => {
    const { bare, cloneA, cloneB } = initSetup(tmp);

    // origin: 3개 커밋 push (behind 시뮬레이션)
    mkdirSync(join(cloneA, 'status', 'claims'), { recursive: true });
    for (let i = 1; i <= 3; i++) {
      writeFileSync(join(cloneA, 'status', 'claims', `BLOCKER-CI-${i}.json`),
        JSON.stringify({ id: `BLOCKER-CI-${i}`, state: 'done' }) + '\n');
      g(cloneA, ['add', `status/claims/BLOCKER-CI-${i}.json`]);
      g(cloneA, ['commit', '-m', `claim: BLOCKER-CI-${i} done`]);
    }
    g(cloneA, ['push', 'origin', 'HEAD:main']);

    // cloneB: status/ci/*.jsonl 를 staged (커밋 안 된 상태)
    mkdirSync(join(cloneB, 'status', 'ci'), { recursive: true });
    const ciFile = join(cloneB, 'status', 'ci', 'M2-9999-V.jsonl');
    writeFileSync(ciFile, '{"event":"pick","at":"2026-11-29T10:00:00Z"}\n');
    g(cloneB, ['add', join('status', 'ci', 'M2-9999-V.jsonl')]);

    // 사전 확인: staged 상태 (ahead=0)
    const staged = g(cloneB, ['diff', '--cached', '--name-only']).trim();
    assert.ok(staged.includes('status/ci/M2-9999-V.jsonl'), `staged 확인 실패: ${staged}`);

    // claim.mjs 실행
    const r = runClaim(tmp, cloneB, 'M2-9999-V', 'started');
    const stderr = r.stderr.toString();
    assert.equal(r.status, 0, `claim.mjs exit!=0:\n${stderr}`);

    // ci 파일 여전히 존재 확인
    assert.ok(existsSync(ciFile), `staged ci/*.jsonl 파일이 복구 후 사라짐`);
  });
});

// --- 테스트 6: ahead-3 · hubs.json 포함 (구 코드 커밋) → rebase 충돌 자동 해소 · 세 커밋 도달 ---

test('ahead-3 hubs.json 충돌 자동 해소 — 세 커밋 모두 origin 도달', () => {
  withTmp((tmp) => {
    const { bare, cloneA, cloneB } = initSetup(tmp);

    // cloneB: 3개 커밋 (hubs.json 포함 — 구 코드 시뮬레이션)
    const aheadIds = ['M0-9999-X2', 'M1-9999-Y2', 'R0-9999-Z2'];
    mkdirSync(join(cloneB, 'status', 'claims'), { recursive: true });
    for (const aheadId of aheadIds) {
      writeFileSync(
        join(cloneB, 'status', 'claims', `${aheadId}.json`),
        JSON.stringify({ id: aheadId, state: 'started' }) + '\n',
      );
      writeFileSync(join(cloneB, 'status', 'hubs.json'),
        JSON.stringify({ hubs: { m0: { current_round: aheadId } } }) + '\n');
      g(cloneB, ['add', `status/claims/${aheadId}.json`, 'status/hubs.json']);
      g(cloneB, ['commit', '-m', `claim(m0): ${aheadId} started`]);
    }

    // origin: 3개 커밋 (다른 hubs.json 포함)
    mkdirSync(join(cloneA, 'status', 'claims'), { recursive: true });
    for (let i = 1; i <= 3; i++) {
      writeFileSync(join(cloneA, 'status', 'claims', `BLOCKER-H-${i}.json`),
        JSON.stringify({ id: `BLOCKER-H-${i}`, state: 'done' }) + '\n');
      writeFileSync(join(cloneA, 'status', 'hubs.json'),
        JSON.stringify({ hubs: { m0: { current_round: `BLOCKER-H-${i}` } } }) + '\n');
      g(cloneA, ['add', `status/claims/BLOCKER-H-${i}.json`, 'status/hubs.json']);
      g(cloneA, ['commit', '-m', `claim: BLOCKER-H-${i} done`]);
    }
    g(cloneA, ['push', 'origin', 'HEAD:main']);

    // claim.mjs 실행
    const r = runClaim(tmp, cloneB, 'M2-9999-W2', 'started');
    const stderr = r.stderr.toString();
    assert.equal(r.status, 0, `claim.mjs exit!=0:\n${stderr}`);

    // origin 에 ahead 3개 모두 도달 확인
    for (const aheadId of aheadIds) {
      const content = g(bare, ['show', `HEAD:status/claims/${aheadId}.json`]);
      assert.equal(JSON.parse(content).id, aheadId, `${aheadId} origin 미도달`);
    }
    const wContent = g(bare, ['show', 'HEAD:status/claims/M2-9999-W2.json']);
    assert.equal(JSON.parse(wContent).id, 'M2-9999-W2', 'M2-9999-W2 origin 미도달');
  });
});

// --- 테스트 7: hubs.json 외 충돌 → abort + exit 1 + 경보 (아무것도 삭제 안 됨) ---

test('hubs.json 외 충돌 → abort + exit 1 + 경보 (아무것도 삭제 안 됨)', () => {
  withTmp((tmp) => {
    const { bare, cloneA, cloneB } = initSetup(tmp);

    // cloneB: SHARED.json 의 한 버전 커밋 (ahead 1)
    mkdirSync(join(cloneB, 'status', 'claims'), { recursive: true });
    const sharedCloneB = join(cloneB, 'status', 'claims', 'SHARED.json');
    writeFileSync(sharedCloneB, JSON.stringify({ id: 'SHARED', state: 'started', ver: 'cloneB' }) + '\n');
    g(cloneB, ['add', 'status/claims/SHARED.json']);
    g(cloneB, ['commit', '-m', 'claim: SHARED cloneB']);

    // origin: SHARED.json 의 다른 버전 push (충돌 유발)
    mkdirSync(join(cloneA, 'status', 'claims'), { recursive: true });
    writeFileSync(join(cloneA, 'status', 'claims', 'SHARED.json'),
      JSON.stringify({ id: 'SHARED', state: 'done', ver: 'cloneA' }) + '\n');
    g(cloneA, ['add', 'status/claims/SHARED.json']);
    g(cloneA, ['commit', '-m', 'claim: SHARED cloneA']);
    g(cloneA, ['push', 'origin', 'HEAD:main']);

    // claim.mjs 실행 — SHARED.json 충돌 → exit 1
    const r = runClaim(tmp, cloneB, 'M2-9999-Q', 'started');
    const stderr = r.stderr.toString();
    assert.notEqual(r.status, 0, `non-hubs 충돌 시 exit 0 이면 안 됨:\n${stderr}`);

    // SHARED.json 삭제 안 됨 (cloneB 버전 유지)
    assert.ok(existsSync(sharedCloneB), 'SHARED.json 이 abort 중 삭제됨');

    // 경보 파일 생성 확인
    const runnerHome = join(tmp, 'runner-home');
    const alertFile = join(runnerHome, '.hub-runner', 'claim-push-failed.json');
    assert.ok(existsSync(alertFile), `claim-push-failed.json 미생성:\n${stderr}`);
    const alert = JSON.parse(readFileSync(alertFile, 'utf8'));
    assert.equal(alert.id, 'M2-9999-Q');

    // events/ 경보 파일 생성 확인
    const eventsDir = join(cloneB, 'events');
    const eventFiles = existsSync(eventsDir) ? readdirSync(eventsDir) : [];
    assert.ok(
      eventFiles.some((f) => f.startsWith('runner-claim-push-failed-')),
      `events/runner-claim-push-failed-*.md 미생성 · files=${eventFiles.join(',')}`,
    );
  });
});

console.log('\n=== claim-push-recover.test 완료 ===\n');
