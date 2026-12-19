/**
 * scripts/test/ci-watch-web-restart.test.mjs · M1-1219-E
 * tower 화면 서버가 불러오는 코드가 바뀌면 스스로 다시 켜지는지 — 목록 · 판정.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  MAX_ATTEMPTS, RETRY_MS, changedServerFiles, decideRestart, isServerFile, snapshotServerFiles,
} from '../ci-watch-web/restart-check.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

/** 파일 하나가 불러오는 저장소 안 파일들. 읽을 줄 모르는 import() 는 조용히 넘기지 않고 던진다. */
function importsOf(file) {
  const src = readFileSync(file, 'utf8').replace(/^\s*(\/\/|\*|\/\*).*$/gm, '');
  const specs = [];
  for (const m of src.matchAll(/^\s*(?:import|export)\b[^;'"]*?\bfrom\s*['"]([^'"]+)['"]/gm)) specs.push(m[1]);
  for (const m of src.matchAll(/^\s*import\s*['"]([^'"]+)['"]/gm)) specs.push(m[1]);
  for (const m of src.matchAll(/(?<![\w.$])import\(\s*(.{0,120})/g)) {
    const lit = m[1].match(/^['"]([^'"]+)['"]\s*\)/);
    const joined = m[1].match(/^join\(HERE,\s*((?:'[^']+'(?:,\s*)?)+)\)\s*\)/);
    if (lit) specs.push(lit[1]);
    else if (joined) specs.push(`./${[...joined[1].matchAll(/'([^']+)'/g)].map(x => x[1]).join('/')}`);
    else throw new Error(`${relative(ROOT, file)}: 읽지 못한 import(${m[1]}`);
  }
  return specs.filter(s => s.startsWith('.')).map(s => resolve(dirname(file), s));
}

function importClosure(entries) {
  const seen = new Set();
  const todo = entries.map(e => join(ROOT, e));
  while (todo.length) {
    const f = todo.pop();
    if (seen.has(f)) continue;
    seen.add(f);
    todo.push(...importsOf(f));
  }
  return [...seen].map(f => relative(ROOT, f)).sort();
}

const BASE = {
  'scripts/tower.mjs': 'a', 'scripts/lib/ci-health.mjs': 'a', 'scripts/watch/plan.mjs': 'a',
};
const decide = (now, more = {}) => decideRestart({ boot: BASE, now: { ...BASE, ...now }, nowMs: 0, ...more });

test('server.mjs · tower.mjs 가 건너 건너 불러오는 파일이 모두 목록에 있다', () => {
  const files = importClosure(['scripts/ci-watch-web/server.mjs', 'scripts/tower.mjs']);
  // 따라가기가 헛돌지 않았는지: 두 · 세 다리 건너 파일까지 닿아야 한다
  for (const f of ['scripts/tower.mjs', 'scripts/lib/gh-rate-guard.mjs', 'scripts/ledger/reqs-check.mjs', 'scripts/ci-watch-web/restart-check.mjs']) {
    assert.ok(files.includes(f), `따라가지 못함: ${f}`);
  }
  assert.deepEqual(files.filter(f => !isServerFile(f)), [], '목록(SERVER_FILES)에 빠진 파일');
  const snap = snapshotServerFiles(ROOT);
  assert.deepEqual(files.filter(f => !snap[f]), [], '디스크에서 읽지 못한 파일');
});

test('server.mjs 만 시작점으로 해도 tower.mjs 에 닿는다 (import(join(HERE …)) 를 읽는다)', () => {
  assert.ok(importClosure(['scripts/ci-watch-web/server.mjs']).includes('scripts/tower.mjs'));
});

test('tower.mjs 만 바뀜 → 켬', () => {
  const r = decide({ 'scripts/tower.mjs': 'b' });
  assert.equal(r.action, 'restart');
  assert.deepEqual(r.changed, ['scripts/tower.mjs']);
});

test('lib 만 바뀜 → 켬', () => {
  assert.equal(decide({ 'scripts/lib/ci-health.mjs': 'b' }).action, 'restart');
});

test('파일이 새로 생기거나 없어져도 켬', () => {
  assert.equal(decide({ 'scripts/watch/new.mjs': 'a' }).action, 'restart');
  assert.equal(decide({ 'scripts/watch/plan.mjs': undefined }).action, 'restart');
});

test('heartbeat · 상태 · 원장 · 큐만 바뀜 → 안 켬', () => {
  const r = decide({
    'status/ci-box.json': 'b', 'ledger/requests.md': 'b', 'queue/m1/M1-1219-E.md': 'b', 'scripts/hub-runner.mjs': 'b',
  });
  assert.equal(r.action, 'none');
});

test('시험 파일만 바뀜 → 안 켬', () => {
  const r = decide({
    'scripts/test/ci-watch-w158.test.mjs': 'b', 'scripts/__tests__/tower-gh-truth.test.mjs': 'b',
    'scripts/ci-watch-web/tests/ui.spec.mjs': 'b', 'scripts/ci-watch-web/tests/test-server.mjs': 'b',
    'scripts/lib/x.test.mjs': 'b',
  });
  assert.equal(r.action, 'none');
});

test('다시 켜기 실패 뒤 → 간격 동안 기다렸다가 재시도', () => {
  const now = { 'scripts/tower.mjs': 'b' };
  const first = decide(now);
  assert.equal(decide(now, { prev: first.state, nowMs: RETRY_MS - 1 }).action, 'wait');
  const again = decide(now, { prev: first.state, nowMs: RETRY_MS });
  assert.equal(again.action, 'restart');
  assert.equal(again.state.attempts, 2);
});

test('상한 넘음 → 멈춤 · 코드가 또 바뀌면 다시 센다', () => {
  let prev = null;
  let restarts = 0;
  for (let t = 0; t < 24 * 3600_000; t += 30_000) { // 하루치 30초 회차
    const r = decide({ 'scripts/tower.mjs': 'b' }, { prev, nowMs: t });
    if (r.action === 'restart') restarts++;
    prev = r.state;
  }
  assert.equal(restarts, MAX_ATTEMPTS);
  assert.equal(decide({ 'scripts/tower.mjs': 'b' }, { prev, nowMs: 1e12 }).action, 'stop');
  const next = decide({ 'scripts/tower.mjs': 'c' }, { prev, nowMs: 1e12 });
  assert.equal(next.action, 'restart');
  assert.equal(next.state.attempts, 1);
});

test('디스크 비교: 코드만 보고 시험 폴더 · 다른 파일은 보지 않는다', () => {
  const root = mkdtempSync(join(tmpdir(), 'web-restart-'));
  const put = (p, text) => { mkdirSync(dirname(join(root, p)), { recursive: true }); writeFileSync(join(root, p), text); };
  try {
    put('scripts/tower.mjs', '1');
    put('scripts/lib/a.mjs', '1');
    put('scripts/ci-watch-web/tests/t.mjs', '1');
    put('status/ci-box.json', '1');
    const boot = snapshotServerFiles(root);
    assert.deepEqual(Object.keys(boot).sort(), ['scripts/lib/a.mjs', 'scripts/tower.mjs']);
    put('scripts/ci-watch-web/tests/t.mjs', '2');
    put('status/ci-box.json', '2');
    assert.deepEqual(changedServerFiles(boot, snapshotServerFiles(root)), []);
    put('scripts/lib/a.mjs', '2');
    assert.deepEqual(changedServerFiles(boot, snapshotServerFiles(root)), ['scripts/lib/a.mjs']);
  } finally { rmSync(root, { recursive: true, force: true }); }
});
