// scripts/__tests__/hub-runner-sim-procs-cleanup.test.mjs — M1-1207-J
// cleanupSimProcsAsync 실측 테스트:
//   임시 HOME 에서 임시 포트(8300번대) 로 sleep 서브프로세스를 띄우고
//   sim-procs 기록 파일을 쓴 뒤 cleanup 호출 → 프로세스/파일 0 인지 확인.
// 안전: Kyu 슬롯(8094/8095) · hub 불일치 파일은 skip 되는지도 확인.
//
// 실행: node --test scripts/__tests__/hub-runner-sim-procs-cleanup.test.mjs

import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const RUNNER_ABS = path.resolve(__dirname, '..', 'hub-runner-v8.11.mjs');
const runnerMod = await import(RUNNER_ABS);

function spawnSleep() {
  const child = spawn('/bin/sh', ['-c', 'sleep 60'], { stdio: 'ignore', detached: false });
  child.unref();
  return child.pid;
}

function alive(pid) {
  try { process.kill(pid, 0); return true; } catch { return false; }
}

function writeRecord(dir, hub, spPort, simPort, pids) {
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${hub}-${spPort}.json`);
  const rec = {
    hub,
    sp_port: String(spPort),
    sim_port: String(simPort),
    started_at: new Date().toISOString(),
    source: 'test',
    pids,
  };
  fs.writeFileSync(file, JSON.stringify(rec, null, 2) + '\n', 'utf8');
  return file;
}

test('cleanupSimProcsAsync · 허브 소유 프로세스 정리 · 파일 삭제', { timeout: 20_000 }, async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sim-procs-cleanup-'));
  try {
    const pidBoot = spawnSleep();
    const pidServe = spawnSleep();
    const file = writeRecord(tmp, 'tst', 8301, 8311, { boot: pidBoot, serve: pidServe });

    assert.ok(alive(pidBoot), 'boot pid 살아있어야 함');
    assert.ok(alive(pidServe), 'serve pid 살아있어야 함');

    const logs = [];
    const summary = await runnerMod.cleanupSimProcsAsync('tst', {
      dir: tmp,
      log: (m) => logs.push(m),
      graceMs: 500,
    });

    assert.equal(summary.files, 1, 'files=1');
    assert.equal(summary.skipped.length, 0, 'skipped 없어야 함');
    assert.ok(summary.killed.length >= 2, `killed >= 2 (got ${summary.killed.length})`);
    await new Promise((r) => setTimeout(r, 300));
    assert.ok(!alive(pidBoot), 'boot pid 종료되어야 함');
    assert.ok(!alive(pidServe), 'serve pid 종료되어야 함');
    assert.ok(!fs.existsSync(file), '기록 파일 삭제되어야 함');
    assert.ok(logs.some((l) => l.includes('sim-procs 정리') && l.includes('hub=tst')),
      `로그 1줄 확인 (got: ${logs.join(' | ')})`);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('cleanupSimProcsAsync · Kyu 슬롯 포트(8094/8095) 보호 · skip', { timeout: 10_000 }, async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sim-procs-protected-'));
  let pidBoot;
  try {
    pidBoot = spawnSleep();
    writeRecord(tmp, 'tst', 8094, 8095, { boot: pidBoot });

    assert.ok(alive(pidBoot), 'boot pid 살아있어야 함');

    const summary = await runnerMod.cleanupSimProcsAsync('tst', {
      dir: tmp,
      graceMs: 200,
    });

    assert.equal(summary.files, 1);
    assert.equal(summary.killed.length, 0, 'killed 없어야 함 (Kyu 포트 보호)');
    assert.equal(summary.skipped.length, 1, 'skipped=1');
    assert.match(summary.skipped[0].reason, /protected-port/);
    assert.ok(alive(pidBoot), '보호 포트 pid 는 유지되어야 함');
  } finally {
    try { process.kill(pidBoot, 9); } catch { /* noop */ }
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('cleanupSimProcsAsync · hub 불일치 파일 skip', { timeout: 10_000 }, async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sim-procs-hubmismatch-'));
  let pidBoot;
  try {
    pidBoot = spawnSleep();
    const file = path.join(tmp, 'tst-8302.json');
    fs.writeFileSync(file, JSON.stringify({
      hub: 'other',
      sp_port: '8302',
      sim_port: '8312',
      pids: { boot: pidBoot },
    }) + '\n', 'utf8');

    const summary = await runnerMod.cleanupSimProcsAsync('tst', {
      dir: tmp,
      graceMs: 200,
    });

    assert.equal(summary.files, 1);
    assert.equal(summary.killed.length, 0);
    assert.equal(summary.skipped.length, 1);
    assert.match(summary.skipped[0].reason, /hub-mismatch/);
    assert.ok(alive(pidBoot), 'hub 불일치면 pid 유지');
    assert.ok(fs.existsSync(file), 'hub 불일치면 파일도 유지');
  } finally {
    try { process.kill(pidBoot, 9); } catch { /* noop */ }
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('cleanupSimProcsAsync · 다른 허브 prefix 파일 무시', { timeout: 10_000 }, async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sim-procs-otherhub-'));
  let pidBoot;
  try {
    pidBoot = spawnSleep();
    const file = writeRecord(tmp, 'm2', 8091, 8195, { boot: pidBoot });

    const summary = await runnerMod.cleanupSimProcsAsync('tst', {
      dir: tmp,
      graceMs: 200,
    });

    assert.equal(summary.files, 0, '다른 허브 파일은 집계 안 됨');
    assert.equal(summary.killed.length, 0);
    assert.ok(alive(pidBoot), '다른 허브 pid 는 유지되어야 함');
    assert.ok(fs.existsSync(file), '다른 허브 파일은 유지되어야 함');
  } finally {
    try { process.kill(pidBoot, 9); } catch { /* noop */ }
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('cleanupSimProcsAsync · 없는 pid 는 killed 에 안 들어감', { timeout: 10_000 }, async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sim-procs-deadpid-'));
  try {
    writeRecord(tmp, 'tst', 8303, 8313, { boot: 999999 });

    const summary = await runnerMod.cleanupSimProcsAsync('tst', {
      dir: tmp,
      graceMs: 100,
      alive: () => false,
    });

    assert.equal(summary.files, 1);
    assert.equal(summary.killed.length, 0, 'alive=false 라 killed 0');
    assert.ok(!fs.existsSync(path.join(tmp, 'tst-8303.json')), '파일은 삭제');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
