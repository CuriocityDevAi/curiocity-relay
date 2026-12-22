#!/usr/bin/env node
// scripts/ci-watch-web/server.mjs  M3-1204-B — ci-watch 웹 서버 (Tailscale 전용)
// Usage: node ~/projects/curiocity-relay-web/scripts/ci-watch-web/server.mjs
// Bind: 100.82.115.70:7700 (Tailscale IP 전용 — 0.0.0.0 금지)
// M1-1128-D: CI_WATCH_WEB_DIR = 읽기 전용 clone — git fetch+reset 만 · 커밋 금지
// M2-1128-D: 스냅샷 push (ci-watch-state 브랜치 · 60초 · git plumbing) + 타임라인 · 클레임 수
// M2-1129-G: TUI SSE 엔드포인트 (/api/tui-sse) — renderLayout ANSI 프레임 스트리밍
// M2-1129-I: SSE pipelineCount · tuiFrames · serverUiCompat · gitRefresh 서버 자동 재시작
// M3-1204-B: CI_WATCH_PORT / CI_WATCH_HOST 환경변수 지원 · _runnerPidMismatch 플래그

import { createServer } from 'node:http';
import { readFileSync, mkdirSync, writeFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { execFile, exec } from 'node:child_process';
import { promisify } from 'node:util';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';
import { renderLayout, spinnerChar } from '../watch/ci-watch-render.mjs';
import { BLOCKED_CLAIM_MAX_H, applyServerFetchDefault, getGhTruth } from '../watch/gh-truth.mjs';
import { MAX_ATTEMPTS, decideRestart, snapshotServerFiles } from './restart-check.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const TAILSCALE_IP = '100.82.115.70';
const PORT = parseInt(process.env.CI_WATCH_PORT || '7700', 10);
const BIND_HOST = process.env.CI_WATCH_HOST || TAILSCALE_IP;
const STATE_DIR = join(homedir(), '.ci-watch-web');
const STATE_FILE = join(STATE_DIR, 'state.json');
const SNAPSHOT_MS = 60_000;

const execFileAsync = promisify(execFile);
const execAsync    = promisify(exec);

const SERVER_UI_COMPAT = 'M2-1129-I';

// M1-1128-D: 읽기 전용 clone 전용 경로 (heartbeat clone 과 완전 분리)
const RELAY_DIR = process.env.CI_WATCH_WEB_DIR || null;
// CI_WATCH_GIT_BRANCH: 추적할 브랜치 (기본 main · 머지 전 테스트 시 PR 브랜치명 지정)
const GIT_BRANCH = process.env.CI_WATCH_GIT_BRANCH || 'main';
// all.json 을 runner-status 브랜치에서 읽어 status-wt 로 동기화 (MacBook 러너 데이터)
const STATUS_WT_DIR = join(homedir(), '.hub-runner', 'status-wt');
const ALL_JSON_WT_PATH = join(STATUS_WT_DIR, 'all.json');
const GIT_REFRESH_MS = 30_000;

// M1-1219-E: 지금 도는 코드의 내용. 첫 gitRefresh 가 파일을 바꾸기 전에 적어 둔다.
const CODE_ROOT = join(HERE, '..', '..');
const BOOT_FILES = snapshotServerFiles(CODE_ROOT);
let _restartState = null;
let _restartStopLogged = null;

// 켤 때와 코드가 다르면 launchctl kickstart 로 다시 켠다. 성공하면 이 프로세스는 끝난다.
// 살아 있으면 실패한 것이므로 다음 회차가 간격 · 상한 안에서 다시 시도한다.
function restartIfCodeChanged() {
  const uid = typeof process.getuid === 'function' ? process.getuid() : null;
  if (uid === null) return;
  const { action, changed, state } = decideRestart({
    boot: BOOT_FILES, now: snapshotServerFiles(CODE_ROOT), prev: _restartState, nowMs: Date.now(),
  });
  _restartState = state;
  if (action === 'stop' && _restartStopLogged !== state.key) {
    _restartStopLogged = state.key;
    console.error(`[ci-watch-web] 다시 켜기 ${MAX_ATTEMPTS}번 실패 — 멈춤 (코드가 또 바뀌면 다시 시도)`);
  }
  if (action !== 'restart') return;
  console.log(`[ci-watch-web] 서버 코드 변경 ${changed.length}개(${changed.slice(0, 3).join(' · ')}) — 재시작 ${state.attempts}/${MAX_ATTEMPTS}`);
  exec(`launchctl kickstart -k gui/${uid}/com.curiocity.ci-watch-web`, (err) => {
    if (err) console.error('[ci-watch-web] launchctl kickstart 실패:', err.message);
  });
}

async function gitRefresh() {
  if (!RELAY_DIR) return;

  // GIT_BRANCH 를 origin 으로 강제 동기화 (read-only clone: 커밋 절대 안 함)
  try {
    await execFileAsync('git', ['fetch', 'origin', GIT_BRANCH, '--quiet'],
      { cwd: RELAY_DIR, timeout: 20_000 });
    await execFileAsync('git', ['reset', '--hard', `origin/${GIT_BRANCH}`],
      { cwd: RELAY_DIR, timeout: 10_000 });
  } catch (e) {
    console.error(`[ci-watch-web] ${GIT_BRANCH} 갱신 실패:`, e.message);
  }

  // 받기가 실패했어도 확인한다 — 지난 회차에 놓친 변경을 여기서 따라잡는다.
  try { restartIfCodeChanged(); } catch (e) { console.error('[ci-watch-web] 재시작 판정 실패:', e.message); }

  // runner-status 브랜치의 all.json(MacBook 러너 데이터)을 가져와 status-wt에 씀.
  try {
    await execFileAsync('git', ['fetch', 'origin', 'runner-status', '--quiet'],
      { cwd: RELAY_DIR, timeout: 20_000 });
    const { stdout } = await execFileAsync('git', ['show', 'FETCH_HEAD:all.json'],
      { cwd: RELAY_DIR, timeout: 10_000, maxBuffer: 2 * 1024 * 1024 });
    if (stdout && stdout.trim()) {
      if (!existsSync(STATUS_WT_DIR)) mkdirSync(STATUS_WT_DIR, { recursive: true });
      writeFileSync(ALL_JSON_WT_PATH, stdout);
    }
  } catch (e) {
    console.error('[ci-watch-web] runner-status 갱신 실패:', e.message);
  }
}

// 시작 시 즉시 1회 + 30초 주기 갱신
let _gitRefreshP = gitRefresh();
setInterval(() => { _gitRefreshP = gitRefresh(); }, GIT_REFRESH_MS);

// M1-1212-I: gitRefresh(30초)와 collectData(60초)가 같은 clone 에서 동시에 fetch 하면 한쪽이
// "cannot lock ref" 로 실패한다 → 진행 중인 gitRefresh 를 먼저 기다린다 (최대 10초 · 화면 응답 보호).
async function waitGitRefresh(maxMs = 10_000) {
  let timer;
  const cap = new Promise(r => { timer = setTimeout(r, maxMs); });
  await Promise.race([_gitRefreshP.catch(() => {}), cap]);
  clearTimeout(timer);
}

// M1-1212-I: 서버는 r 키가 없다 → GitHub 사본을 60초마다 다시 받는다 (터미널 tower 기본은 끔 그대로).
const GH_FETCH_SEC = applyServerFetchDefault();
console.log(`[ci-watch-web] GitHub 자동 fetch 간격 TOWER_GH_FETCH_SEC=${GH_FETCH_SEC}`);

const isoOrNull = (ms) => (ms ? new Date(ms).toISOString() : null);

const { collectData, buildSearchIndex, searchIndex: searchPrompts } = await import(join(HERE, '..', 'tower.mjs'));

const ANSI_RE = /\x1b\[[0-9;]*m/g;

function deepStripAnsi(val) {
  if (typeof val === 'string') return val.replace(ANSI_RE, '');
  if (Array.isArray(val)) return val.map(deepStripAnsi);
  if (val instanceof Map) {
    const obj = {};
    for (const [k, v] of val) obj[String(k)] = deepStripAnsi(v);
    return obj;
  }
  if (val && typeof val === 'object') {
    const obj = {};
    for (const [k, v] of Object.entries(val)) {
      if (k.startsWith('_')) continue;
      obj[k] = deepStripAnsi(v);
    }
    return obj;
  }
  return val;
}

// WIB 날짜 "2026-12-22"
const wibDay = (ms) => new Date(ms + 7 * 3600_000).toISOString().slice(0, 10);

// M1-1222-B: 파일이 수천 개라 매 틱 다 읽지 않는다 — 크기나 mtime 이 달라진 파일만 다시 읽는다.
// mtime 은 "바뀌었나" 확인에만 쓴다. 언제 일어난 일인지는 늘 파일 안의 ts · at 으로 정한다.
const _parsedFiles = new Map(); // 폴더 → Map(파일 이름 → { key, value })

/** dir 안의 ext 파일을 parse 한 값들 → Map(확장자 뺀 이름 → 값). 폴더를 못 읽으면 null. */
function readDirCached(dir, ext, parse) {
  let files;
  try { files = readdirSync(dir).filter(f => f.endsWith(ext)); }
  catch { return null; }
  const prev = _parsedFiles.get(dir);
  const next = new Map(); // 지워진 파일은 여기서 빠진다
  const out = new Map();
  for (const file of files) {
    try {
      const path = join(dir, file);
      const st = statSync(path);
      const key = `${st.size}:${st.mtimeMs}`;
      let hit = prev?.get(file);
      if (hit?.key !== key) hit = { key, value: parse(readFileSync(path, 'utf8')) };
      next.set(file, hit);
      out.set(file.slice(0, -ext.length), hit.value);
    } catch {} // 못 읽음 · 깨진 JSON — 기억하지 않고 다음 틱에 다시 읽는다
  }
  _parsedFiles.set(dir, next);
  return out;
}

function parsePipeline(text) {
  const p = { hub: null, model: null, starts: [] };
  for (const line of text.split('\n')) {
    try {
      const ev = JSON.parse(line);
      if (ev.event !== 'queued' && ev.event !== 'started') continue;
      if (ev.hub && ev.hub !== '?') p.hub = ev.hub;
      if (ev.event === 'queued') p.model ??= ev.model ?? null;
      const ms = Date.parse(ev.ts);
      if (ev.event === 'started' && Number.isFinite(ms)) p.starts.push(ms);
    } catch {}
  }
  return p;
}

// 오늘 타임라인: pipeline JSONL + claims 로 허브별 프롬프트 세그먼트 구성
// M1-1222-B: "오늘" = started 시각의 WIB 날짜. 번호 속 날짜는 보지 않는다.
export function buildTodayTimeline(relayDir, nowMs = Date.now()) {
  if (!relayDir) return {};
  const claimsDir = join(relayDir, 'status', 'claims');
  const pipelines = readDirCached(join(relayDir, 'status', 'pipeline'), '.jsonl', parsePipeline);
  if (!pipelines) return {};

  const today = wibDay(nowMs);
  const entries = {}; // id → { id, hub, startMs, endMs, model }
  for (const [id, p] of pipelines) {
    const startMs = p.starts.find(ms => wibDay(ms) === today);
    if (startMs === undefined) continue;
    entries[id] = { id, hub: p.hub, startMs, endMs: null, model: p.model };
  }

  // claims 로 endMs · hub 보완
  if (existsSync(claimsDir)) {
    for (const id of Object.keys(entries)) {
      const claimPath = join(claimsDir, `${id}.json`);
      if (!existsSync(claimPath)) continue;
      try {
        const claim = JSON.parse(readFileSync(claimPath, 'utf8'));
        if (claim.state === 'done') {
          // done_at 우선 (수동 완료 경로 포함), 없으면 at 사용
          const endTs = claim.done_at || claim.at;
          if (endTs) entries[id].endMs = new Date(endTs).getTime();
        } else if (claim.state === 'blocked' && claim.at) {
          entries[id].endMs = new Date(claim.at).getTime();
        }
        if (!entries[id].hub && claim.hub) entries[id].hub = claim.hub;
      } catch {}
    }
  }

  // 허브별 그룹화
  const result = {};
  for (const e of Object.values(entries)) {
    if (!e.hub || !e.startMs) continue;
    if (!result[e.hub]) result[e.hub] = [];
    result[e.hub].push({ id: e.id, startMs: e.startMs, endMs: e.endMs, model: e.model });
  }
  // 각 허브 내 시작 시간 순 정렬
  for (const hub of Object.keys(result)) {
    result[hub].sort((a, b) => a.startMs - b.startMs);
  }
  return result;
}

// 지금 started(미완료) claim 수 — 번호는 보지 않는다. 48시간 넘은 것은 러너 stale-auto 와 같이 버려진 것으로 보고 뺀다.
export function countStartedClaims(relayDir, nowMs = Date.now()) {
  if (!relayDir) return null;
  const claims = readDirCached(join(relayDir, 'status', 'claims'), '.json',
    (text) => { const { state, at } = JSON.parse(text); return { state, atMs: Date.parse(at) }; });
  if (!claims) return null;
  return [...claims.values()]
    .filter(c => c.state === 'started' && nowMs - c.atMs <= BLOCKED_CLAIM_MAX_H * 3600_000).length;
}

// 큐 파일에서 "N분 상한" 파싱 — 없으면 60
function parseQueueLimit(relayDir, hub, id) {
  if (!relayDir || !hub || !id) return 60;
  const qPath = join(relayDir, 'queue', hub, `${id}.md`);
  if (!existsSync(qPath)) return 60;
  try {
    const text = readFileSync(qPath, 'utf8');
    const m = text.match(/(\d+)분\s*상한/);
    return m ? parseInt(m[1], 10) : 60;
  } catch { return 60; }
}

// pipelinePrompts 에서 각 ID 의 큐 상한 맵 구성
function buildQueueLimits(relayDir, pipelinePrompts) {
  if (!relayDir || !Array.isArray(pipelinePrompts)) return {};
  const limits = {};
  for (const p of pipelinePrompts) {
    if (p.id && p.hub) {
      limits[p.id] = parseQueueLimit(relayDir, p.hub, p.id);
    }
  }
  return limits;
}

// ── 스냅샷 push (ci-watch-state 브랜치 · git plumbing · main 오염 금지) ─────────
// RELAY_DIR 의 git 오브젝트 DB 를 사용하되 로컬 브랜치 전환 없음.
const SNAP_TMP   = '/tmp/ci-watch-snap-state.json';
const TREE_TMP   = '/tmp/ci-watch-snap-tree.txt';

async function pushSnapshot(state) {
  if (!RELAY_DIR) return;
  try {
    const content = JSON.stringify(state, null, 2);

    // 1) blob 생성 (temp file 경유 — SSH 환경에서 stdin pipe 불안정)
    writeFileSync(SNAP_TMP, content);
    const { stdout: blobOut } = await execFileAsync(
      'git', ['hash-object', '-w', SNAP_TMP],
      { cwd: RELAY_DIR, timeout: 10_000 },
    );
    const blobSha = blobOut.trim();

    // 2) tree 생성 (temp file 경유)
    const treeInput = `100644 blob ${blobSha}\tstate.json`;
    writeFileSync(TREE_TMP, treeInput);
    const { stdout: treeOut } = await execAsync(
      `git mktree < ${TREE_TMP}`,
      { cwd: RELAY_DIR, timeout: 10_000 },
    );
    const treeSha = treeOut.trim();

    // 3) commit 생성 (parent 없음 → 항상 1-commit 브랜치)
    const gitEnv = {
      ...process.env,
      GIT_AUTHOR_NAME: 'ci-watch-web',
      GIT_AUTHOR_EMAIL: 'ci-watch@local',
      GIT_COMMITTER_NAME: 'ci-watch-web',
      GIT_COMMITTER_EMAIL: 'ci-watch@local',
      GIT_AUTHOR_DATE: new Date().toISOString(),
      GIT_COMMITTER_DATE: new Date().toISOString(),
    };
    const { stdout: commitOut } = await execFileAsync(
      'git', ['commit-tree', treeSha, '-m', `snapshot ${new Date().toISOString()}`],
      { cwd: RELAY_DIR, timeout: 10_000, env: gitEnv },
    );
    const commitSha = commitOut.trim();

    // 4) force push — main 에는 전혀 영향 없음
    await execFileAsync(
      'git', ['push', 'origin', `${commitSha}:refs/heads/ci-watch-state`, '--force'],
      { cwd: RELAY_DIR, timeout: 20_000 },
    );
    console.log(`[ci-watch-web] snapshot pushed → ci-watch-state @ ${commitSha.slice(0, 7)}`);
  } catch (e) {
    console.error('[ci-watch-web] snapshot push 실패:', e.message);
  }
}

// ── TUI SSE 클라이언트 관리 ──────────────────────────────────────────────────
const _tuiClients = new Map(); // id → { res, width }
let _tuiClientId = 0;
let _tuiSpinnerFrame = 0;

// 120ms 스피너 이벤트 — 빈 Map 이면 즉시 반환
setInterval(() => {
  _tuiSpinnerFrame = (_tuiSpinnerFrame + 1) % 10;
  if (_tuiClients.size === 0) return;
  const ev = `event: spin\ndata: ${JSON.stringify({ f: _tuiSpinnerFrame, c: spinnerChar(_tuiSpinnerFrame) })}\n\n`;
  for (const [, c] of _tuiClients) {
    try { c.res.write(ev); } catch {}
  }
}, 120);

// 3초마다 전체 프레임 갱신
setInterval(async () => {
  if (_tuiClients.size === 0) return;
  const state = await getState().catch(() => null);
  if (!state) return;
  for (const [, c] of _tuiClients) _pushTuiFrame(c, state);
}, 3_000);

function _pushTuiFrame(client, state) {
  try {
    const lines = renderLayout({
      ...state,
      spinnerFrame: _tuiSpinnerFrame,
      terminalWidth: client.width,
    });
    const pipelineCount = (state.pipelinePrompts || []).length;
    client.res.write(`data: ${JSON.stringify({ lines, ts: Date.now(), pipelineCount })}\n\n`);
  } catch {}
}

// ── state 캐시 ───────────────────────────────────────────────────────────────
let cachedState = null;
let cachedAt = 0;
const CACHE_MS = 4000;

async function getState() {
  const now = Date.now();
  if (cachedState && now - cachedAt < CACHE_MS) return cachedState;
  try {
    await waitGitRefresh();
    const data = await collectData({ fullMode: false, skipNotify: true });
    cachedState = deepStripAnsi(data);
    cachedState._fetchedAt = new Date().toISOString();
    // M1-1212-I: _fetchedAt 은 "화면 계산 시각"일 뿐 — GitHub 를 실제로 받은 시각은 ghFetch.okAt 으로 대조.
    const { ok, okAt, attemptAt } = getGhTruth().fetch;
    cachedState.ghFetch = { ok, okAt: isoOrNull(okAt), attemptAt: isoOrNull(attemptAt) };
    cachedAt = now;

    // M2-1128-D: 타임라인 · 클레임 수 · 큐 상한 — RELAY_DIR 에서 직접 읽음
    if (RELAY_DIR) {
      cachedState.todayTimeline    = buildTodayTimeline(RELAY_DIR);
      cachedState.claimStartedCount = countStartedClaims(RELAY_DIR);
      cachedState.queueLimits      = buildQueueLimits(RELAY_DIR, cachedState.pipelinePrompts);
    }

    // tuiFrames: 아티팩트용 — ANSI 포함 · 폰(55)/데스크톱(120) 2종 미리 렌더
    try {
      cachedState.tuiFrames = {
        phone:   renderLayout({ ...cachedState, spinnerFrame: 0, terminalWidth: 55 }),
        desktop: renderLayout({ ...cachedState, spinnerFrame: 0, terminalWidth: 120 }),
      };
    } catch (e) {
      console.error('[ci-watch-web] tuiFrames 생성 실패:', e.message);
    }
    cachedState.serverUiCompat = SERVER_UI_COMPAT;

    // M3-1204-B: 러너 pid 불일치 체크 — state.allJson.pid vs STATUS_WT_DIR/all.json.pid
    try {
      if (existsSync(ALL_JSON_WT_PATH)) {
        const liveAll = JSON.parse(readFileSync(ALL_JSON_WT_PATH, 'utf8'));
        const livePid = liveAll?.pid;
        const statePid = cachedState?.allJson?.pid;
        cachedState._runnerPidMismatch = !!(livePid && statePid && livePid !== statePid);
      } else {
        cachedState._runnerPidMismatch = false;
      }
    } catch {
      cachedState._runnerPidMismatch = false;
    }

    try {
      if (!existsSync(STATE_DIR)) mkdirSync(STATE_DIR, { recursive: true });
      writeFileSync(STATE_FILE, JSON.stringify(cachedState, null, 2));
    } catch {}
  } catch (e) {
    console.error('[ci-watch-web] collectData 실패:', e.message);
  }
  return cachedState;
}

// 60초마다 스냅샷 push — 실패해도 웹 서빙 계속
setInterval(async () => {
  const state = await getState().catch(() => null);
  if (state) await pushSnapshot(state);
}, SNAPSHOT_MS);

const HTML_PATH = join(HERE, 'index.html');
const UI_PATH   = join(HERE, 'ui.js');

const server = createServer(async (req, res) => {
  if (req.method !== 'GET') { res.writeHead(405); res.end('Method Not Allowed'); return; }

  if (req.url === '/api/state') {
    try {
      const state = await getState();
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-cache',
      });
      res.end(JSON.stringify(state || {}));
    } catch (e) {
      res.writeHead(500);
      res.end(JSON.stringify({ error: e.message }));
    }
    return;
  }

  if (req.url === '/' || req.url === '/index.html') {
    try {
      const html = readFileSync(HTML_PATH, 'utf8');
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(html);
    } catch (e) {
      res.writeHead(500); res.end('index.html 로드 실패');
    }
    return;
  }

  if (req.url === '/ui.js') {
    try {
      const js = readFileSync(UI_PATH, 'utf8');
      res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
      res.end(js);
    } catch (e) {
      res.writeHead(500); res.end('ui.js 로드 실패');
    }
    return;
  }

  // /api/search — 프롬프트 검색 (M2-1129-K)
  if (req.url.startsWith('/api/search')) {
    const parsedUrl = new URL(req.url, 'http://localhost');
    const q = parsedUrl.searchParams?.get('q') || '';
    try {
      const idx = buildSearchIndex(RELAY_DIR || join(homedir(), 'projects', 'curiocity-relay'));
      const results = searchPrompts(q, idx);
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-cache',
      });
      res.end(JSON.stringify({ q, results: results.map(r => ({
        id: r.entry.id,
        hub: r.entry.hub,
        role: r.entry.role,
        prs: r.entry.prs,
        title: r.entry.title,
        reportFirstLine: r.entry.reportFirstLine,
        claimState: r.entry.claimState,
        matchType: r.matchType,
      })) }));
    } catch (e) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: e.message }));
    }
    return;
  }

  // TUI SSE — renderLayout ANSI 프레임 스트리밍 (M2-1129-G)
  if (req.url === '/api/tui-sse' || req.url.startsWith('/api/tui-sse?')) {
    const urlObj = new URL(req.url, 'http://localhost');
    const w = Math.max(40, Math.min(parseInt(urlObj.searchParams.get('w') || '120', 10), 200));
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no',
    });
    res.write(':ok\n\n');
    const id = ++_tuiClientId;
    const client = { res, width: w };
    _tuiClients.set(id, client);
    getState().then(state => { if (state) _pushTuiFrame(client, state); }).catch(() => {});
    req.on('close', () => _tuiClients.delete(id));
    return;
  }

  res.writeHead(404); res.end('Not found');
});

server.listen(PORT, BIND_HOST, () => {
  console.log(`[ci-watch-web] 서버 시작 http://${BIND_HOST}:${PORT}`);
  console.log(`[ci-watch-web] 상태 파일 ${STATE_FILE}`);
  if (!RELAY_DIR) console.warn('[ci-watch-web] CI_WATCH_WEB_DIR 미설정 — 타임라인·스냅샷 비활성');
});

process.on('SIGINT', () => { server.close(); process.exit(0); });
process.on('SIGTERM', () => { server.close(); process.exit(0); });
