// peer-watch 텔레그램 알림 (M1-1211-H) — 네트워크 없음: 가짜 gh(PATH) + fetch 가로채기(--import) + 임시 HOME
// 실행: node --test scripts/__tests__/peer-watch-telegram.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPTS = join(dirname(fileURLToPath(import.meta.url)), '..');
// 가짜 값 (실제 토큰 아님)
const TOKEN = 'fake-bot-token-for-unit-test';
const CHAT = '900000001';
const FULL = `TELEGRAM_BOT_TOKEN=${TOKEN}\nTELEGRAM_CHAT_ID=${CHAT}\n`;
const TOKEN_ONLY = `TELEGRAM_BOT_TOKEN=${TOKEN}\nTELEGRAM_CHAT_ID=\n`;

function run({ args = ['--target', 'imac'], conf = FULL, ageMin = 45, open = false, env = {}, fetchMode = 'ok', updates = [], event = null, runs = 1 } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'pw-tg-'));
  const home = join(root, 'home');
  mkdirSync(join(home, '.peer-watch'), { recursive: true });
  const confPath = join(home, '.peer-watch/telegram.env');
  if (conf !== null) { writeFileSync(confPath, conf); chmodSync(confPath, 0o644); }
  const last = new Date(Date.now() - ageMin * 60_000).toISOString();
  const mark = `<!-- peer-watch:imac${env.PEER_WATCH_TEST ? ':test' : ''} -->`;
  const issues = JSON.stringify(open ? [{ number: 7, title: 't', body: mark }] : []);
  writeFileSync(join(root, 'gh'), `#!/bin/sh
case "$1 $2" in
  "api "*) echo '${last}' ;;
  "issue list") echo '${issues}' ;;
  "issue create") echo 'https://github.com/CuriocityDevAi/curiocity-relay/issues/7' ;;
esac
`);
  chmodSync(join(root, 'gh'), 0o755);
  const calls = join(root, 'calls.jsonl');
  writeFileSync(join(root, 'fetch.mjs'), `
import { appendFileSync } from 'node:fs';
globalThis.fetch = async (url, o) => {
  appendFileSync(${JSON.stringify(calls)}, JSON.stringify({ url, method: o.method, body: JSON.parse(o.body), signal: !!o.signal }) + '\\n');
  const mode = ${JSON.stringify(fetchMode)};
  if (mode === 'throw') throw new TypeError('fetch failed ' + url);
  if (mode !== 'ok') return { ok: false, status: Number(mode) };
  return { ok: true, status: 200, json: async () => ({ ok: true, result: ${JSON.stringify(updates)} }) };
};`);
  if (event) {
    const at = new Date(Date.now() - event.ageMin * 60_000).toISOString().replace(/[:.]/g, '-');
    mkdirSync(join(root, 'repo/events'), { recursive: true });
    writeFileSync(join(root, `repo/events/runner-selfupdate-blocked-${at}.md`), `# x\n\n러너: v8.11.7\n사유: preflight 실패 · stage=selftest:--selftest-m1211c-paste-send\n원 sha: abc\n`);
  }
  const once = () => spawnSync(process.execPath, ['--import', join(root, 'fetch.mjs'), join(SCRIPTS, 'peer-watch.mjs'), ...args,
    ...(args.includes('--target') ? ['--repo-dir', join(root, 'repo')] : [])], {
    encoding: 'utf8', timeout: 30_000,
    env: { PATH: `${root}:/usr/bin:/bin`, HOME: home, ...env },
  });
  let r;
  for (let i = 0; i < runs; i++) r = once();
  const sent = existsSync(calls) ? readFileSync(calls, 'utf8').trim().split('\n').map((l) => JSON.parse(l)) : [];
  const jsonlPath = join(root, 'repo/status/alerts/peer-watch.jsonl');
  const jsonl = existsSync(jsonlPath) ? readFileSync(jsonlPath, 'utf8') : '';
  const saved = existsSync(confPath) ? readFileSync(confPath, 'utf8') : null;
  const mode = existsSync(confPath) ? statSync(confPath).mode & 0o777 : null;
  rmSync(root, { recursive: true, force: true });
  return { code: r.status, out: r.stdout + r.stderr, jsonl, sent, saved, mode };
}
const LINK = 'https://github.com/CuriocityDevAi/curiocity-relay/issues/7';
const API = `https://api.telegram.org/bot${TOKEN}`;
const noLeak = (r) => {
  for (const v of [TOKEN, CHAT]) assert.ok(!(r.out + r.jsonl).includes(v), '토큰/chat id 가 로그·jsonl 에 찍힘');
};

test('설정 없음 · 토큰만 · chat id 만 → 미발송 · 이슈 경보는 그대로', () => {
  for (const conf of [null, '', TOKEN_ONLY, `TELEGRAM_CHAT_ID=${CHAT}\n`]) {
    const r = run({ conf });
    assert.equal(r.code, 0);
    assert.equal(r.sent.length, 0);
    assert.match(r.jsonl, /"action":"alert".*"issue":7/);
    assert.match(r.jsonl, /"push":"no-config"/);
    noLeak(r);
  }
});

test('alert → sendMessage 1건 · 대상 · WIB · 이슈 링크 · 타임아웃', () => {
  const r = run();
  assert.equal(r.sent.length, 1);
  const [c] = r.sent;
  assert.equal(c.url, `${API}/sendMessage`);
  assert.equal(c.method, 'POST');
  assert.ok(c.signal, '타임아웃 signal');
  assert.equal(c.body.chat_id, CHAT);
  const [head, link] = c.body.text.split('\n');
  assert.match(head, /^\[경보\] iMac\(집 · CI\)가 30분째 GitHub 에 상태 보고 없음 — 마지막 보고 \d\d:\d\d WIB · 정전\/인터넷\/CI 멈춤 의심$/);
  assert.equal(link, LINK);
  assert.match(r.jsonl, /"push":"sent"/);
  noLeak(r);
});

test('recover → [복구] 1건 · 따옴표 값도 읽음', () => {
  const r = run({ ageMin: 2, open: true, conf: `TELEGRAM_BOT_TOKEN="${TOKEN}"\r\nTELEGRAM_CHAT_ID='${CHAT}'\r\n` });
  assert.equal(r.sent.length, 1);
  assert.equal(r.sent[0].url, `${API}/sendMessage`);
  assert.equal(r.sent[0].body.chat_id, CHAT);
  assert.match(r.sent[0].body.text, /^\[복구\] iMac 상태 보고 다시 들어옴 \(\d\d:\d\d WIB\)\n/);
  assert.ok(r.sent[0].body.text.endsWith(LINK));
  noLeak(r);
});

test('hold · ok · dry-run → 미발송', () => {
  assert.equal(run({ open: true }).sent.length, 0);
  assert.equal(run({ ageMin: 2 }).sent.length, 0);
  assert.equal(run({ args: ['--target', 'imac', '--dry-run'] }).sent.length, 0);
});

test('PEER_WATCH_TEST=1 → 앞에 [시험]', () => {
  const env = { PEER_WATCH_TEST: '1' };
  assert.ok(run({ env }).sent[0].body.text.startsWith('[시험] [경보] iMac(집 · CI)가 1분째 GitHub 에 상태 보고 없음'));
  assert.ok(run({ env, ageMin: 0, open: true }).sent[0].body.text.startsWith('[시험] [복구] iMac 상태 보고 다시 들어옴'));
});

test('발송 실패(예외·HTTP 401) → exit 0 · 로그 1줄 · 토큰 미노출', () => {
  for (const fetchMode of ['throw', '401']) {
    const r = run({ fetchMode });
    assert.equal(r.code, 0);
    assert.equal(r.out.match(/텔레그램 발송 실패/g).length, 1);
    assert.match(r.jsonl, /"push":"failed"/);
    noLeak(r);
  }
});

test('--telegram-setup → 최근 1:1 chat id 기록(600) · 값 미출력', () => {
  const msg = (id, type = 'private') => ({ message: { chat: { id, type } } });
  const r = run({ args: ['--telegram-setup'], conf: TOKEN_ONLY, updates: [msg(111), msg(Number(CHAT)), msg(-222, 'group'), {}] });
  assert.equal(r.code, 0);
  assert.equal(r.sent.length, 1);
  assert.equal(r.sent[0].url, `${API}/getUpdates`);
  assert.equal(r.sent[0].body.offset, undefined, '메시지를 소비하면 안 됨');
  assert.equal(r.saved, FULL);
  assert.equal(r.mode, 0o600);
  assert.equal(r.out.trim(), 'chat id 저장됨');
  noLeak(r);
});

test('--telegram-setup: 메시지 없음 → 안내 · 파일 그대로', () => {
  const r = run({ args: ['--telegram-setup'], conf: TOKEN_ONLY });
  assert.equal(r.code, 1);
  assert.match(r.out, /봇에게 아무 메시지나 보낸 뒤 다시 실행/);
  assert.equal(r.saved, TOKEN_ONLY);
});

test('--telegram-setup: 이미 설정됨 · 토큰 없음 → getUpdates 호출 안 함', () => {
  const done = run({ args: ['--telegram-setup'] });
  assert.equal(done.code, 0);
  assert.equal(done.sent.length, 0);
  assert.equal(done.saved, FULL);
  noLeak(done);
  const none = run({ args: ['--telegram-setup'], conf: null });
  assert.equal(none.code, 1);
  assert.equal(none.sent.length, 0);
});

test('--telegram-setup: API 실패 → exit 1 · 토큰 미노출', () => {
  for (const fetchMode of ['throw', '409']) {
    const r = run({ args: ['--telegram-setup'], conf: TOKEN_ONLY, fetchMode });
    assert.equal(r.code, 1);
    assert.match(r.out, /getUpdates 실패/);
    assert.equal(r.saved, TOKEN_ONLY);
    noLeak(r);
  }
});

test('--test-push → 1건 발송 후 종료 · 설정 없으면 exit 1', () => {
  const r = run({ args: ['--test-push'] });
  assert.equal(r.code, 0);
  assert.equal(r.sent.length, 1);
  assert.ok(r.sent[0].body.text.startsWith('[시험] 텔레그램 경로 확인\n'));
  noLeak(r);
  const none = run({ args: ['--test-push'], conf: null });
  assert.equal(none.code, 1);
  assert.equal(none.sent.length, 0);
});

test('install --status: 설정됨/토큰만/없음 · 값 미출력', () => {
  for (const [conf, want] of [
    [FULL, 'telegram: 설정됨'], [`TELEGRAM_BOT_TOKEN="${TOKEN}"\nTELEGRAM_CHAT_ID='${CHAT}'\n`, 'telegram: 설정됨'],
    [TOKEN_ONLY, 'telegram: 토큰만'], ['TELEGRAM_BOT_TOKEN=\n', 'telegram: 없음'], [null, 'telegram: 없음'],
  ]) {
    const root = mkdtempSync(join(tmpdir(), 'pw-status-'));
    mkdirSync(join(root, '.peer-watch'));
    if (conf !== null) writeFileSync(join(root, '.peer-watch/telegram.env'), conf);
    writeFileSync(join(root, 'launchctl'), '#!/bin/sh\nexit 1\n');
    chmodSync(join(root, 'launchctl'), 0o755);
    const r = spawnSync('/bin/bash', [join(SCRIPTS, 'peer-watch-install.sh'), '--status'],
      { encoding: 'utf8', timeout: 30_000, env: { PATH: `${root}:/usr/bin:/bin`, HOME: root } });
    rmSync(root, { recursive: true, force: true });
    assert.equal(r.status, 0);
    assert.ok(r.stdout.includes(want), r.stdout);
    assert.ok(!(r.stdout + r.stderr).includes(TOKEN) && !r.stdout.includes(CHAT));
  }
});

test('러너 설치 막힘 → 텔레그램 1건 · 5분마다 돌아도 같은 막힘은 한 번 · 지난 막힘·dry-run 은 안 보냄', () => {
  const ok = { ageMin: 3, event: { ageMin: 5 } };   // iMac heartbeat 정상
  const r = run({ ...ok, runs: 3 });
  assert.deepEqual(r.sent.map((c) => c.body.text), ['[Air] 러너 새 버전 설치가 시험 실패로 막힘 — m1211c-paste-send · 옛 버전 v8.11.7 로 계속 동작 중']);
  noLeak(r);
  assert.equal(run({ ...ok, event: { ageMin: 61 } }).sent.length, 0);
  assert.equal(run({ ...ok, args: ['--target', 'imac', '--dry-run'] }).sent.length, 0);
  assert.equal(run({ ...ok, args: ['--target', 'air'] }).sent.length, 0);
  assert.equal(run({ ...ok, fetchMode: '500', runs: 2 }).sent.length, 2, '실패하면 다음에 다시 시도');
});
