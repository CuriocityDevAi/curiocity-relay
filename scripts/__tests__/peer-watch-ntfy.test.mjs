// peer-watch ntfy 푸시 (M1-1211-G) — 네트워크 없음: 가짜 gh(PATH) + fetch 가로채기(--import) + 임시 HOME
// 실행: node --test scripts/__tests__/peer-watch-ntfy.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPTS = join(dirname(fileURLToPath(import.meta.url)), '..');
const TOPIC = 'fake-topic-for-unit-test';

function run({ args = ['--target', 'imac'], topic = TOPIC, ageMin = 45, open = false, env = {}, fetchMode = 'ok' } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'pw-ntfy-'));
  const home = join(root, 'home');
  mkdirSync(join(home, '.peer-watch'), { recursive: true });
  if (topic !== null) writeFileSync(join(home, '.peer-watch/ntfy-topic'), `${topic}\n`);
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
  appendFileSync(${JSON.stringify(calls)}, JSON.stringify({ url, method: o.method, body: o.body, signal: !!o.signal }) + '\\n');
  if (${JSON.stringify(fetchMode)} === 'throw') throw new TypeError('fetch failed ' + url);
  return ${JSON.stringify(fetchMode)} === '429' ? { ok: false, status: 429 } : { ok: true, status: 200 };
};`);
  const r = spawnSync(process.execPath, ['--import', join(root, 'fetch.mjs'), join(SCRIPTS, 'peer-watch.mjs'), ...args,
    ...(args.includes('--target') ? ['--repo-dir', join(root, 'repo')] : [])], {
    encoding: 'utf8', timeout: 30_000,
    env: { PATH: `${root}:/usr/bin:/bin`, HOME: home, ...env },
  });
  const sent = existsSync(calls) ? readFileSync(calls, 'utf8').trim().split('\n').map((l) => JSON.parse(l)) : [];
  const jsonlPath = join(root, 'repo/status/alerts/peer-watch.jsonl');
  const jsonl = existsSync(jsonlPath) ? readFileSync(jsonlPath, 'utf8') : '';
  rmSync(root, { recursive: true, force: true });
  return { code: r.status, out: r.stdout + r.stderr, jsonl, sent: sent.map((c) => ({ ...c, url: new URL(c.url) })) };
}
const LINK = 'https://github.com/CuriocityDevAi/curiocity-relay/issues/7';
const noTopicLeak = (r) => assert.ok(!(r.out + r.jsonl).includes(TOPIC), '토픽 값이 로그/jsonl 에 찍힘');

test('토픽 파일 없음/빈 줄 → 미발송 · 이슈 경보는 그대로', () => {
  for (const topic of [null, '  ']) {
    const r = run({ topic });
    assert.equal(r.code, 0);
    assert.equal(r.sent.length, 0);
    assert.match(r.jsonl, /"action":"alert".*"issue":7/);
    assert.match(r.jsonl, /"push":"no-topic"/);
  }
});

test('alert → 1건 · high · 제목 · WIB · 이슈 링크', () => {
  const r = run();
  assert.equal(r.sent.length, 1);
  const [c] = r.sent;
  assert.equal(c.url.origin + c.url.pathname, `https://ntfy.sh/${TOPIC}`);
  assert.equal(c.method, 'POST');
  assert.ok(c.signal, '타임아웃 signal');
  assert.equal(c.url.searchParams.get('title'), '[경보] IMAC-M1 30분 무응답');
  assert.equal(c.url.searchParams.get('priority'), 'high');
  assert.equal(c.url.searchParams.get('click'), LINK);
  assert.match(c.body, /^마지막 보고: \d\d-\d\d \d\d:\d\d WIB\n/);
  assert.ok(c.body.endsWith(LINK));
  noTopicLeak(r);
});

test('recover → [복구] 1건 · 우선순위 지정 없음', () => {
  const r = run({ ageMin: 2, open: true });
  assert.equal(r.sent.length, 1);
  assert.equal(r.sent[0].url.searchParams.get('title'), '[복구] IMAC-M1');
  assert.equal(r.sent[0].url.searchParams.get('priority'), null);
  assert.ok(r.sent[0].body.endsWith(LINK));
  noTopicLeak(r);
});

test('hold · ok · dry-run → 미발송', () => {
  assert.equal(run({ open: true }).sent.length, 0);
  assert.equal(run({ ageMin: 2 }).sent.length, 0);
  assert.equal(run({ args: ['--target', 'imac', '--dry-run'] }).sent.length, 0);
});

test('PEER_WATCH_TEST=1 → 제목 앞 [시험]', () => {
  const env = { PEER_WATCH_TEST: '1' };
  assert.equal(run({ env }).sent[0].url.searchParams.get('title'), '[시험] [경보] IMAC-M1 1분 무응답');
  assert.equal(run({ env, ageMin: 0, open: true }).sent[0].url.searchParams.get('title'), '[시험] [복구] IMAC-M1');
});

test('발송 실패(예외·HTTP 429) → exit 0 · 로그 1줄 · 토픽 미노출', () => {
  for (const fetchMode of ['throw', '429']) {
    const r = run({ fetchMode });
    assert.equal(r.code, 0);
    assert.equal(r.out.match(/ntfy 발송 실패/g).length, 1);
    assert.match(r.jsonl, /"push":"failed"/);
    noTopicLeak(r);
  }
});

test('--test-push → 1건 발송 후 종료 · 토픽 없으면 exit 1', () => {
  const r = run({ args: ['--test-push'] });
  assert.equal(r.code, 0);
  assert.equal(r.sent.length, 1);
  assert.equal(r.sent[0].url.searchParams.get('title'), '[시험] 푸시 경로 확인');
  noTopicLeak(r);
  const none = run({ args: ['--test-push'], topic: null });
  assert.equal(none.code, 1);
  assert.equal(none.sent.length, 0);
});

test('install --status: 설정됨/없음 · 토픽 값 미출력', () => {
  for (const [topic, want] of [[TOPIC, 'ntfy: 설정됨'], ['', 'ntfy: 없음'], [null, 'ntfy: 없음']]) {
    const root = mkdtempSync(join(tmpdir(), 'pw-status-'));
    mkdirSync(join(root, '.peer-watch'));
    if (topic !== null) writeFileSync(join(root, '.peer-watch/ntfy-topic'), `${topic}\n`);
    writeFileSync(join(root, 'launchctl'), '#!/bin/sh\nexit 1\n');
    chmodSync(join(root, 'launchctl'), 0o755);
    const r = spawnSync('/bin/bash', [join(SCRIPTS, 'peer-watch-install.sh'), '--status'],
      { encoding: 'utf8', timeout: 30_000, env: { PATH: `${root}:/usr/bin:/bin`, HOME: root } });
    rmSync(root, { recursive: true, force: true });
    assert.equal(r.status, 0);
    assert.ok(r.stdout.includes(want), r.stdout);
    assert.ok(!(r.stdout + r.stderr).includes(TOPIC));
  }
});
