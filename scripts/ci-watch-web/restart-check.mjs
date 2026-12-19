// scripts/ci-watch-web/restart-check.mjs  M1-1219-E — 서버를 다시 켤지 판정
// 켤 때 읽은 코드(boot)와 지금 디스크의 코드(now)를 비교한다. "이번에 받은 변경"이 아니라
// 늘 켤 때와 비교하므로 한 번 놓쳐도 다음 회차에 따라잡고, 새로 켜진 서버는 둘이 같아 또 켜지 않는다.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

// 서버가 불러오는 코드 자리. 빠진 것이 없는지는 scripts/test/ci-watch-web-restart.test.mjs 가
// server.mjs · tower.mjs 의 import 를 끝까지 따라가 확인한다.
export const SERVER_FILES = [
  'scripts/ci-watch-web/',
  'scripts/watch/',
  'scripts/lib/',
  'scripts/tower.mjs',
  'scripts/ledger/reqs-check.mjs',
];
const CODE_RE = /\.(mjs|js|html)$/;
const TEST_RE = /(^|\/)(tests?|__tests__|node_modules)\/|\.(test|spec)\.m?js$/;

export const RETRY_MS = 5 * 60_000; // 실패한 다시 켜기는 5분 간격으로
export const MAX_ATTEMPTS = 5;      // 같은 코드에 5번까지. 코드가 또 바뀌면 처음부터 센다

export function isServerFile(path) {
  if (!CODE_RE.test(path) || TEST_RE.test(path)) return false;
  return SERVER_FILES.some(p => (p.endsWith('/') ? path.startsWith(p) : path === p));
}

/** 디스크의 서버 코드 → { 저장소 기준 경로: 내용 해시 } */
export function snapshotServerFiles(root) {
  const out = {};
  const visit = (rel) => {
    let isDir;
    try { isDir = statSync(join(root, rel)).isDirectory(); } catch { return; }
    if (isDir) {
      if (TEST_RE.test(`${rel}/`)) return;
      for (const name of readdirSync(join(root, rel))) visit(`${rel}/${name}`);
    } else if (isServerFile(rel)) {
      out[rel] = createHash('sha1').update(readFileSync(join(root, rel))).digest('hex');
    }
  };
  for (const p of SERVER_FILES) visit(p.replace(/\/$/, ''));
  return out;
}

export function changedServerFiles(boot, now) {
  return [...new Set([...Object.keys(boot), ...Object.keys(now)])]
    .filter(f => isServerFile(f) && boot[f] !== now[f])
    .sort();
}

/**
 * 순수 함수. prev = 지난 판정의 state (처음은 null).
 * action: 'none' 바뀐 것 없음 · 'restart' 지금 켠다 · 'wait' 간격 기다림 · 'stop' 상한 넘음
 */
export function decideRestart({ boot, now, prev = null, nowMs, retryMs = RETRY_MS, maxAttempts = MAX_ATTEMPTS }) {
  const changed = changedServerFiles(boot, now);
  if (!changed.length) return { action: 'none', changed, state: null };
  const key = changed.map(f => `${f}:${now[f] ?? '-'}`).join('\n');
  const last = prev?.key === key ? prev : { key, attempts: 0, lastMs: null };
  if (last.attempts >= maxAttempts) return { action: 'stop', changed, state: last };
  if (last.lastMs !== null && nowMs - last.lastMs < retryMs) return { action: 'wait', changed, state: last };
  return { action: 'restart', changed, state: { key, attempts: last.attempts + 1, lastMs: nowMs } };
}
