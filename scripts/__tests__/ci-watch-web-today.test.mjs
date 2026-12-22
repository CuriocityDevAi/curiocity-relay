// M1-1222-B — 웹 tower 의 "오늘 타임라인" · "진행 중 수" 를 번호 속 날짜가 아니라 실제 시각으로 고른다.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { Server } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const root = mkdtempSync(join(tmpdir(), 'ci-watch-web-today-'));
after(() => rmSync(root, { recursive: true, force: true }));

// server.mjs 는 불러오기만 해도 켜진다 → 포트를 열지 않고, 주기 작업이 시험을 붙잡지 않게 한다.
// CI_WATCH_WEB_DIR 이 없으면 git 받기 · 스냅샷 push 도 하지 않는다.
delete process.env.CI_WATCH_WEB_DIR;
process.env.HOME = join(root, 'home');
process.env.CI_WATCH_RELAY_DIR = root;
mkdirSync(process.env.HOME);
Server.prototype.listen = function () { return this; };
const realSetInterval = globalThis.setInterval;
globalThis.setInterval = (...a) => realSetInterval(...a).unref();
const { buildTodayTimeline, countStartedClaims } = await import('../ci-watch-web/server.mjs');

const NOW = Date.parse('2026-12-22T04:45:00Z'); // WIB 11:45
const hAgo = (h) => new Date(NOW - h * 3600_000).toISOString();

let n = 0;
/** 빈 relay 폴더. 파일 mtime 은 늘 "방금" = 막 clone 한 상태. */
function relay() {
  const dir = join(root, `relay${n++}`);
  for (const d of ['pipeline', 'claims']) mkdirSync(join(dir, 'status', d), { recursive: true });
  return {
    dir,
    pipelinePath: (id) => join(dir, 'status/pipeline', `${id}.jsonl`),
    pipeline(id, ...starts) {
      const hub = id.slice(0, 2).toLowerCase();
      const evs = [{ ts: starts[0], id, hub, event: 'queued', model: 'opus' }, ...starts.map(ts => ({ ts, id, hub: '?', event: 'started' }))];
      writeFileSync(this.pipelinePath(id), evs.map(e => JSON.stringify(e)).join('\n') + '\n');
    },
    claim(id, state, at) {
      writeFileSync(join(dir, 'status/claims', `${id}.json`), JSON.stringify({ id, hub: id.slice(0, 2).toLowerCase(), state, at }));
    },
    ids(now = NOW) { return Object.values(buildTodayTimeline(dir, now)).flat().map(e => e.id).sort(); },
  };
}

test('타임라인: 번호 1219 라도 오늘 시작했으면 나온다 · 끝난 시각과 허브가 붙는다', () => {
  const r = relay();
  r.pipeline('M1-1219-CW', hAgo(3));
  r.claim('M1-1219-CW', 'done', hAgo(2));
  assert.deepEqual(buildTodayTimeline(r.dir, NOW), {
    m1: [{ id: 'M1-1219-CW', startMs: NOW - 3 * 3600_000, endMs: NOW - 2 * 3600_000, model: 'opus' }],
  });
});

test('타임라인: 번호가 오늘(1222)이어도 3주 전에 시작한 것은 안 나온다', () => {
  const r = relay();
  r.pipeline('M1-1222-A', hAgo(21 * 24));
  assert.deepEqual(r.ids(), []);
});

test('타임라인: WIB 자정 앞뒤 1분', () => {
  const r = relay();
  r.pipeline('M1-1219-A', '2026-12-21T16:59:00Z'); // 12-21 23:59 WIB
  r.pipeline('M1-1219-B', '2026-12-21T17:01:00Z'); // 12-22 00:01 WIB
  assert.deepEqual(r.ids(), ['M1-1219-B']);
  assert.deepEqual(r.ids(Date.parse('2026-12-21T16:59:30Z')), ['M1-1219-A']);
});

test('타임라인: 어제 시작했다가 오늘 다시 시작한 것은 오늘 시작 시각으로 나온다', () => {
  const r = relay();
  r.pipeline('M1-1219-A', hAgo(30), hAgo(1));
  assert.equal(buildTodayTimeline(r.dir, NOW).m1[0].startMs, NOW - 3600_000);
});

test('타임라인: 다음 틱에 새로 생긴 줄 · 파일은 보이고 지운 파일은 빠진다', () => {
  const r = relay();
  r.pipeline('M1-1219-A', hAgo(30));
  r.pipeline('M1-1219-B', hAgo(2));
  assert.deepEqual(r.ids(), ['M1-1219-B']);
  r.pipeline('M1-1219-A', hAgo(30), hAgo(1));
  r.pipeline('M1-1219-C', hAgo(1));
  unlinkSync(r.pipelinePath('M1-1219-B'));
  assert.deepEqual(r.ids(), ['M1-1219-A', 'M1-1219-C']);
});

test('진행 중 수: 번호와 상관없이 started 만 · 48시간 넘은 것은 뺀다', () => {
  const r = relay();
  r.claim('M1-1219-CW', 'started', hAgo(1));
  r.claim('M1-1222-A', 'started', hAgo(47));
  r.claim('M1-1222-B', 'started', hAgo(49));
  r.claim('M1-1222-C', 'done', hAgo(1));
  assert.equal(countStartedClaims(r.dir, NOW), 2);
  r.claim('M1-1219-CW', 'done', hAgo(0));
  assert.equal(countStartedClaims(r.dir, NOW), 1);
});

test('폴더가 없으면 타임라인은 빈 것 · 진행 중 수는 모름(null)', () => {
  assert.deepEqual(buildTodayTimeline(join(root, 'none'), NOW), {});
  assert.equal(countStartedClaims(join(root, 'none'), NOW), null);
});
