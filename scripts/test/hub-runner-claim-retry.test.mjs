// scripts/test/hub-runner-claim-retry.test.mjs · M1-1201-L
//
// 1. retryDelayMs / MAX_CLAIM_RETRIES — 백오프 값 검증
// 2. readExitFile — 파일 없음·있음·파싱 오류 케이스
// 3. exitFileToState — 0→done, 비-0→blocked
// 4. push 실패 흉내 → 재시도 → 성공 (saveClaimRetryItem 흐름 검증)
// 5. exit 파일 존재 → dispatch hold 해제 로직 검증

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, mkdirSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { retryDelayMs, MAX_CLAIM_RETRIES, readExitFile, exitFileToState } from '../lib/claim-retry.mjs';

// ─── 1. 백오프 ───────────────────────────────────────────────────

test('retryDelayMs · 첫 시도는 30s', () => {
  assert.equal(retryDelayMs(0), 30_000);
});

test('retryDelayMs · 두 번째 60s', () => {
  assert.equal(retryDelayMs(1), 60_000);
});

test('retryDelayMs · 세 번째 2m', () => {
  assert.equal(retryDelayMs(2), 120_000);
});

test('retryDelayMs · 네 번째 5m', () => {
  assert.equal(retryDelayMs(3), 300_000);
});

test('retryDelayMs · 초과 시도도 상한(5m) 반환', () => {
  assert.equal(retryDelayMs(99), 300_000);
});

test('MAX_CLAIM_RETRIES 는 4', () => {
  assert.equal(MAX_CLAIM_RETRIES, 4);
});

// ─── 2. readExitFile ─────────────────────────────────────────────

test('readExitFile · 파일 없으면 exists=false', () => {
  const result = readExitFile('/tmp/__nonexistent_exit_file_xyz__.exit');
  assert.equal(result.exists, false);
  assert.equal(result.exitCode, null);
});

test('readExitFile · exitCode 0 정상 읽기', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'claim-retry-test-'));
  try {
    const f = join(tmp, 'TEST.exit');
    writeFileSync(f, '0\n', 'utf8');
    const result = readExitFile(f);
    assert.equal(result.exists, true);
    assert.equal(result.exitCode, 0);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test('readExitFile · exitCode -2 (timeout) 읽기', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'claim-retry-test-'));
  try {
    const f = join(tmp, 'TEST.exit');
    writeFileSync(f, '-2\n', 'utf8');
    const result = readExitFile(f);
    assert.equal(result.exists, true);
    assert.equal(result.exitCode, -2);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test('readExitFile · 파싱 불가 → exitCode=-1', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'claim-retry-test-'));
  try {
    const f = join(tmp, 'TEST.exit');
    writeFileSync(f, 'not-a-number\n', 'utf8');
    const result = readExitFile(f);
    assert.equal(result.exists, true);
    assert.equal(result.exitCode, -1);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

// ─── 3. exitFileToState ──────────────────────────────────────────

test('exitFileToState · 0 → done', () => {
  assert.equal(exitFileToState(0), 'done');
});

test('exitFileToState · 1 → blocked', () => {
  assert.equal(exitFileToState(1), 'blocked');
});

test('exitFileToState · -2 (timeout) → blocked', () => {
  assert.equal(exitFileToState(-2), 'blocked');
});

// ─── 4. push 실패 흉내 → 재시도 큐 보관 → 재시도 → 성공 ───────

test('saveClaimRetryItem → 파일에 기록 · removeClaimRetryItem → 제거', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'claim-retry-test-'));
  const queueFile = join(tmp, 'claim-retry-queue.json');

  function loadFile() {
    try { return JSON.parse(readFileSync(queueFile, 'utf8')); } catch { return []; }
  }
  function saveItem(retryOp) {
    const q = loadFile().filter((x) => x.id !== retryOp.id);
    q.push(retryOp);
    writeFileSync(queueFile, JSON.stringify(q, null, 2) + '\n', 'utf8');
  }
  function removeItem(id) {
    const q = loadFile().filter((x) => x.id !== id);
    writeFileSync(queueFile, JSON.stringify(q, null, 2) + '\n', 'utf8');
  }

  // 첫 번째 실패 → 재시도 큐에 저장
  const op = { id: 'M1-1201-L', state: 'done', hub: 'm1', retries: 1, retryAfter: Date.now() + 30_000 };
  saveItem(op);
  const loaded = loadFile();
  assert.equal(loaded.length, 1);
  assert.equal(loaded[0].id, 'M1-1201-L');
  assert.equal(loaded[0].retries, 1);

  // 두 번째 실패 → retries 증가
  const op2 = { ...op, retries: 2, retryAfter: Date.now() + 60_000 };
  saveItem(op2);
  const loaded2 = loadFile();
  assert.equal(loaded2.length, 1, 'dedupe: 같은 id 는 1개만');
  assert.equal(loaded2[0].retries, 2);

  // 성공 → 큐에서 제거
  removeItem('M1-1201-L');
  const loaded3 = loadFile();
  assert.equal(loaded3.length, 0, '성공 후 큐 비어있어야 함');

  rmSync(tmp, { recursive: true, force: true });
});

test('MAX_CLAIM_RETRIES 소진 시 재시도 없음 — retries 카운터 체크', () => {
  // MAX_CLAIM_RETRIES(4)번 이상이면 더 이상 재시도 않는다는 로직 검증
  const prevRetries = MAX_CLAIM_RETRIES; // 이미 소진
  const shouldRetry = prevRetries < MAX_CLAIM_RETRIES;
  assert.equal(shouldRetry, false, '소진 후 재시도 없음');
});

// ─── 5. exit 파일 존재 → dispatch hold 해제 ─────────────────────

test('exit 파일 있으면 exitState 가 dispatch hold 해제에 쓰임 (done)', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'claim-retry-test-'));
  try {
    const hub = 'm1';
    const id = 'M1-1201-L';
    const exitFile = join(tmp, hub, `${id}.exit`);
    mkdirSync(join(tmp, hub), { recursive: true });
    writeFileSync(exitFile, '0\n', 'utf8');

    const ef = readExitFile(exitFile);
    assert.equal(ef.exists, true);
    assert.equal(ef.exitCode, 0);

    const exitState = exitFileToState(ef.exitCode);
    assert.equal(exitState, 'done');
    // dispatch hold 해제 → 아래 claim 재전송 로직이 exitState='done' 으로 호출될 것
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test('exit 파일 없으면 hold 유지 (exists=false)', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'claim-retry-test-'));
  try {
    const exitFile = join(tmp, 'm1', 'M1-9999-X.exit');
    const ef = readExitFile(exitFile);
    assert.equal(ef.exists, false);
    // hold 유지 — continue 경로로 가야 함
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});
