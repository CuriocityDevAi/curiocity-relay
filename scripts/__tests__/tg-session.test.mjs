// tg-session.sh (M1-1212-A · B: PATH 명령 포함 · bun 감시 · 문구) — 격리 tmux 서버(-L) + 가짜 curl · 가짜 claude(sleep)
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

const OK_MSG = /^\[Air\] 텔레그램 지시 처리용 Claude 세션이 다시 시작됨 \(\d\d:\d\d\) — 이 대화방에서 다시 지시할 수 있어요$/;
const FAIL_MSG = /^\[Air\] 텔레그램 지시 처리용 Claude 세션을 다시 띄웠지만 텔레그램 연결이 안 됨 \(\d\d:\d\d\) — 지금은 지시가 전달되지 않아요\. 30분 뒤 다시 시도$/;
const sentText = (root) => decodeURIComponent(readFileSync(join(root, 'curl.stdin'), 'utf8').match(/text=(.*)"/)[1].replace(/\+/g, ' '));

// cmd: 'fake'(기본) = bun 자식을 가진 가짜 claude (PATH 에 bun 이 있어야만 뜸) · 'nobun' = bun 없는 claude · 그 외 = 그대로
function setup({ cmd = 'fake', env = true } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'tgs-'));
  mkdirSync(join(root, 'bin'));
  writeFileSync(join(root, 'bin', 'bun'), '#!/bin/sh\nsleep 300\n'); chmodSync(join(root, 'bin', 'bun'), 0o755);
  writeFileSync(join(root, 'bin', 'fakeclaude'), `#!/bin/sh\necho "$PATH" > ${root}/path.out\nbun run x &\nexec sleep 300\n`); chmodSync(join(root, 'bin', 'fakeclaude'), 0o755);
  if (cmd === 'fake') cmd = join(root, 'bin', 'fakeclaude');
  if (cmd === 'nobun') cmd = 'sleep 300';
  const sock = `tgs${process.pid}${Math.floor(Math.random() * 1e6)}`;
  writeFileSync(join(root, 'tmux'), `#!/bin/sh\nexec ${REAL_TMUX} -L ${sock} "$@"\n`); chmodSync(join(root, 'tmux'), 0o755);
  writeFileSync(join(root, 'curl'), `#!/bin/sh\necho "curl called" >> ${root}/curl.log\ncat > ${root}/curl.stdin\n`); chmodSync(join(root, 'curl'), 0o755);
  if (env) writeFileSync(join(root, 'tg.env'), `TELEGRAM_BOT_TOKEN=${TOKEN}\nTELEGRAM_CHAT_ID=123\n`);
  const E = { ...process.env, TMUX_BIN: join(root, 'tmux'), CURL_BIN: join(root, 'curl'), TG_STATE_DIR: join(root, 'state'),
    TG_ENV_FILE: join(root, 'tg.env'), TG_CWD: root, TG_CLAUDE_CMD: cmd, TG_CHANNEL_DIR: root, TG_AUTH_CACHE: join(root, 'auth-cache.json'), TG_USER_SETTINGS: join(root, 'settings.json'),
    TG_PATH: `${root}/bin:/usr/bin:/bin:/opt/homebrew/bin`, TG_VERIFY_WAIT: '3' };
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
    assert.match(sentText(t.root), OK_MSG);
    // PATH 가 기동 명령에 직접 들어감 (tmux 서버 전역 PATH 에 의존 안 함)
    assert.ok(readFileSync(join(t.root, 'path.out'), 'utf8').startsWith(`${t.root}/bin:`));
    const st = t.run('--status').stdout;
    assert.match(st, /세션 있음 .* bun 있음 .* 재기동 1회/);
    assert.ok(!st.includes('1970'), st);
    assert.match(st, /시작 20\d\d-/);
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

test('claude 는 있는데 bun 없음 → 실패 알림 · 2분 전엔 무동작 · 2분 넘으면 재기동 · status bun 없음', { skip: !REAL_TMUX }, () => {
  const t = setup({ cmd: 'nobun' });
  try {
    let now = 2_000_000;
    const go = () => t.run('ensure', { TG_NOW: String(now) });
    const r = go();
    assert.match(r.stdout, /실패/);
    assert.match(sentText(t.root), FAIL_MSG);
    assert.match(t.run('--status').stdout, /claude 있음 · bun 없음/);
    now += 10; assert.equal(go().stdout.trim(), '');           // 처음 감지 → 기록만
    now += 60; assert.equal(go().stdout.trim(), '');           // 아직 2분 전
    now += 70; assert.match(go().stdout, /플러그인\(bun\) 120초 넘게 없음 → 다시 띄움/);
    assert.equal(readFileSync(join(t.root, 'curl.log'), 'utf8').trim().split('\n').length, 2);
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

// ---- M1-1212-C: 실패 기억 정리 · tg 전용 활성 ----
test('재기동 직전 실패 기억에서 텔레그램 항목만 지움 (다른 항목 보존)', { skip: !REAL_TMUX }, () => {
  const t = setup();
  try {
    writeFileSync(join(t.root, 'auth-cache.json'), JSON.stringify({ 'plugin:telegram:telegram': { timestamp: 1, id: 'x' }, 'other:srv': { timestamp: 2, id: 'y' } }));
    const r = t.run();
    assert.equal(r.status, 0, r.stderr);
    const d = JSON.parse(readFileSync(join(t.root, 'auth-cache.json'), 'utf8'));
    assert.deepEqual(Object.keys(d), ['other:srv']);
    assert.match(r.stdout, /실패 기억 정리/);
  } finally { t.cleanup(); }
});

test('기억 파일이 없어도 기동은 정상', { skip: !REAL_TMUX }, () => {
  const t = setup();
  try { assert.equal(t.run().status, 0); assert.ok(!existsSync(join(t.root, 'auth-cache.json'))); } finally { t.cleanup(); }
});

test('기동 시 tg 전용 settings 생성 (텔레그램 활성) · 기본 명령에 --settings 포함', { skip: !REAL_TMUX }, () => {
  const t = setup();
  try {
    t.run();
    const d = JSON.parse(readFileSync(join(t.root, 'state', 'tg-settings.json'), 'utf8'));
    assert.equal(d.enabledPlugins['telegram@claude-plugins-official'], true);
  } finally { t.cleanup(); }
  assert.match(readFileSync(SH, 'utf8'), /claude --settings \$STATE\/tg-settings\.json --channels plugin:telegram@claude-plugins-official/);
});

test('--enable-only: 전역 settings 에서 텔레그램만 비활성 · 다른 설정 보존 · --revert 로 원복', () => {
  const t = setup();
  try {
    writeFileSync(join(t.root, 'settings.json'), JSON.stringify({ theme: 'dark', enabledPlugins: { 'telegram@claude-plugins-official': true, 'other@x': true } }));
    let r = t.run('--enable-only'); assert.equal(r.status, 0, r.stderr);
    let d = JSON.parse(readFileSync(join(t.root, 'settings.json'), 'utf8'));
    assert.equal(d.enabledPlugins['telegram@claude-plugins-official'], false);
    assert.equal(d.enabledPlugins['other@x'], true); assert.equal(d.theme, 'dark');
    assert.equal(JSON.parse(readFileSync(join(t.root, 'state', 'tg-settings.json'), 'utf8')).enabledPlugins['telegram@claude-plugins-official'], true);
    r = t.run('--revert'); assert.equal(r.status, 0, r.stderr);
    d = JSON.parse(readFileSync(join(t.root, 'settings.json'), 'utf8'));
    assert.equal(d.enabledPlugins['telegram@claude-plugins-official'], true);
  } finally { t.cleanup(); }
});

test('M1-1213-M: ds 지침 파일을 덧붙여 기동 · 지침은 ds.sh tg 로 넘기기', () => {
  const src = readFileSync(SH, 'utf8');
  assert.match(src, /--append-system-prompt-file \$STATE\/ds-prompt\.md --dangerously-skip-permissions/);
  assert.match(src, /write_ds_prompt\n  has_session &&/);
  assert.match(src, /bash \$ds tg --from <user_id> '<받은 글>'/);
});
