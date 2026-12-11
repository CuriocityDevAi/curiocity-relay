// tg-session.sh (M1-1212-A) — 격리 tmux 서버(-L) + 가짜 curl · 가짜 claude(sleep)
// 실행: node --test scripts/__tests__/tg-session.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SH = join(dirname(fileURLToPath(import.meta.url)), '..', 'tg-session.sh');
const REAL_TMUX = ['/opt/homebrew/bin/tmux', '/usr/local/bin/tmux', '/usr/bin/tmux'].find(existsSync);
const TOKEN = 'fake-token-xyz';

function setup({ cmd = 'sleep 300', env = true } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'tgs-'));
  const sock = `tgs${process.pid}${Math.floor(Math.random() * 1e6)}`;
  writeFileSync(join(root, 'tmux'), `#!/bin/sh\nexec ${REAL_TMUX} -L ${sock} "$@"\n`); chmodSync(join(root, 'tmux'), 0o755);
  writeFileSync(join(root, 'curl'), `#!/bin/sh\necho "curl called" >> ${root}/curl.log\ncat > ${root}/curl.stdin\n`); chmodSync(join(root, 'curl'), 0o755);
  if (env) writeFileSync(join(root, 'tg.env'), `TELEGRAM_BOT_TOKEN=${TOKEN}\nTELEGRAM_CHAT_ID=123\n`);
  const E = { ...process.env, TMUX_BIN: join(root, 'tmux'), CURL_BIN: join(root, 'curl'), TG_STATE_DIR: join(root, 'state'),
    TG_ENV_FILE: join(root, 'tg.env'), TG_CWD: root, TG_CLAUDE_CMD: cmd, TG_CHANNEL_DIR: root };
  const run = (arg = 'ensure', extra = {}) => spawnSync('bash', [SH, arg], { env: { ...E, ...extra }, encoding: 'utf8' });
  const cleanup = () => { spawnSync(join(root, 'tmux'), ['kill-server']); rmSync(root, { recursive: true, force: true }); };
  return { root, run, cleanup, tmux: (...a) => spawnSync(join(root, 'tmux'), a, { encoding: 'utf8' }) };
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

test('세션 없음 → 기동 + 알림 1회 (토큰은 출력·인자에 없음)', { skip: !REAL_TMUX }, () => {
  const t = setup();
  try {
    const r = t.run();
    assert.equal(r.status, 0, r.stderr);
    assert.equal(t.tmux('has-session', '-t', '=tg').status, 0);
    assert.match(r.stdout, /기동/);
    assert.ok(!(r.stdout + r.stderr).includes(TOKEN));
    assert.equal(readFileSync(join(t.root, 'curl.log'), 'utf8').trim().split('\n').length, 1);
    assert.match(readFileSync(join(t.root, 'curl.stdin'), 'utf8'), /조치 세션 다시 시작됨/);
    assert.match(t.run('--status').stdout, /세션 있음 .* 재기동 1회/);
  } finally { t.cleanup(); }
});

test('살아 있음 → 무동작 (재기동·알림 없음)', { skip: !REAL_TMUX }, () => {
  const t = setup();
  try {
    t.run();
    const created = t.tmux('display-message', '-p', '-t', '=tg', '#{session_created}').stdout;
    const r = t.run();
    assert.equal(r.status, 0);
    assert.equal(r.stdout.trim(), '');
    assert.equal(t.tmux('display-message', '-p', '-t', '=tg', '#{session_created}').stdout, created);
    assert.equal(readFileSync(join(t.root, 'curl.log'), 'utf8').trim().split('\n').length, 1);
    assert.match(t.run('--status').stdout, /재기동 1회/);
  } finally { t.cleanup(); }
});

test('세션은 있으나 셸뿐(claude 없음) → 다시 띄움', { skip: !REAL_TMUX }, async () => {
  const t = setup();
  try {
    t.tmux('new-session', '-d', '-s', 'tg', '-c', t.root, 'exec sh');
    await sleep(500);
    const r = t.run();
    assert.match(r.stdout, /claude 없음/);
    await sleep(300);
    assert.match(t.run('--status').stdout, /claude 있음/);
  } finally { t.cleanup(); }
});

test('반복 실패 → 3회 기동 후 30분 쉼 · 쉬는 중엔 무동작 · 시간 지나면 재개', { skip: !REAL_TMUX }, () => {
  const t = setup({ cmd: 'exit 1' }); // 기동 즉시 죽음
  try {
    let now = 1_000_000;
    const go = () => t.run('ensure', { TG_NOW: String(now) });
    for (let i = 0; i < 3; i++) { const r = go(); assert.match(r.stdout, /기동/); now += 20; spawnSync('sleep', ['0.3']); }
    const r4 = go();
    assert.equal(r4.status, 1);
    assert.match(r4.stdout, /30분 쉼/);
    now += 600;
    const r5 = go(); assert.equal(r5.stdout.trim(), ''); // 쉬는 중
    assert.equal(readFileSync(join(t.root, 'curl.log'), 'utf8').trim().split('\n').length, 3);
    now += 1300; // 쉬기 시작 + 1800 지남
    assert.match(go().stdout, /기동/);
  } finally { t.cleanup(); }
});

test('토큰 파일 없으면 알림만 생략하고 기동은 함', { skip: !REAL_TMUX }, () => {
  const t = setup({ env: false });
  try {
    const r = t.run();
    assert.equal(r.status, 0);
    assert.equal(t.tmux('has-session', '-t', '=tg').status, 0);
    assert.ok(!existsSync(join(t.root, 'curl.log')));
  } finally { t.cleanup(); }
});
