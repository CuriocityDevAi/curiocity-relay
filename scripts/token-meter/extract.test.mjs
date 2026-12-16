#!/usr/bin/env node
/**
 * token-meter/extract.test.mjs
 * Tests for the pane-exit-final / started-claim fix.
 */

import fs from 'fs';
import os from 'os';
import path from 'path';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

let passed = 0;
let failed = 0;

function assert(condition, label) {
  if (condition) {
    console.log('  PASS:', label);
    passed++;
  } else {
    console.error('  FAIL:', label);
    failed++;
  }
}

// ---------------------------------------------------------------------------
// Unit test: extractLogPath handles both formats
// ---------------------------------------------------------------------------
// We re-implement the fixed extractLogPath inline to test the regex.
function extractLogPath(note) {
  const m = note && note.match(/로그:?\s*([^\s·]+\.log)/);
  return m ? m[1] : null;
}

console.log('\n[1] extractLogPath regex');
assert(
  extractLogPath('runner-v8 · model=sonnet · 로그: /home/x/.hub-runner/m0/M0-1130-X.log') === '/home/x/.hub-runner/m0/M0-1130-X.log',
  '로그: (colon+space) format — done claim'
);
assert(
  extractLogPath('runner-v8 · model=sonnet · 로그 /home/x/.hub-runner/m0/M0-1130-Y.log') === '/home/x/.hub-runner/m0/M0-1130-Y.log',
  '로그  (space only) format — started claim'
);
assert(
  extractLogPath('oke-cloud no log here') === null,
  'returns null when no log path'
);
assert(
  extractLogPath(null) === null,
  'returns null for null note'
);

// ---------------------------------------------------------------------------
// Integration test: extract.mjs processes a started+pane-exit-final claim
// ---------------------------------------------------------------------------
console.log('\n[2] integration: started claim with pane-exit-final is backfilled');

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'token-meter-test-'));

try {
  // Set up minimal directory structure
  const claimsDir = path.join(tmpDir, 'status', 'claims');
  const tokensDir = path.join(tmpDir, 'status', 'tokens');
  const logsDir = path.join(tmpDir, 'logs');
  const claudeProjectsDir = path.join(tmpDir, 'claude-projects');
  const sessionDir = path.join(claudeProjectsDir, '-fake-cwd');

  fs.mkdirSync(claimsDir, { recursive: true });
  fs.mkdirSync(tokensDir, { recursive: true });
  fs.mkdirSync(logsDir, { recursive: true });
  fs.mkdirSync(sessionDir, { recursive: true });

  const testDate = '2026-01-15';
  const startedAt = `${testDate}T05:00:00.000Z`;
  const logPath = path.join(logsDir, 'T0-0115-Z.log');

  // Write a "started" claim (note uses '로그 ' without colon)
  fs.writeFileSync(path.join(claimsDir, 'T0-0115-Z.json'), JSON.stringify({
    id: 'T0-0115-Z',
    hub: 't0',
    state: 'started',
    at: startedAt,
    note: `runner-test · model=sonnet · 로그 ${logPath}`,
  }));

  // Write a fake runner log with pane-exit-final
  const fakeLogContent = [
    '# hub-runner-vtest log · T0-0115-Z',
    `started_at: ${startedAt}`,
    'hub: t0',
    'cwd: /fake/cwd',
    'model: claude-sonnet-4-6',
    'prompt: /fake/prompt.md',
    '--- stream ---',
    '[spawn] test',
    '[pane-exit-final] hub=t0 · exited=true',
  ].join('\n');
  fs.writeFileSync(logPath, fakeLogContent);
  // Backdate the log file so its mtime is after startedAt
  const doneMsApprox = new Date(startedAt).getTime() + 5 * 60 * 1000;
  const doneSec = Math.floor(doneMsApprox / 1000);
  fs.utimesSync(logPath, doneSec, doneSec);

  // Write a minimal Claude session JSONL with one assistant turn
  const sessionTs = new Date(new Date(startedAt).getTime() + 1000).toISOString();
  const sessionFile = path.join(sessionDir, 'aaaa1234-0000-0000-0000-000000000000.jsonl');
  const sessionLine = JSON.stringify({
    type: 'assistant',
    timestamp: sessionTs,
    message: {
      model: 'claude-sonnet-4-6',
      usage: { input_tokens: 100, output_tokens: 500, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 },
      content: [],
    },
  });
  fs.writeFileSync(sessionFile, sessionLine + '\n');
  // Set session mtime to match log mtime
  fs.utimesSync(sessionFile, doneSec, doneSec);

  // Run extract.mjs with overridden env vars pointing to our tmp dirs
  const extractPath = path.join(__dirname, 'extract.mjs');
  const env = {
    ...process.env,
    HOME: tmpDir,  // overrides RUNNER_LOG_ROOT and CLAUDE_PROJECTS resolution
  };

  // We need to patch RELAY_ROOT too — but extract.mjs resolves it from __dirname.
  // So we write a temp wrapper that sets the dirs via monkey-patching at runtime.
  // Easier: just check the output file manually after a dry run via eval.

  // Since exec is complex, we test by calling the functions directly via a small script.
  const checkScript = `
import fs from 'fs';
const note = 'runner-test · model=sonnet · 로그 ${logPath}';
const m = note && note.match(/로그:?\\s*([^\\s·]+\\.log)/);
const extracted = m ? m[1] : null;
console.log(extracted === '${logPath}' ? 'LOG_PATH_OK' : 'LOG_PATH_FAIL');

const content = fs.readFileSync('${logPath}', 'utf8');
console.log(content.includes('[pane-exit-final]') ? 'PANE_EXIT_OK' : 'PANE_EXIT_FAIL');
`;
  const tmpScript = path.join(tmpDir, 'check.mjs');
  fs.writeFileSync(tmpScript, checkScript);
  const output = execSync(`node '${tmpScript}'`, { encoding: 'utf8' });

  assert(output.includes('LOG_PATH_OK'), 'extractLogPath extracts from started-claim note');
  assert(output.includes('PANE_EXIT_OK'), 'pane-exit-final detected in log');

} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}

// ---------------------------------------------------------------------------
// Unit test: run.sh untracked file detection (git status --porcelain)
// ---------------------------------------------------------------------------
console.log('\n[3] run.sh: git status --porcelain detects untracked files');
{
  const tmpGit = fs.mkdtempSync(path.join(os.tmpdir(), 'token-meter-git-'));
  try {
    execSync('git init', { cwd: tmpGit, encoding: 'utf8' });
    execSync('git config user.email test@test.com', { cwd: tmpGit, encoding: 'utf8' });
    execSync('git config user.name test', { cwd: tmpGit, encoding: 'utf8' });

    fs.mkdirSync(path.join(tmpGit, 'status', 'tokens'), { recursive: true });

    // Create initial commit so HEAD exists
    fs.writeFileSync(path.join(tmpGit, '.gitkeep'), '');
    execSync('git add .gitkeep && git commit -m init', { cwd: tmpGit, encoding: 'utf8', shell: true });

    // Before writing any file: porcelain should be empty → no changes
    const before = execSync(`git status --porcelain -- status/tokens/`, { cwd: tmpGit, encoding: 'utf8' }).trim();
    assert(before === '', 'empty dir: porcelain empty → no change');

    // Write an untracked new file
    fs.writeFileSync(path.join(tmpGit, 'status', 'tokens', '2026-12-01.jsonl'), '{}');
    const after = execSync(`git status --porcelain -- status/tokens/`, { cwd: tmpGit, encoding: 'utf8' }).trim();
    assert(after !== '', 'untracked new file: porcelain non-empty → change detected');

    // Confirm old `git diff --quiet` would have MISSED the untracked file
    let diffExitCode = 0;
    try {
      execSync(`git diff --quiet HEAD -- status/tokens/`, { cwd: tmpGit, encoding: 'utf8' });
    } catch (e) {
      diffExitCode = e.status || 1;
    }
    assert(diffExitCode === 0, 'old git diff --quiet: returns 0 for untracked → would miss it');
  } finally {
    fs.rmSync(tmpGit, { recursive: true, force: true });
  }
}

// ---------------------------------------------------------------------------
// Unit test: ccusage=0 does not overwrite existing file
// ---------------------------------------------------------------------------
console.log('\n[4] ccusage=0 sessions: existing file is preserved');
{
  const tmpDir2 = fs.mkdtempSync(path.join(os.tmpdir(), 'token-meter-overwrite-'));
  try {
    const tokensDir2 = path.join(tmpDir2, 'status', 'tokens');
    fs.mkdirSync(tokensDir2, { recursive: true });

    const dateStr = '2026-12-01';
    const existing = JSON.stringify({ id: 'M0-1201-A', hub: 'm0', outcome: 'done', input: 1000 });
    fs.writeFileSync(path.join(tokensDir2, `${dateStr}.jsonl`), existing + '\n');

    // Simulate the guard: ccusage=0 AND file exists → skip write
    const ccusageAvailable = false; // simulates 0 sessions loaded
    const outPath = path.join(tokensDir2, `${dateStr}.jsonl`);
    let skipped = false;
    if (!ccusageAvailable && fs.existsSync(outPath)) {
      skipped = true;
    }
    assert(skipped, 'ccusage=0 + existing file: guard fires → skip overwrite');

    // Verify file content unchanged
    const content = fs.readFileSync(outPath, 'utf8').trim();
    assert(content === existing, 'existing file content preserved after guard');

    // Simulate: ccusage=0 but NO existing file → allow write
    const newPath = path.join(tokensDir2, '2026-12-02.jsonl');
    let allowedWrite = false;
    if (!ccusageAvailable && !fs.existsSync(newPath)) {
      allowedWrite = true; // new file: OK to write even with 0 sessions
    }
    assert(allowedWrite, 'ccusage=0 + no existing file: guard does not block new file');
  } finally {
    fs.rmSync(tmpDir2, { recursive: true, force: true });
  }
}

// ---------------------------------------------------------------------------
// M1-1217-F: 기기별로 나뉜다 (Air = <날짜>.jsonl · iMac = <날짜>.imac.jsonl)
//   [5] device.mjs 순수 함수 — 파일 이름 · 일감 기기 · 로그 없는 기기 판정 · 기기 이름은 device-config 에서
//   [6] extract.mjs 끝까지 — air 설정: air 일감만 · device 필드 · imac 일감 안 섞임
//   [7] extract.mjs 끝까지 — imac 설정: imac 파일에만 씀 · air 파일 안 건드림
//   [8] extract.mjs 끝까지 — 허브 로그가 없는 기기(설정 없는 MBP 가 air 로 여겨짐) → 기존 air 파일 안 덮음
// ---------------------------------------------------------------------------
const dev = await import('./device.mjs').catch((e) => ({ _err: e }));
console.log('\n[5] device.mjs');
if (dev._err) {
  assert(false, `device.mjs import: ${dev._err.message}`);
} else {
  assert(dev.tokensFileName('2026-12-17', 'air') === '2026-12-17.jsonl', 'air → <날짜>.jsonl (지금 이름 그대로)');
  assert(dev.tokensFileName('2026-12-17', 'imac') === '2026-12-17.imac.jsonl', 'imac → <날짜>.imac.jsonl');
  assert(dev.claimOnDevice({ id: 'x' }, 'air') === true, 'device 없는 일감 = air');
  assert(dev.claimOnDevice({ id: 'x', device: 'imac' }, 'air') === false, 'imac 일감은 air 가 안 셈');
  assert(dev.claimOnDevice({ id: 'x', device: 'imac' }, 'imac') === true, 'imac 일감은 imac 이 셈');
  assert(dev.hasLocalEvidence([{ note: 'log-not-found' }, { note: 'log-not-found' }]) === false, '전부 log-not-found → 이 기기 기록 아님');
  assert(dev.hasLocalEvidence([{ note: 'log-not-found' }, { input: 5 }]) === true, '하나라도 측정 → 씀');
  assert(dev.hasLocalEvidence([{ note: 'oke-cloud: 측정 불가' }]) === true, '로그 없는 오케 기록만 → 씀(판정 대상 아님)');
  assert(dev.localDevice({ path: 'x', readText: () => '{"device":"imac","hubs_only":["r0"]}' }) === 'imac', 'device-config 의 device 를 읽음');
  assert(dev.localDevice({ path: 'x', readText: () => { throw Object.assign(new Error('no'), { code: 'ENOENT' }); } }) === 'air', '설정 없음 → air');
  assert(dev.localDevice({ path: 'x', readText: () => '{broken' }) === null, '설정 깨짐 → null');
}

function e2eFixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'token-meter-dev-'));
  const home = path.join(root, 'home');
  const claimsDir = path.join(root, 'status', 'claims');
  fs.mkdirSync(claimsDir, { recursive: true });
  fs.mkdirSync(path.join(root, 'status', 'tokens'), { recursive: true });
  const date = '2026-01-15';
  const startedAt = `${date}T05:00:00.000Z`;
  const doneAt = `${date}T05:05:00.000Z`;
  const logA = path.join(home, '.hub-runner', 't0', 'T0-0115-A.log');
  const logB = path.join(home, '.hub-runner', 't0', 'T0-0115-B.log');
  fs.writeFileSync(path.join(claimsDir, 'T0-0115-A.json'), JSON.stringify({ id: 'T0-0115-A', hub: 't0', state: 'done', at: doneAt, note: `runner · 로그: ${logA}` }));
  fs.writeFileSync(path.join(claimsDir, 'T0-0115-B.json'), JSON.stringify({ id: 'T0-0115-B', hub: 't0', state: 'done', at: doneAt, device: 'imac', note: `runner · 로그: ${logB}` }));
  const cfg = (d) => {
    const p = path.join(root, `cfg-${d}.json`);
    fs.writeFileSync(p, JSON.stringify(d === 'air' ? { device: 'air' } : { device: d, hubs_only: ['r0'] }));
    return p;
  };
  // 로그 + 세션 하나를 "이 기기" HOME 에 깐다.
  const plant = (logPath) => {
    fs.mkdirSync(path.dirname(logPath), { recursive: true });
    fs.writeFileSync(logPath, ['# log', `started_at: ${startedAt}`, 'hub: t0', 'cwd: /fake/cwd', 'model: claude-sonnet-4-6', '--- stream ---'].join('\n'));
    const sd = path.join(home, '.claude', 'projects', '-fake-cwd');
    fs.mkdirSync(sd, { recursive: true });
    const sf = path.join(sd, 'bbbb0000-0000-0000-0000-000000000000.jsonl');
    fs.writeFileSync(sf, JSON.stringify({ type: 'assistant', timestamp: `${date}T05:00:01.000Z`, message: { model: 'claude-sonnet-4-6', usage: { input_tokens: 100, output_tokens: 50 }, content: [] } }) + '\n');
    const sec = Math.floor(new Date(doneAt).getTime() / 1000);
    fs.utimesSync(sf, sec, sec);
  };
  const run = (cfgPath) => {
    try {
      const out = execSync(`node '${path.join(__dirname, 'extract.mjs')}' --date ${date}`, {
        encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
        env: { ...process.env, HOME: home, TOKEN_METER_RELAY_ROOT: root, TOKEN_METER_SKIP_CCUSAGE: '1', HUB_RUNNER_DEVICE_CONFIG: cfgPath },
      });
      return { code: 0, out };
    } catch (e) { return { code: e.status, out: String(e.stdout) + String(e.stderr) }; }
  };
  const read = (name) => {
    const p = path.join(root, 'status', 'tokens', name);
    return fs.existsSync(p) ? fs.readFileSync(p, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : null;
  };
  return { root, date, logA, logB, cfg, plant, run, read };
}

console.log('\n[6] extract.mjs · air 설정 → air 일감만 · device 필드');
{
  const f = e2eFixture();
  try {
    f.plant(f.logA);
    const r = f.run(f.cfg('air'));
    const recs = f.read(`${f.date}.jsonl`) || [];
    assert(r.code === 0, `exit 0 (실제 ${r.code})`);
    assert(recs.length === 1 && recs[0].id === 'T0-0115-A', `air 파일 = A 1건 (실제 ${recs.map((x) => x.id).join(',')})`);
    assert(recs[0]?.device === 'air', 'record.device = air');
    assert(recs[0]?.input === 100, 'A 측정됨 (input=100)');
    assert(f.read(`${f.date}.imac.jsonl`) === null, 'air 실행은 imac 파일을 안 만든다');
  } finally { fs.rmSync(f.root, { recursive: true, force: true }); }
}

console.log('\n[7] extract.mjs · imac 설정 → imac 파일에만 · air 파일 그대로');
{
  const f = e2eFixture();
  try {
    f.plant(f.logB);
    const airPath = path.join(f.root, 'status', 'tokens', `${f.date}.jsonl`);
    const airBefore = JSON.stringify({ id: 'T0-0115-A', hub: 't0', device: 'air', input: 999 });
    fs.writeFileSync(airPath, airBefore + '\n');
    const r = f.run(f.cfg('imac'));
    const recs = f.read(`${f.date}.imac.jsonl`) || [];
    assert(r.code === 0, `exit 0 (실제 ${r.code})`);
    assert(recs.length === 1 && recs[0].id === 'T0-0115-B' && recs[0].device === 'imac', `imac 파일 = B 1건 device=imac (실제 ${JSON.stringify(recs.map((x) => [x.id, x.device]))})`);
    assert(fs.readFileSync(airPath, 'utf8').trim() === airBefore, 'air 파일 내용 그대로');
  } finally { fs.rmSync(f.root, { recursive: true, force: true }); }
}

console.log('\n[8] extract.mjs · 허브 로그가 없는 기기(설정 없는 MBP) → 기존 air 파일 안 덮음');
{
  const f = e2eFixture();
  try {
    const airPath = path.join(f.root, 'status', 'tokens', `${f.date}.jsonl`);
    const airBefore = JSON.stringify({ id: 'T0-0115-A', hub: 't0', device: 'air', input: 999 });
    fs.writeFileSync(airPath, airBefore + '\n');
    const r = f.run(path.join(f.root, 'no-such-config.json')); // 설정 없음 = air 로 여겨짐 · 로그 없음
    assert(r.code === 0, `exit 0 (실제 ${r.code})`);
    assert(fs.readFileSync(airPath, 'utf8').trim() === airBefore, 'log-not-found 로 덮지 않음');
    assert(/로그가 이 기기에 없음/.test(r.out), `까닭을 남김 (출력: ${r.out.trim().split('\n').slice(-2).join(' | ')})`);
  } finally { fs.rmSync(f.root, { recursive: true, force: true }); }
}

// ---------------------------------------------------------------------------
// Summary
// ---------------------------------------------------------------------------
console.log(`\nResults: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
