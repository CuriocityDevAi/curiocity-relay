// scripts/__tests__/hub-runner-timeout-job-procs.test.mjs — M2-1217-A (b)
// 60분 끊기(시험에서는 1.5초) 때 일감이 띄운 실행기(화면 서버 흉내)가 살아 남는지.
//
// 흉내:
//   가짜 claude = node 프로세스. 러너처럼 HUB_RUNNER_JOB · HUB_RUNNER_HUB · REPORT_PATH 를 env 로 받는다.
//   가짜 claude 는 Claude Code Bash 도구처럼 새 프로세스 그룹(detached) 으로 sh 를 띄우고,
//   sh 는 `sleep &` 두 개(화면 서버 · 재생기 흉내)를 뒤에 남기고 곧바로 끝난다 → 부모 없는 고아.
//   끊김은 waitForLandingAwake(실제 착지 대기 함수) 의 timeout → onTimeout 에서 가짜 claude 에 SIGINT.
//   그 뒤 러너의 일감 종료 정리 cleanupAfterJobEnd 를 부른다.
// 확인:
//   ① 그 일감의 프로세스 그룹이 모두 사라짐
//   ② 다른 일감(같은 허브 · 다른 ID) 프로세스는 살아 있음
//   ③ 표시 env 가 없는 같은 허브 프로세스는 살아 있음
//   ④ 끊김이 아닌 끝(done)에는 건드리지 않음
//
// 실행: node --test scripts/__tests__/hub-runner-timeout-job-procs.test.mjs

import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'm2-1217-a-b-'));
process.env.HOME = TMP;
const RUNNER_ABS = path.resolve(__dirname, '..', 'hub-runner-v8.11.mjs');
const { cleanupAfterJobEnd } = await import(RUNNER_ABS);
const { waitForLandingAwake } = await import(path.resolve(__dirname, '..', 'lib', 'land-detect-v2.mjs'));

const HUB = 'zz';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function alive(pid) {
  try { process.kill(pid, 0); return true; } catch { return false; }
}

function pgidOf(pid) {
  try {
    return Number(execFileSync('ps', ['-o', 'pgid=', '-p', String(pid)]).toString().trim());
  } catch { return null; }
}

// 가짜 claude: Bash 도구처럼 새 프로세스 그룹 두 개를 만든다.
//   그룹 A: sh 가 `run.sh 흉내(sh → node 재생기)` 와 `node 화면 서버` 를 & 로 띄우고 곧바로 끝남 → 리더 없는 고아 그룹.
//   그룹 B: sh(시스템 실행 파일이라 env 가 ps 에 안 보임) 가 리더로 살아 있으면서 node 를 앞에서 돌림.
// 고아 pid 를 pidFile 에 적은 뒤 SIGINT 를 기다린다.
const NODE_SERVER = `${process.execPath} -e 'setInterval(()=>{},1000)'`;
function startFakeClaude(id, pidFile) {
  const reportPath = path.join(TMP, '.hub-runner', 'reports', HUB, id, 'report.md');
  const groupA = `(/bin/sh -c "${NODE_SERVER.replace(/"/g, '\\"')} & wait") & echo $! >> ${pidFile}; ${NODE_SERVER} & echo $! >> ${pidFile}; exit 0`;
  const groupB = `echo $$ >> ${pidFile}; ${NODE_SERVER}; true`;
  const script = `
    const { spawn } = require('node:child_process');
    for (const cmd of ${JSON.stringify([groupA, groupB])}) {
      const sh = spawn('/bin/sh', ['-c', cmd], { detached: true, stdio: 'ignore' });
      sh.unref();
    }
    process.on('SIGINT', () => process.exit(130));
    setInterval(() => {}, 1000);
  `;
  const child = spawn(process.execPath, ['-e', script], {
    env: { ...process.env, HUB_RUNNER_JOB: id, HUB_RUNNER_HUB: HUB, REPORT_PATH: reportPath },
    stdio: 'ignore',
    detached: true,
  });
  child.unref();
  return child;
}

async function readPids(file) {
  for (let i = 0; i < 50; i++) {
    try {
      const pids = fs.readFileSync(file, 'utf8').trim().split('\n').map(Number).filter(Boolean);
      if (pids.length >= 3) return pids;
    } catch { /* noop */ }
    await sleep(100);
  }
  throw new Error('고아 pid 기록 없음');
}

function killGroup(pid) {
  const g = pgidOf(pid);
  if (g && g > 1) { try { process.kill(-g, 'SIGKILL'); } catch { /* noop */ } }
  try { process.kill(pid, 'SIGKILL'); } catch { /* noop */ }
}

async function timeoutLanding(fakeClaude) {
  return waitForLandingAwake({
    reportExists: () => false,
    readClaim: () => null,
    getHead: () => 'h0',
    fetchOriginReport: () => false,
    timeoutMs: 1500,
    pollMs: 100,
    sigkillGraceMs: 200,
    onTimeout: () => { try { process.kill(fakeClaude.pid, 'SIGINT'); } catch { /* noop */ } },
  });
}

test('끊김: 일감이 띄운 고아 프로세스 그룹까지 모두 꺼진다 · 다른 프로세스는 산다', async () => {
  const id = `M9-TEST-${process.pid}`;
  const otherId = `M9-OTHER-${process.pid}`;
  const pidFile = path.join(TMP, `${id}.pids`);
  const otherPidFile = path.join(TMP, `${otherId}.pids`);
  const claude = startFakeClaude(id, pidFile);
  const other = startFakeClaude(otherId, otherPidFile);
  // 표시 env 없는 같은 허브 프로세스(예: 허브 pane 셸).
  const bystander = spawn('/bin/sh', ['-c', 'sleep 300'], {
    env: { ...process.env, HUB_RUNNER_HUB: HUB }, stdio: 'ignore', detached: true,
  });
  bystander.unref();
  try {
    const orphans = await readPids(pidFile);
    const otherOrphans = await readPids(otherPidFile);
    await sleep(200);
    const orphanGroups = orphans.map(pgidOf);
    assert.ok(orphanGroups.every((g) => g && g !== pgidOf(claude.pid)), '고아는 claude 와 다른 프로세스 그룹');

    const landing = await timeoutLanding(claude);
    assert.equal(landing.timedOut, true, '착지 대기가 끊김으로 끝나야 함');
    await sleep(300);
    assert.equal(alive(claude.pid), false, '가짜 claude 는 SIGINT 로 끝남');
    assert.ok(orphans.every(alive), '정리 전: 고아(화면 서버 흉내)가 살아 있음 = 고장 재현');

    const r = await cleanupAfterJobEnd({
      hub: HUB, id, timedOut: true, simOpts: { dir: path.join(TMP, 'sim-procs') },
    });
    await sleep(300);
    const left = orphans.filter(alive);
    assert.deepEqual(left, [], `끊긴 일감의 고아가 남음: ${left.join(',')} · 결과=${JSON.stringify(r?.jobProcs)}`);
    assert.ok(otherOrphans.every(alive), '다른 일감 프로세스는 살아 있어야 함');
    assert.ok(alive(other.pid), '다른 일감 claude 는 살아 있어야 함');
    assert.ok(alive(bystander.pid), '표시 없는 같은 허브 프로세스는 살아 있어야 함');
    assert.ok(alive(process.pid));
  } finally {
    for (const f of [pidFile, otherPidFile]) {
      try { fs.readFileSync(f, 'utf8').trim().split('\n').map(Number).filter(Boolean).forEach(killGroup); } catch { /* noop */ }
    }
    [claude.pid, other.pid, bystander.pid].forEach(killGroup);
  }
});

test('끊김이 아닌 끝(done) 에는 일감 프로세스를 건드리지 않는다', async () => {
  const id = `M9-DONE-${process.pid}`;
  const pidFile = path.join(TMP, `${id}.pids`);
  const claude = startFakeClaude(id, pidFile);
  try {
    const orphans = await readPids(pidFile);
    await cleanupAfterJobEnd({ hub: HUB, id, timedOut: false, simOpts: { dir: path.join(TMP, 'sim-procs') } });
    await sleep(300);
    assert.ok(orphans.every(alive), 'done 에서는 고아를 끄지 않음(종전 동작 유지)');
    assert.ok(alive(claude.pid));
  } finally {
    try { fs.readFileSync(pidFile, 'utf8').trim().split('\n').map(Number).filter(Boolean).forEach(killGroup); } catch { /* noop */ }
    killGroup(claude.pid);
  }
});
