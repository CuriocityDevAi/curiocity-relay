// scripts/__tests__/hub-runner-symlink-main.test.mjs — M1-1207-H
// launchd 심링크 실행 재현 테스트:
//   임시 디렉터리에 심링크 생성 → node <심링크> --all --once --dry-run 실행 →
//   stderr 첫 줄에 "시작 · v8.11" 이 있는지 확인.
// M1-1211-J: 러너를 실 HOME·실 리포에서 띄우지 않는다 — 임시 HOME + scripts/ 사본 임시 리포.
//   (12-11 20:53 이 테스트가 ~/.hub-runner/bin/hub-runner.mjs 를 worktree 로 바꿨고 main-guard 가 worktree 를 되돌림)
// 실행: node --test scripts/__tests__/hub-runner-symlink-main.test.mjs

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync, execFileSync } from 'node:child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// 임시 HOME + 임시 리포. origin/main 의 러너가 디스크와 다르게 → self-update 가 "변화 감지" 할 조건.
const SANDBOX = fs.mkdtempSync(path.join(os.tmpdir(), 'hub-runner-sandbox-'));
const SANDBOX_HOME = path.join(SANDBOX, 'home');
const SANDBOX_REPO = path.join(SANDBOX, 'repo');
const RUNNER_ABS = path.join(SANDBOX_REPO, 'scripts', 'hub-runner-v8.11.mjs');
const ENV = {
  HUB_RUNNER_MACHINE_NAME: 'AIR-M1', // R0-1219-FB: 어느 기기에서 돌려도 Air 로 시험
  ...process.env, HOME: SANDBOX_HOME,
  GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@t',
};

before(() => {
  fs.mkdirSync(SANDBOX_HOME, { recursive: true });
  fs.cpSync(path.resolve(__dirname, '..'), path.join(SANDBOX_REPO, 'scripts'), { recursive: true });
  fs.mkdirSync(path.join(SANDBOX_REPO, 'status'));
  fs.copyFileSync(path.resolve(__dirname, '..', '..', 'status', 'runner-config.json'), path.join(SANDBOX_REPO, 'status', 'runner-config.json'));
  const git = (...args) => execFileSync('git', ['-C', SANDBOX_REPO, ...args], { env: ENV, stdio: 'pipe' });
  git('init', '-q', '-b', 'main');
  const original = fs.readFileSync(RUNNER_ABS);
  fs.appendFileSync(RUNNER_ABS, '\n// newer origin\n');
  git('add', '-A'); git('commit', '-qm', 'origin');
  git('update-ref', 'refs/remotes/origin/main', 'HEAD');
  fs.writeFileSync(RUNNER_ABS, original);
  git('commit', '-qam', 'disk');
});
after(() => { fs.rmSync(SANDBOX, { recursive: true, force: true }); });

test('심링크로 실행해도 IS_MAIN=true · 시작 로그 출력', { timeout: 30_000 }, () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hub-runner-symlink-'));
  const symlink = path.join(tmpDir, 'hub-runner.mjs');
  try {
    fs.symlinkSync(RUNNER_ABS, symlink);

    const result = spawnSync(process.execPath, [symlink, '--all', '--once', '--dry-run'], {
      timeout: 20_000,
      encoding: 'utf8',
      env: ENV,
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
      env: ENV,
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    // exit 2 는 IS_MAIN=true 이지만 플래그 없는 경우 (여기서는 --all 이 있으므로 발생 안 해야 함).
    assert.notEqual(result.status, 2, '사용법 오류(exit 2) 발생 — 플래그 처리 문제');
  } finally {
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch { /* noop */ }
  }
});

test('--dry-run 은 실행 링크(hub-runner.mjs · ci-watch.mjs)를 만들거나 바꾸지 않는다', { timeout: 90_000 }, () => {
  const result = spawnSync(process.execPath, [RUNNER_ABS, '--all', '--once', '--dry-run'], {
    timeout: 80_000, encoding: 'utf8', env: ENV, stdio: ['ignore', 'pipe', 'pipe'],
  });
  assert.match(result.stderr || '', /시작 · v8\.11/);
  for (const name of ['hub-runner.mjs', 'ci-watch.mjs']) {
    const link = path.join(SANDBOX_HOME, '.hub-runner', 'bin', name);
    assert.throws(() => fs.lstatSync(link), /ENOENT/, `${name} 링크가 생김`);
  }
});
