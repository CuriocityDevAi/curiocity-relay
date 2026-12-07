// scripts/__tests__/hub-runner-symlink-main.test.mjs — M1-1207-H
// launchd 심링크 실행 재현 테스트:
//   임시 디렉터리에 심링크 생성 → node <심링크> --all --once --dry-run 실행 →
//   stderr 첫 줄에 "시작 · v8.11" 이 있는지 확인.
// 실행: node --test scripts/__tests__/hub-runner-symlink-main.test.mjs

import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const RUNNER_ABS = path.resolve(__dirname, '..', 'hub-runner-v8.11.mjs');

test('심링크로 실행해도 IS_MAIN=true · 시작 로그 출력', { timeout: 30_000 }, () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hub-runner-symlink-'));
  const symlink = path.join(tmpDir, 'hub-runner.mjs');
  try {
    fs.symlinkSync(RUNNER_ABS, symlink);

    const result = spawnSync(process.execPath, [symlink, '--all', '--once', '--dry-run'], {
      timeout: 20_000,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    const stderr = result.stderr || '';
    const lines = stderr.split('\n').filter(Boolean);

    // IS_MAIN=false 이면 아무것도 실행되지 않고 exit 0 (로그 없음).
    // IS_MAIN=true 이면 loop() 가 실행되어 "시작 · v8.11" 을 출력.
    assert.ok(
      lines.length > 0,
      `stderr 출력 없음 — IS_MAIN=false 로 추정 (exit=${result.status})\n첫 출력: ${lines[0] || '(없음)'}`,
    );

    const startLine = lines[0];
    assert.match(
      startLine,
      /시작 · v8\.11/,
      `첫 줄에 "시작 · v8.11" 없음\n실제 첫 줄: ${startLine}`,
    );

    // tick 1회 로그 확인 (최소 2줄)
    assert.ok(
      lines.length >= 2,
      `tick 로그 없음 — 첫 줄 이후 출력 없음\n전체 stderr:\n${stderr.slice(0, 500)}`,
    );
  } finally {
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch { /* noop */ }
  }
});

test('심링크 실행 — 사용법 오류(exit 2) 아님', { timeout: 20_000 }, () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hub-runner-symlink-'));
  const symlink = path.join(tmpDir, 'hub-runner.mjs');
  try {
    fs.symlinkSync(RUNNER_ABS, symlink);

    const result = spawnSync(process.execPath, [symlink, '--all', '--once', '--dry-run'], {
      timeout: 20_000,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    // exit 2 는 IS_MAIN=true 이지만 플래그 없는 경우 (여기서는 --all 이 있으므로 발생 안 해야 함).
    assert.notEqual(result.status, 2, '사용법 오류(exit 2) 발생 — 플래그 처리 문제');
  } finally {
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch { /* noop */ }
  }
});
