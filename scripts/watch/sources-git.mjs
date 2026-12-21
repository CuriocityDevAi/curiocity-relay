// scripts/watch/sources-git.mjs  M2-1125-T — async git reads (스피너 freeze 방지)
// relay 작업 트리 대신 origin/main git 오브젝트에서 데이터를 읽어 stale 방지.
// 러너 폴더(~/projects/curiocity-relay)가 origin/main 보다 뒤처져도 최신 데이터를 보장.

import { execFileSync, spawn, execFile } from 'node:child_process';
import { promisify } from 'node:util';
const _execFileAsync = promisify(execFile);

// ── 모듈 레벨 fetch 상태 ─────────────────────────────────────────────────
const _fs = {
  sha: null,
  fetchedAt: 0,
  repoRoot: null,
};

const FETCH_INTERVAL_MS = 30_000;

/**
 * 30초 최소 간격으로 git fetch origin main 을 실행한다.
 * 실패해도 계속 (fetch 불가 환경에서도 작동).
 */
export function maybeGitFetch(repoRoot, nowMs = Date.now()) {
  if (nowMs - _fs.fetchedAt < FETCH_INTERVAL_MS && _fs.repoRoot === repoRoot) return;
  _fs.repoRoot = repoRoot;
  _fs.fetchedAt = nowMs; // 실패 시 연속 재시도 방지
  try {
    execFileSync('git', ['-C', repoRoot, 'fetch', 'origin', 'main', '--quiet'], {
      timeout: 10_000, stdio: 'ignore',
    });
    const sha = execFileSync('git', ['-C', repoRoot, 'rev-parse', 'origin/main'], {
      timeout: 5_000, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'],
    }).trim().slice(0, 7);
    _fs.sha = sha;
  } catch {
    // fetch 실패해도 기존 origin/main ref 로 계속 읽기 시도
  }
}

/**
 * 비동기 git fetch: 타임아웃 보장, 실패해도 resolve.
 * @returns {Promise<void>}
 */
export function maybeGitFetchAsync(repoRoot, nowMs = Date.now(), timeoutMs = 10_000) {
  if (nowMs - _fs.fetchedAt < FETCH_INTERVAL_MS && _fs.repoRoot === repoRoot) {
    return Promise.resolve();
  }
  _fs.repoRoot = repoRoot;
  _fs.fetchedAt = nowMs;
  return new Promise(resolve => {
    const child = spawn('git', ['-C', repoRoot, 'fetch', 'origin', 'main', '--quiet'], {
      stdio: 'ignore',
    });
    const timer = setTimeout(() => { try { child.kill(); } catch {} resolve(); }, timeoutMs);
    child.on('close', () => {
      clearTimeout(timer);
      try {
        const sha = execFileSync('git', ['-C', repoRoot, 'rev-parse', 'origin/main'], {
          timeout: 3_000, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'],
        }).trim().slice(0, 7);
        _fs.sha = sha;
      } catch {}
      resolve();
    });
    child.on('error', () => { clearTimeout(timer); resolve(); });
  });
}

/**
 * 마지막 fetch 기준 데이터 출처 정보.
 */
export function getDataOrigin(nowMs = Date.now()) {
  return {
    sha: _fs.sha,
    ageSec: _fs.fetchedAt ? Math.round((nowMs - _fs.fetchedAt) / 1000) : null,
  };
}

/** fetch 인터벌 가드 리셋 — 측정/테스트용 강제 재fetch 에 사용. */
export function resetFetchGuard() {
  _fs.fetchedAt = 0;
}

/**
 * fetch 없이 로컬 `git rev-parse origin/main` (~수 ms) 으로 sha 를 읽어 _fs.sha 에 채운다.
 * skipFetch 경로에서 @(unknown) 방지용. 이미 sha 가 있으면 덮어쓰지 않는다.
 */
export function readLocalOriginSha(repoRoot) {
  if (_fs.sha && _fs.repoRoot === repoRoot) return _fs.sha;
  try {
    const sha = execFileSync('git', ['-C', repoRoot, 'rev-parse', 'origin/main'], {
      timeout: 3_000, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'],
    }).trim().slice(0, 7);
    _fs.sha = sha;
    _fs.repoRoot = repoRoot;
    return sha;
  } catch {
    return null;
  }
}

// ── 저수준 git 읽기 ──────────────────────────────────────────────────────

export function gitShowText(repoRoot, relPath, ref = 'origin/main') {
  try {
    return execFileSync(
      'git', ['-C', repoRoot, 'show', `${ref}:${relPath}`],
      { timeout: 5_000, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
    );
  } catch { return null; }
}

export function gitShowJson(repoRoot, relPath, ref = 'origin/main') {
  const txt = gitShowText(repoRoot, relPath, ref);
  if (!txt) return null;
  try { return JSON.parse(txt); } catch { return null; }
}

export function gitShowJsonl(repoRoot, relPath) {
  const txt = gitShowText(repoRoot, relPath);
  if (!txt) return [];
  return txt.split('\n').filter(Boolean)
    .map(l => { try { return JSON.parse(l); } catch { return null; } })
    .filter(Boolean);
}

export function gitListPaths(repoRoot, prefix) {
  try {
    const out = execFileSync(
      'git', ['-C', repoRoot, 'ls-tree', '-r', '--name-only', 'origin/main', prefix],
      { timeout: 5_000, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
    );
    return out.split('\n').filter(Boolean);
  } catch { return []; }
}

/**
 * git cat-file --batch 응답 버퍼를 파싱해 Map<path, text|null> 로 변환.
 * sync/async 양쪽에서 공유.
 */
function _parseCatFileBatch(raw, relPaths) {
  const result = new Map();
  let pos = 0;
  for (const p of relPaths) {
    const nl = raw.indexOf(0x0a, pos);
    if (nl < 0) { result.set(p, null); continue; }
    const header = raw.slice(pos, nl).toString('utf8');
    pos = nl + 1;
    const parts = header.split(' ');
    if (parts[1] === 'missing' || parts.length < 3) { result.set(p, null); continue; }
    const size = parseInt(parts[2], 10);
    if (isNaN(size) || size < 0) { result.set(p, null); continue; }
    result.set(p, raw.slice(pos, pos + size).toString('utf8'));
    pos += size + 1;
  }
  return result;
}

/**
 * git cat-file --batch 로 여러 경로를 프로세스 1개로 한 번에 읽기.
 * @param {string} repoRoot
 * @param {string[]} relPaths  'status/claims/X.json' 형태
 * @returns {Map<string, string|null>}  path → 내용 or null
 */
export function gitCatFileBatch(repoRoot, relPaths, toSpec = p => `origin/main:${p}`) {
  const result = new Map();
  if (relPaths.length === 0) return result;
  const input = relPaths.map(toSpec).join('\n') + '\n';
  let raw;
  try {
    raw = execFileSync('git', ['-C', repoRoot, 'cat-file', '--batch'], {
      input,
      timeout: 15_000,
      maxBuffer: 32 * 1024 * 1024,
    }); // Buffer
  } catch {
    for (const p of relPaths) result.set(p, null);
    return result;
  }
  return _parseCatFileBatch(raw, relPaths);
}

// ── 고수준 relay 데이터 접근 ─────────────────────────────────────────────

export function readAllJsonGit(repoRoot) {
  // M2-1126-T: all.json 가 runner-status branch 로 이동 → 그 branch 에서 먼저 읽기
  return gitShowJson(repoRoot, 'all.json', 'runner-status')
    ?? gitShowJson(repoRoot, 'status/runners/all.json');
}

export function readClaimGit(repoRoot, id) {
  return gitShowJson(repoRoot, `status/claims/${id}.json`);
}

const _PROMPT_ID_RE = /^[MRTNK]\d-\d{4}-[A-Z]+$/;

// ── claim 전체 읽기 (M1-1221-A) ──────────────────────────────────────────
// 번호 속 날짜로 거르지 않는다 — 옛 번호를 이어 써도 끝난 시각(at)으로 셀 수 있어야 한다.
// 대신 blob sha 로 기억한다: 내용이 같으면 sha 가 같으므로 낡을 수 없고, 둘째 틱부터는 바뀐 claim 만 읽는다.
const _claimBySha = new Map(); // blob sha → claim 객체 (JSON 이 깨졌으면 null)
const CLAIM_LS_ARGS = ['ls-tree', '-r', 'origin/main', 'status/claims'];

function _claimShas(lsOut) {
  const shas = [];
  for (const line of lsOut.split('\n')) {
    const m = line.match(/^\d+ blob ([0-9a-f]+)\t(.+)\.json$/);
    if (m && _PROMPT_ID_RE.test(m[2].split('/').pop())) shas.push(m[1]);
  }
  return shas;
}

const _unreadShas = (shas) => [...new Set(shas)].filter(s => !_claimBySha.has(s));

function _claimsFrom(shas, texts) {
  for (const [sha, text] of texts) {
    if (text == null) continue; // 읽기 실패 — 기억하지 않고 다음 틱에 다시 읽는다
    let claim = null;
    try { claim = JSON.parse(text); } catch {}
    _claimBySha.set(sha, claim);
  }
  const out = shas.map(s => _claimBySha.get(s)).filter(Boolean);
  if (_claimBySha.size > shas.length * 2) { // 옛 내용이 끝없이 쌓이지 않게
    const live = new Set(shas);
    for (const sha of _claimBySha.keys()) if (!live.has(sha)) _claimBySha.delete(sha);
  }
  return out;
}

/** origin/main 의 claim 전부. 프로세스 최대 2개(ls-tree + 새 blob 이 있을 때만 cat-file). */
export function scanClaimsDirGitFast(repoRoot) {
  let ls;
  try {
    ls = execFileSync('git', ['-C', repoRoot, ...CLAIM_LS_ARGS], {
      timeout: 5_000, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'],
    });
  } catch { return []; }
  const shas = _claimShas(ls);
  return _claimsFrom(shas, gitCatFileBatch(repoRoot, _unreadShas(shas), s => s));
}

// ── 파일이 main 에 들어온 시각 (M1-1221-A) ───────────────────────────────
// git 으로 받은 파일의 mtime 은 "받은 시각" 이라 새로 clone 하면 전부 방금이 된다 → 커밋 시각을 쓴다.
const ADDED_DIRS = ['queue', 'm0', 'm1', 'm2', 'm3', 't0', 'n0', 'r0', 'k0', 'k1', 'k2'];
let _added = { key: null, map: null };

const _addedArgs = (repoRoot, sinceMs) => ['-C', repoRoot, 'log', '--no-renames', '--diff-filter=A', '--name-only',
  `--since=${new Date(sinceMs).toISOString()}`, '--format=@%ct %P', 'origin/main', '--', ...ADDED_DIRS];

function _parseAdded(out) {
  const map = new Map();
  let at = null;
  for (const line of out.split('\n')) {
    const m = line.match(/^@(\d+) (.*)$/);
    // 부모 없는 커밋 = 얕은 clone 의 끝. 모든 파일이 "추가" 로 보이므로 세지 않는다.
    if (m) at = m[2] ? Number(m[1]) * 1000 : null;
    else if (line && at != null && !map.has(line)) map.set(line, at); // 최신 커밋이 먼저 나온다
  }
  return map;
}

/**
 * sinceMs 뒤에 main 에 들어온 파일 → 커밋 시각(ms). 여기 없으면 그보다 옛 파일이다.
 * git 저장소가 아니거나 조회에 실패하면 null(모름). origin/main 이 그대로면 다시 읽지 않는다.
 * @returns {Map<string, number>|null}
 */
export function gitAddedSince(repoRoot, sinceMs) {
  try {
    const opt = { timeout: 10_000, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] };
    const sha = execFileSync('git', ['-C', repoRoot, 'rev-parse', '--verify', 'origin/main'], opt).trim();
    const key = `${repoRoot}|${sha}|${sinceMs}`;
    if (_added.key !== key) _added = { key, map: _parseAdded(execFileSync('git', _addedArgs(repoRoot, sinceMs), opt)) };
    return _added.map;
  } catch { return null; }
}

export function scanClaimsDirGit(repoRoot) {
  return scanClaimsDirGitFast(repoRoot);
}

// ── 비동기 git 읽기 (이벤트 루프 비차단 — 스피너 freeze 방지) ──────────────

export async function gitShowTextAsync(repoRoot, relPath, ref = 'origin/main') {
  try {
    const { stdout } = await _execFileAsync(
      'git', ['-C', repoRoot, 'show', `${ref}:${relPath}`],
      { timeout: 5_000, maxBuffer: 4 * 1024 * 1024 },
    );
    return stdout;
  } catch { return null; }
}

export async function gitListPathsAsync(repoRoot, prefix) {
  try {
    const { stdout } = await _execFileAsync(
      'git', ['-C', repoRoot, 'ls-tree', '-r', '--name-only', 'origin/main', prefix],
      { timeout: 5_000, maxBuffer: 2 * 1024 * 1024 },
    );
    return stdout.split('\n').filter(Boolean);
  } catch { return []; }
}

export async function gitCatFileBatchAsync(repoRoot, relPaths, toSpec = p => `origin/main:${p}`) {
  if (relPaths.length === 0) return new Map();
  const input = relPaths.map(toSpec).join('\n') + '\n';
  return new Promise(resolve => {
    const child = spawn('git', ['-C', repoRoot, 'cat-file', '--batch'], {
      stdio: ['pipe', 'pipe', 'ignore'],
    });
    const chunks = [];
    child.stdout.on('data', c => chunks.push(c));
    const timer = setTimeout(() => {
      try { child.kill(); } catch {}
      const r = new Map();
      for (const p of relPaths) r.set(p, null);
      resolve(r);
    }, 15_000);
    child.on('close', () => {
      clearTimeout(timer);
      resolve(_parseCatFileBatch(Buffer.concat(chunks), relPaths));
    });
    child.on('error', () => {
      clearTimeout(timer);
      const r = new Map();
      for (const p of relPaths) r.set(p, null);
      resolve(r);
    });
    child.stdin.write(input);
    child.stdin.end();
  });
}

export async function readAllJsonGitAsync(repoRoot) {
  // M2-1126-T: all.json 가 runner-status branch 로 이동 → 그 branch 에서 먼저 읽기
  const txt = await gitShowTextAsync(repoRoot, 'all.json', 'runner-status')
    ?? await gitShowTextAsync(repoRoot, 'status/runners/all.json');
  if (!txt) return null;
  try { return JSON.parse(txt); } catch { return null; }
}

export async function readClaimGitAsync(repoRoot, id) {
  const txt = await gitShowTextAsync(repoRoot, `status/claims/${id}.json`);
  if (!txt) return null;
  try { return JSON.parse(txt); } catch { return null; }
}

export async function scanClaimsDirGitFastAsync(repoRoot) {
  let ls;
  try {
    ({ stdout: ls } = await _execFileAsync('git', ['-C', repoRoot, ...CLAIM_LS_ARGS], { timeout: 5_000, maxBuffer: 32 * 1024 * 1024 }));
  } catch { return []; }
  const shas = _claimShas(ls);
  return _claimsFrom(shas, await gitCatFileBatchAsync(repoRoot, _unreadShas(shas), s => s));
}

/** gitAddedSince 의 비동기판 — 같은 기억을 나눠 쓴다. */
export async function gitAddedSinceAsync(repoRoot, sinceMs) {
  try {
    const opt = { timeout: 10_000, maxBuffer: 32 * 1024 * 1024 };
    const sha = (await _execFileAsync('git', ['-C', repoRoot, 'rev-parse', '--verify', 'origin/main'], opt)).stdout.trim();
    const key = `${repoRoot}|${sha}|${sinceMs}`;
    if (_added.key !== key) _added = { key, map: _parseAdded((await _execFileAsync('git', _addedArgs(repoRoot, sinceMs), opt)).stdout) };
    return _added.map;
  } catch { return null; }
}
