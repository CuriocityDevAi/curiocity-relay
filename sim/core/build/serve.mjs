#!/usr/bin/env node
/**
 * sim/core/build/serve.mjs — assemble.mjs 출력 디렉토리를 정적으로 서빙한다.
 *
 * R-α4 · M0-1201-M: 앱 지식 제거. 어떤 레인/포워드/부트스트랩 키인지 전부 매니페스트
 * (SIM_APP_DIR/sim.config.json) 에서 읽는다. 하드코딩된 lane id 상수·URL rewrite
 * 규칙·BOOTSTRAP_LANES 사본이 전부 사라졌다.
 *
 * R-α6 · M1-1201-O: 말풍선을 비공개 채널 저장소에도 자동 커밋·push.
 * SIM_CHANNEL=off 면 채널 저장 생략 (기본: on).
 *
 * 포트 8095 고정. 의존성 없음 (node http).
 * - / → shell/index.html
 * - /dev-host.html → outDir/dev-host.html
 * - /<laneId>/** → outDir/<laneId>/** (SPA fallback: outDir/<laneId>/index.html)
 * - /bridge.js → outDir/bridge.js
 * - config.intercept[] 접두 → observer/http-proxy.mjs 로 백엔드 포워드
 *
 * 환경변수:
 *   SIM_APP_DIR            어댑터 디렉토리 (기본: 사전순 첫번째 sim/apps 하위 sim.config.json)
 *   SIM_APP                어댑터 id (sim/apps/<SIM_APP> 로 해석; SIM_APP_DIR 보다 낮은 우선)
 *   SIM_OUT                outDir 기본: ~/curiocity-live/sim-out/<adapter-id>
 *   SIM_PORT               설계심 셸 포트 기본: 8095
 *   <backends[].host_env>  백엔드마다 host (manifest.json v3 · 없으면 config.forwards.host_env) · 기본 host_default
 *   <backends[].port_env>  백엔드마다 port · 기본 port_default (이름 없으면 SIM_BACKEND_<NAME>_HOST/_PORT)
 *   <auth.token_file_env>  인증 토큰 사이드카 경로 · 기본 auth.token_file_template
 *   SIM_BOOTSTRAP_FILE     부트스트랩 사이드카. 기본: config.bootstrap.sidecar_template
 *   SIM_HOSTS              받아 줄 주소 이름(빈칸으로 나눔) · 적으면 다른 Host 의 요청은 403 · 없으면 확인하지 않음
 *   SIM_CHANNEL            "off" → 채널 저장 비활성 (기본: on)
 */

import http from 'http';
import { isUtf8 } from 'node:buffer';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import zlib from 'zlib';
import { fileURLToPath } from 'url';
import { execFileSync } from 'child_process';
import { createHttpProxy } from '../observer/http-proxy.mjs';
import { backendAddresses, loadAdapter, mergeParts, routeBackend } from '../replay/adapter-manifest.mjs';
import { entryOf, errorBrief, maskPaths, shortPath } from '../observer/log-safe.mjs';
import { createStandin, checkTestDb } from './standin.mjs';
import { handleRoute } from './routes/index.mjs';
import { bubbleChain } from './bubble-chain.mjs';
import {
  saveBubble as channelSaveBubble,
  listBubbles as channelListBubbles,
  bubbleFilePath as channelBubbleFilePath,
  checkAcks as channelCheckAcks,
  savePath as channelSavePath,
  loadApprovedSpecs as channelLoadApprovedSpecs,
  saveFailure as channelSaveFailure,
  listPaths as channelListPaths,
  loadPathRecord as channelLoadPathRecord,
  isFailedPath as channelIsFailedPath,
  flushPending as channelFlushPending,
  saveExpected as channelSaveExpected,
  loadExpected as channelLoadExpected,
  bumpExpected as channelBumpExpected,
  setChannelApp as channelSetApp,
} from '../store/channel.mjs';
import { buildCheckedScript, countDistinct, countExpected, walkPathId } from '../../../scripts/sim-trace-to-playwright.mjs';
import { bodyForLog, dataFingerprint, filesFingerprint, hasPhone, hideTyped, replayGaps, scrubExpected, scrubJson, scrubStep, typedSecrets, waitsFor } from '../replay/material.mjs';

// 못 켜지거나(포트 겹침 · 깨진 설정) 꺼지는 오류: 종료 코드 1 은 그대로, 로그에는 경로 없이 요약만.
process.on('uncaughtException', (e) => { console.error(`[serve] 꺼짐 — ${errorBrief(e)}`); process.exit(1); });

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../../..');
const HOME = process.env.HOME ?? process.env.USERPROFILE ?? '';

// ── 어댑터 선택 ─────────────────────────────────────────────────────────────
function firstAdapter() {
  const appsRoot = path.resolve(REPO_ROOT, 'sim/apps');
  if (!fs.existsSync(appsRoot)) return null;
  for (const name of fs.readdirSync(appsRoot).sort()) {
    const dir = path.join(appsRoot, name);
    if (fs.statSync(dir).isDirectory() && fs.existsSync(path.join(dir, 'sim.config.json'))) return dir;
  }
  return null;
}
const APP_DIR = process.env.SIM_APP_DIR
  ? path.resolve(process.env.SIM_APP_DIR)
  : process.env.SIM_APP
    ? path.resolve(REPO_ROOT, 'sim/apps', process.env.SIM_APP)
    : firstAdapter();
if (!APP_DIR) {
  console.error('[serve] 어댑터를 찾지 못함 — SIM_APP=<id> 또는 SIM_APP_DIR 지정');
  process.exit(1);
}

if (!fs.existsSync(APP_DIR)) {
  console.error(`[serve] 어댑터 디렉토리 없음: ${shortPath(APP_DIR)}`);
  process.exit(1);
}

const configPath = path.join(APP_DIR, 'sim.config.json');
if (!fs.existsSync(configPath)) {
  console.error(`[serve] sim.config.json 없음: ${shortPath(configPath)}`);
  process.exit(1);
}
let loaded;
try { loaded = loadAdapter(APP_DIR, JSON.parse(fs.readFileSync(configPath, 'utf8'))); } catch (e) {
  if (!e.why) throw e;
  console.error(`[serve] ${e.why}`);
  process.exit(1);
}
const { config: CONFIG, adapter: ADAPTER, dirs: APP_DIRS, laneFrom: LANE_FROM } = loaded; // 구성이면 묶인 어댑터들을 합친 것 (M3-1219-AV)
// 앱 폴더(구성이면 묶인 폴더 전부)의 같은 파일을 하나로. 없으면 null.
const appJson = (rel) => mergeParts(APP_DIRS.map((d) => safeReadJson(path.join(d, rel))));
const APP_ID = CONFIG.id;
channelSetApp(APP_ID, CONFIG.channel); // M0-1217-PB U1: 채널 자리 = <종류>/<설정 id>/ (쓰기는 SIM_CHANNEL_LAYOUT=app 일 때만)
const LANE_IDS = Array.isArray(CONFIG.apps) ? CONFIG.apps.map((a) => a.id) : [];
const LANE_BY_ID = Object.fromEntries((CONFIG.apps ?? []).map((a) => [a.id, a]));

// R-α5a · M0-1201-P: SIM_LANES env 로 선택된 레인만 셸이 그리도록 알려준다.
// 미지정 = 전체 레인(앱 매니페스트의 lanes 전부).
const SELECTED_LANES = (() => {
  const raw = (process.env.SIM_LANES ?? '').trim();
  if (!raw) return LANE_IDS.slice();
  const picked = raw.split(',').map((s) => s.trim()).filter(Boolean).filter((id) => LANE_IDS.includes(id));
  return picked.length > 0 ? picked : LANE_IDS.slice();
})();
const OFF_LANES = LANE_IDS.filter((id) => !SELECTED_LANES.includes(id));

function expandTemplate(tpl, vars) {
  if (typeof tpl !== 'string') return tpl;
  return tpl.replace(/\$\{([^}]+)\}/g, (_, k) => (vars[k] != null ? String(vars[k]) : ''));
}

// ── 포트 / 백엔드 설정 ──────────────────────────────────────────────────────
const PORT = process.env.SIM_PORT ? parseInt(process.env.SIM_PORT) : 8095;
const HOST = process.env.SIM_HOST ?? '127.0.0.1';
// M0-1217-AA (U3): 백엔드 0~N — manifest.json(v3) backends[] · 없으면 sim.config.json forwards · intercept(v2). 이름 · 포트 · 경로는 전부 선언에서.
const BACKENDS = backendAddresses(ADAPTER, process.env, { HOME });
const PRIMARY = BACKENDS.find((b) => b.name === ADAPTER.primary) ?? BACKENDS[0] ?? null; // 시계 · 재생 재료 · 대역(standin) · 부트스트랩 사이드카가 쓰는 첫째 백엔드 (구성은 primary 로 정한다)
const onPrimary = (b) => b.host === PRIMARY.host && b.port === PRIMARY.port; // 구성에서는 여러 이름이 같은 서버를 가리킬 수 있다
const PRIMARY_PORT = PRIMARY?.port;

// 부트스트랩 사이드카 (매니페스트 bootstrap 블록) — 선언 없으면 주입 생략.
const BOOTSTRAP = CONFIG.bootstrap ?? null;
const BOOTSTRAP_FILE = BOOTSTRAP
  ? (process.env[BOOTSTRAP.sidecar_env ?? 'SIM_BOOTSTRAP_FILE']
      ?? expandTemplate(BOOTSTRAP.sidecar_template ?? '', { HOME, port: PRIMARY_PORT }))
  : null;

const OUT_DIR = process.env.SIM_OUT
  ? path.resolve(process.env.SIM_OUT)
  : path.resolve(HOME, 'curiocity-live/sim-out', `${APP_ID}-p${PORT}`);
const INBOX_DIR = process.env.SIM_INBOX
  ? path.resolve(process.env.SIM_INBOX)
  : path.resolve(HOME, 'curiocity-live/sim-inbox');
// 말풍선 사진·첨부를 두는 로컬 폴더 (SIM_STORE_DIR 로 시험용 서버를 상시 서버와 분리).
const STORE_DIR = process.env.SIM_STORE_DIR ? path.resolve(process.env.SIM_STORE_DIR) : path.join(HOME, 'curiocity-sim-store');
const ATTACH_DIR = path.join(STORE_DIR, 'attachments');
const ATTACH_MAX_BYTES = 10 * 1024 * 1024;
const SIM_CHANNEL_ON = (process.env.SIM_CHANNEL ?? '').trim().toLowerCase() !== 'off';

// M0-1207-P §D: 세션 토큰 — 서버 시작 때 1회 생성. 셸 HTML 에 주입.
//   bump · approvals POST 는 x-sim-token 헤더 필수 (403).
//   SIM_SESSION_TOKEN env 로 외부에서 고정도 가능 (테스트 전용).
const SIM_SESSION_TOKEN = process.env.SIM_SESSION_TOKEN
  ? String(process.env.SIM_SESSION_TOKEN)
  : crypto.randomBytes(16).toString('hex');

function _tokenOk(req) {
  const h = (req.headers['x-sim-token'] || req.headers['X-Sim-Token']);
  if (!h) return false;
  const given = Array.isArray(h) ? h[0] : String(h);
  // 길이 다르면 timingSafeEqual 가 throw — 미리 거름.
  if (given.length !== SIM_SESSION_TOKEN.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(given), Buffer.from(SIM_SESSION_TOKEN));
  } catch { return false; }
}

function _reject403(res) {
  res.writeHead(403, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
  res.end(JSON.stringify({ ok: false, error: 'session_token_required', note: '셸 밖에서는 호출할 수 없습니다 (x-sim-token 헤더 필요)' }));
}

if (!fs.existsSync(OUT_DIR)) {
  console.error(`[serve] 출력 디렉토리 없음: ${shortPath(OUT_DIR)}`);
  console.error(`[serve] 먼저 실행: node sim/core/build/assemble.mjs ${shortPath(APP_DIR)}`);
  process.exit(1);
}
fs.mkdirSync(INBOX_DIR, { recursive: true });
fs.mkdirSync(path.join(INBOX_DIR, 'approvals'), { recursive: true });
fs.mkdirSync(path.join(INBOX_DIR, 'observer'), { recursive: true });

// ── 관찰 훅 (R-α4 가 규칙 실행 담당 · 여기선 jsonl 기록까지) ─────────────────
const OBS_LOG = path.join(INBOX_DIR, 'observer', 'http-proxy.jsonl');
// M2-1219-DR: 서버 선언의 no_body_log 에 적힌 주소("/" = 그 서버 전부)는 오간 글을 남기지 않고 크기만 적는다. 남길 칸을 고르는 쪽이라 칸이 새로 생겨도 새지 않는다.
const NO_BODY = Object.fromEntries(ADAPTER.backends.map((b) => [b.name, [].concat(b.no_body_log ?? []).map((p) => p.replace(/\/$/, ''))]));
const bytesOf = (v) => (v == null ? null : Buffer.byteLength(typeof v === 'string' || Buffer.isBuffer(v) ? v : JSON.stringify(v)));
const sizesOnly = ({ method, path: p, status, requestMs, standin, error, query, reqBody, respBody }) => ({
  method, path: p, status, requestMs, standin, error,
  queryBytes: Object.keys(query ?? {}).length ? bytesOf(query) : null, reqBytes: bytesOf(reqBody), respBytes: bytesOf(respBody),
});
function recordProxy(backend, entry, contentType) {
  const quiet = NO_BODY[backend].some((p) => entry.path === p || entry.path.startsWith(p + '/'));
  const line = JSON.stringify({ at: new Date().toISOString(), ...scrubJson(quiet ? sizesOnly(entry) : 'reqBody' in entry ? { ...entry, reqBody: Buffer.isBuffer(entry.reqBody) ? { bytes: entry.reqBody.length } : bodyForLog(entry.reqBody, contentType) } : entry) }); // 손님 번호는 로그에도 남기지 않는다
  try { fs.appendFileSync(OBS_LOG, line + '\n'); } catch { /* 기록 실패는 무시 */ }
}

// ── 진짜 백엔드로 가는 프록시 (매니페스트가 가리키는 어디든) ────────────────
// M3-1212-C: 외부 결제 키가 없는 시험 백엔드용 대역 — 매니페스트 standin 선언이 있을 때만 · <off_env>=off 로 끔.
const STANDIN_DECL = CONFIG.standin && (process.env[CONFIG.standin.off_env] ?? '').trim().toLowerCase() !== 'off'
  ? CONFIG.standin : null;
// 본문의 종류는 요청 머리에만 있다 → 요청마다 그 머리를 아는 기록 훅을 단다 (M0-1219-AX).
const proxyOf = (b, more = {}) => {
  const make = (headers) => createHttpProxy({
    forwardTo: `${b.host}:${b.port}`, adminTokenFile: b.tokenFile ?? '', ...more,
    onRecord: (e) => recordProxy(b.name, e, headers?.['content-type']),
  });
  make(); // 주소가 잘못됐으면 켤 때 멈춘다
  return { forward: (r) => make(r.headers).forward(r) };
};
const rawProxies = Object.fromEntries(BACKENDS.map((b) => [b.name, proxyOf(b)]));
const noBackend = { forward: async ({ res }) => { if (res) { res.writeHead(502, { 'Content-Type': 'application/json' }); res.end('{"ok":false,"error":"no_backend"}'); } return { status: 502, body: Buffer.from('') }; } };
const rawProxy = PRIMARY ? rawProxies[PRIMARY.name] : noBackend;
const standinUpstream = async ({ method, path: p, headers, body = null }) => {
  const r = await rawProxy.forward({ method, path: p, query: {}, headers, body });
  let json = null;
  try { json = JSON.parse(r.body.toString('utf8')); } catch { /* JSON 아님 */ }
  return { status: r.status, json };
};
// M3-1212-D: 대역은 DB 에 정산을 남긴다 → 설계심 시험 DB 일 때만 켠다 (기동 시 한 번 확인).
const testDb = STANDIN_DECL ? await checkTestDb({ decl: STANDIN_DECL, upstream: standinUpstream }) : { ok: false, why: '선언 없음 또는 꺼 둠' };
const standin = testDb.ok ? createStandin({
  decl: STANDIN_DECL,
  storeFile: path.join(INBOX_DIR, 'standin.json'),
  upstream: standinUpstream,
}) : null;
const proxy = standin ? proxyOf(PRIMARY, { transform: standin.after }) : rawProxy;
const proxies = { ...rawProxies, ...(standin ? Object.fromEntries(BACKENDS.filter(onPrimary).map((b) => [b.name, proxyOf(b, { transform: standin.after })])) : {}) };
console.log(`[serve] 외부 결제 대역: ${standin ? '켜짐 (키 없을 때만 동작)' : '꺼짐'} — ${testDb.why}`);
console.log(`[serve] app: ${APP_ID} · lanes: ${LANE_IDS.join(', ') || '(none)'} · 선택=${SELECTED_LANES.join(',') || '(없음)'} · 꺼짐=${OFF_LANES.join(',') || '(없음)'}`);
console.log(`[serve] 매니페스트 ${ADAPTER.contract} · 백엔드 ${BACKENDS.length}개`);
if (ADAPTER.primary) console.log(`[serve] 구성: 폴더 ${APP_DIRS.length}개 · 첫째 서버 ${ADAPTER.primary}${loaded.unused.length ? ` · 안 쓰는 칸 ${loaded.unused.join(', ')}` : ''}`);
for (const b of BACKENDS) {
  console.log(`[serve] proxy ${b.name} → http://${b.host}:${b.port} · intercept=${JSON.stringify(b.prefixes)}`);
  if (b.tokenFile) console.log(`[serve] ${b.name} token-file: ${shortPath(b.tokenFile)}${fs.existsSync(b.tokenFile) ? '' : ' (missing — 인증 경로는 401 로 떨어질 수 있음)'}`);
}
if (BOOTSTRAP_FILE) {
  console.log(`[serve] bootstrap-file:   ${shortPath(BOOTSTRAP_FILE)}${fs.existsSync(BOOTSTRAP_FILE) ? '' : ' (missing — 앱 자체 로그인/페어링 화면으로 뜸)'}`);
}

// ── MIME ─────────────────────────────────────────────────────────────────────
const MIME = {
  '.html': 'text/html;charset=utf-8',
  '.js': 'application/javascript',
  '.mjs': 'application/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.svg': 'image/svg+xml',
  '.map': 'application/json',
};

// ── M2-1212-B: 정적 파일 압축(br/gzip) + 캐시 헤더 ─────────────────────────
//   원인: 6.4MB+1.1MB JS 를 무압축·무캐시로 전달 → Tailscale 경유 매번 ~8.5MB.
//   - 압축 가능한 텍스트 타입만 br(우선)/gzip · 1KB 미만 제외 · 결과는 mtime 키로 메모리 캐시
//   - 해시 붙은 _expo/static 파일 = immutable 1년 · 그 외 = ETag + no-cache(재검증 304)
const COMPRESSIBLE = new Set(['.html', '.js', '.mjs', '.css', '.json', '.svg', '.map', '.ttf']);
const _zCache = new Map(); // key: `${enc}:${filePath}:${mtimeMs}:${size}` -> Buffer
const Z_CACHE_MAX_BYTES = 64 * 1024 * 1024;
let _zCacheBytes = 0;

function pickEncoding(req) {
  const ae = String(req?.headers?.['accept-encoding'] ?? '');
  if (/\bbr\b/.test(ae)) return 'br';
  if (/\bgzip\b/.test(ae)) return 'gzip';
  return null;
}

function staticCacheHeaders(filePath, st) {
  const hashed = /[\\/]_expo[\\/]static[\\/]/.test(filePath);
  const h = hashed
    ? { 'Cache-Control': 'public, max-age=31536000, immutable' }
    : { 'Cache-Control': 'no-cache', 'ETag': `W/"${st.size.toString(16)}-${Math.floor(st.mtimeMs).toString(16)}"` };
  return h;
}

function serveFile(res, filePath) {
  if (!fs.existsSync(filePath)) return false;
  const st = fs.statSync(filePath);
  if (st.isDirectory()) return false;
  const req = res.req;
  const ext = path.extname(filePath).toLowerCase();
  const ct = MIME[ext] ?? 'application/octet-stream';
  const headers = { 'Content-Type': ct, 'Access-Control-Allow-Origin': '*', ...staticCacheHeaders(filePath, st) };
  if (COMPRESSIBLE.has(ext)) headers['Vary'] = 'Accept-Encoding';
  if (headers.ETag && req?.headers?.['if-none-match'] === headers.ETag) {
    res.writeHead(304, headers);
    res.end();
    return true;
  }
  const enc = COMPRESSIBLE.has(ext) && st.size >= 1024 ? pickEncoding(req) : null;
  if (!enc) {
    pipeFile(res, filePath, { ...headers, 'Content-Length': st.size });
    return true;
  }
  const key = `${enc}:${filePath}:${st.mtimeMs}:${st.size}`;
  let buf = _zCache.get(key);
  if (!buf) {
    const raw = fs.readFileSync(filePath);
    buf = enc === 'br'
      ? zlib.brotliCompressSync(raw, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: raw.length } })
      : zlib.gzipSync(raw, { level: 6 });
    if (_zCacheBytes + buf.length > Z_CACHE_MAX_BYTES) { _zCache.clear(); _zCacheBytes = 0; }
    _zCache.set(key, buf);
    _zCacheBytes += buf.length;
  }
  res.writeHead(200, { ...headers, 'Content-Encoding': enc, 'Content-Length': buf.length });
  res.end(buf);
  return true;
}

// ── 레인 index.html 응답 시 부트스트랩 사이드카를 localStorage 사전 주입 ───
function pickPath(obj, dotted) {
  return dotted.split('.').reduce((o, k) => (o && typeof o === 'object' ? o[k] : undefined), obj);
}

function buildBootstrapScript(laneId) {
  if (!BOOTSTRAP || !BOOTSTRAP_FILE) return null;
  const lane = BOOTSTRAP.lanes?.[laneId];
  if (!lane) return null;
  const data = safeReadJson(BOOTSTRAP_FILE);
  if (!data) return null;
  const entries = [];
  for (const [key, spec] of Object.entries(lane.keys ?? {})) {
    let value;
    if (spec && typeof spec === 'object') {
      if (spec.from === 'literal') value = spec.value;
      else if (spec.from === 'sidecar') value = pickPath(data, spec.path);
    } else if (typeof spec === 'string') {
      // 과거 호환: "${sidecar.<path>}" 또는 리터럴 문자열.
      if (spec.startsWith('${sidecar.') && spec.endsWith('}')) {
        value = pickPath(data, spec.slice(10, -1));
      } else {
        value = spec;
      }
    }
    if (value == null || value === '') continue;
    entries.push([(lane.prefix ?? '') + key, String(value)]);
  }
  if (entries.length === 0) return null;
  const payload = JSON.stringify(entries);
  return `<script>
(function(){ try {
  var E = ${payload};
  for (var i=0;i<E.length;i++) try { localStorage.setItem(E[i][0], E[i][1]); } catch(_) {}
} catch(_) {} })();
</script>`;
}

// M0-1207-P §D: 셸 HTML 서빙 시 window.__sim_session_token__ 를 </head> 바로 앞에 주입.
//   인라인 스크립트 한 줄 — 셸 app.js 가 postJson 에서 x-sim-token 헤더로 실어 보냄.
function _serveShellIndex(res, filePath) {
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) return false;
  let html = fs.readFileSync(filePath, 'utf8');
  const payload = JSON.stringify(SIM_SESSION_TOKEN);
  const inject = `<script>window.__sim_session_token__ = ${payload};</script>`;
  if (html.includes('</head>')) {
    html = html.replace('</head>', inject + '</head>');
  } else {
    html = inject + html;
  }
  res.writeHead(200, { 'Content-Type': 'text/html;charset=utf-8', 'Access-Control-Allow-Origin': '*' });
  res.end(html);
  return true;
}

function serveLaneIndex(res, filePath, laneId, headScript = '') {
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) return false;
  const inject = headScript + (buildBootstrapScript(laneId) ?? '');
  if (!inject) return serveFile(res, filePath);
  let html = fs.readFileSync(filePath, 'utf8');
  if (html.includes('</head>')) {
    html = html.replace('</head>', inject + '</head>');
  } else {
    html = inject + html;
  }
  res.writeHead(200, { 'Content-Type': 'text/html;charset=utf-8', 'Access-Control-Allow-Origin': '*' });
  res.end(html);
  return true;
}

// bytes: 뒤 서버로 넘길 본문 — 글이 아니면(사진) 글로 바꾸지 않고 받은 그대로 준다.
async function readBody(req, { bytes = false } = {}) {
  return new Promise((resolve) => {
    const chunks = [];
    req.on('data', c => chunks.push(c));
    req.on('end', () => {
      const raw = Buffer.concat(chunks);
      if (bytes && !isUtf8(raw)) return resolve(raw);
      const str = raw.toString('utf8');
      if (!str) return resolve(null);
      try { resolve(JSON.parse(str)); } catch { resolve(str); }
    });
  });
}

// 올린 첨부의 정보. 없거나 번호 모양이 아니면 null.
function attachmentMeta(id) {
  if (!/^[a-f0-9]{24}$/.test(String(id))) return null;
  const meta = safeReadJson(path.join(ATTACH_DIR, id + '.json'));
  return meta ? { ...meta, path: path.join(ATTACH_DIR, id) } : null;
}
// 첨부 내보내기. 사진만 화면에 바로 그리고, 나머지는 내려받기로만 준다(올린 HTML 이 셸에서 실행되지 않게).
function sendAttachment(res, filePath, { name, type }) {
  const image = /^image\/(png|jpeg|gif|webp|avif|bmp)$/.test(type ?? '');
  pipeFile(res, filePath, {
    'Content-Type': image ? type : 'application/octet-stream',
    'Content-Disposition': `${image ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(name ?? 'file')}`,
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'private, max-age=86400',
  });
}
// 파일이 열린 뒤에 200 을 쓴다. 못 읽으면(권한 · 그새 지워짐) 그 요청만 500 — 'error' 를 안 받으면 서버가 꺼진다.
function pipeFile(res, filePath, headers) {
  fs.createReadStream(filePath)
    .on('open', function () { res.writeHead(200, headers); this.pipe(res); })
    .on('error', (e) => failRequest(res.req, res, e));
}
// M1-1213-AK: 주소를 못 읽으면 400, 처리 중 못 잡은 오류는 500. 화면을 연 것이면 쉬운 말 화면, 아니면 JSON.
function sendPlain(req, res, status, error, note) {
  const page = (req.method === 'GET' || req.method === 'HEAD')
    && (/^\/(\?|$)/.test(req.url) || String(req.headers.accept ?? '').includes('text/html'));
  if (!page) { sendJson(res, status, { ok: false, error, note }); return; }
  res.writeHead(status, { 'Content-Type': 'text/html;charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="font:18px/1.5 system-ui,sans-serif;padding:24px"><p>${note}</p><p><a href="/" style="display:inline-block;padding:12px 0">처음으로 가기</a></p>`);
}
// 보낼 곳을 모르는 주소는 한 번씩 로그에 남긴다 — 앱에 주소가 늘었는데 proxy_prefixes 에 없으면 여기서 드러난다 (R0-1219-LT).
const unknownSeen = new Set();
function noteUnknown(method, urlPath) {
  const line = `${method} ${entryOf(urlPath)}`;
  if (unknownSeen.has(line) || unknownSeen.size >= 200) return;
  unknownSeen.add(line);
  console.warn(`[serve] 모르는 주소라 막음 (404) — ${line} · 앱의 주소라면 manifest.json 의 proxy_prefixes 에 더한다`);
}
function failRequest(req, res, e) {
  console.error(`[serve] 처리 못 한 오류 (그 요청만 500) — ${req.method} ${entryOf(req.url.split('?')[0])} · ${errorBrief(e)}`);
  if (res.headersSent) res.destroy();
  else sendPlain(req, res, 500, 'server_error', '처리하지 못했어요');
}
function sendJson(res, status, obj) {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
  res.end(JSON.stringify(obj));
}

function safeReadJson(fp) {
  if (!fp) return null;
  if (!fs.existsSync(fp)) return null;
  try { return JSON.parse(fs.readFileSync(fp, 'utf8')); } catch { return null; }
}

function safeJoin(baseDir, relPath) {
  const full = path.resolve(baseDir, '.' + relPath);
  if (!full.startsWith(baseDir + path.sep) && full !== baseDir) return null;
  return full;
}

// M3-1213-C: 걸은 순서는 다시 걸을 수 있게 입력값(금액 · 수량)을 남기고 개인정보만 가린다.
//   어느 화면이 번호 입력인지는 앱 설정의 private_inputs — 규칙은 core/replay/material.mjs.
//   구성이면 칸마다 그 칸을 가져온 어댑터의 규칙을 쓴다 — 한 앱에서 남겨도 되는 칸 이름이 다른 앱의 번호 칸을 열어 주지 않게.
const rulesOf = (step) => (Object.hasOwn(LANE_FROM, step?.app ?? '') ? LANE_FROM[step.app].config.private_inputs : CONFIG.private_inputs) ?? null;
const secretsOf = (trace) => {
  const steps = Array.isArray(trace) ? trace : [], all = [...new Set(steps.map(rulesOf))];
  return [...new Set(all.flatMap((rules) => typedSecrets(steps.filter((s) => rulesOf(s) === rules), rules)))];
};
// 가린 칸에 친 숫자가 화면 글 · 흐름 글 · 메모에 또 있으면 거기서도 지운다 (M3-1213-E).
const scrubTrace = (trace) => hideTyped((Array.isArray(trace) ? trace : []).map((s, i) => scrubStep(s, i + 1, rulesOf(s))), secretsOf(trace));
function scrubBody(body) {
  if (!body || typeof body !== 'object') return body;
  const rest = hideTyped(scrubJson({ ...body, trace: undefined }), secretsOf(body.trace));
  return { ...rest, at: body.at, trace: Array.isArray(body.trace) ? scrubTrace(body.trace) : body.trace };
}

// 재생 재료 중 서버가 아는 것: 시드 지문 · 지역 · 통화 · 계산대 · 로그인. 선언(replay)이 없는 앱은 null.
async function replayStart() {
  const decl = CONFIG.replay;
  if (!decl) return null;
  const boot = (BOOTSTRAP_FILE && safeReadJson(BOOTSTRAP_FILE)) || {};
  const ask = async ({ path: p, query }) => {
    let missing = false;
    const fill = (t) => t.replace(/\$\{([\w.]+)\}/g, (_, k) => { const v = pickPath(boot, k); if (v == null) missing = true; return v ?? ''; });
    const q = Object.fromEntries(Object.entries(query ?? {}).map(([k, v]) => [k, fill(v)]));
    const url = fill(p);
    if (missing) return null;
    const r = await rawProxy.forward({ method: 'GET', path: url, query: q });
    try { return r.status === 200 ? JSON.parse(r.body.toString('utf8')) : null; } catch { return null; }
  };
  const [data, region, register] = await Promise.all([ask(decl.data), ask(decl.region), ask(decl.register)]);
  const source = boot.data_source?.mode ?? null;
  const devCopy = source === 'devdb_copy';
  const items = data?.[decl.data.list];
  const open = register?.[decl.register.list];
  return {
    seed: {
      source, dev_db_copy: devCopy,
      files: devCopy ? null : decl.seed_files, files_sha256: devCopy ? null : filesFingerprint(APP_DIR, decl.seed_files),
      data_sha256: dataFingerprint(items, decl.data.fields), data_count: items?.length ?? 0,
    },
    start: {
      region: pickPath(region, decl.region.name) ?? null, currency: pickPath(region, decl.region.currency) ?? null,
      register: Array.isArray(open) ? (open.length ? 'open' : 'closed') : null,
      login: Object.fromEntries(SELECTED_LANES.map((id) => [id, buildBootstrapScript(id) ? 'signed_in' : 'signed_out'])),
    },
  };
}

// 승인할 때 셸이 보낸 것(시작 상태 · 손님 화면)으로 재료를 묶는다. 선언이 없는 앱은 null = "재생 불가"로 읽힌다.
function replayOf(sent, steps) {
  if (!CONFIG.replay) return null;
  const typed = steps.filter((s) => s.private === 'phone');
  const seen = sent?.customer_seen ?? null;
  const answer = sent?.customer_answer ?? null;
  return {
    schema: 1, seed: sent?.start?.seed ?? null, start: sent?.start?.start ?? null,
    customer: typed.length || seen ? { state: seen ?? answer, by: seen ? 'screen' : answer ? 'person' : null } : { state: 'none' },
    private_slots: steps.reduce((all, s) => (s.private ? { ...all, [s.private]: (all[s.private] ?? 0) + 1 } : all), {}),
    fake_phone: CONFIG.replay.fake_phone ?? null,
  };
}

// 단계 뒤 레인마다 떠 있던 지도 화면 { 단계: { 레인: 화면 id } } — 경로 목록이 안 누른 레인의 줄도 그리게 남긴다 (M2-1219-A).
function laneScreensOf(sent, steps) {
  const kept = steps.map((s) => [s.n, Object.entries(sent?.[s.n] ?? {}).filter(([lane, id]) => SELECTED_LANES.includes(lane) && typeof id === 'string' && /^[a-z][\w.-]{0,79}$/i.test(id) && !hasPhone(id))]);
  return Object.fromEntries(kept.filter(([, lanes]) => lanes.length).map(([n, lanes]) => [n, Object.fromEntries(lanes)]));
}

// 실패로 저장할 때의 재료 (M3-1213-V). 승인과 달리 모자라도 거절하지 않는다 — 무엇이 빠졌는지는 목록이 저장된 것을 보고 계산한다.
//   단계마다 wait_for 를 채우고 path.json 의 replay 와 같은 모양을 돌려준다.
function failureReplay(raw, trace) {
  try {
    const replay = replayOf(raw.replay, trace);
    if (!replay) return null;
    const paths = Object.fromEntries(raw.trace.map((s, i) => [s?.n ?? i + 1, s?.path]));
    const waits = trace.map((_, i) => waitsFor(trace, i, { paths, after: raw.replay?.screens_after ?? {} }));
    if (hasPhone(JSON.stringify([replay, waits]))) throw new Error('재료에 전화번호처럼 보이는 숫자가 있음');
    trace.forEach((s, i) => { s.wait_for = waits[i]; });
    return replay;
  } catch (e) {
    console.warn('[serve] 실패 케이스의 재생 재료를 못 만듦:', errorBrief(e));
    return null;
  }
}
// 말풍선을 단 순간의 사진 파일. 번호를 가리고 찍은 것이 아니면 채널에 올리지 않는다.
function bubblePhoto(url, guarded) {
  const id = /^\/sim\/shots\/([\w-]+)$/.exec(url ?? '')?.[1];
  const file = id && path.join(STORE_DIR, 'shots', id + '.webp');
  return guarded && file && fs.existsSync(file) ? file : null;
}

// 말풍선 종류 · 정답 · 제안 여부. 옛 말풍선(kind 없음)은 틀림으로 읽는다.
const BUBBLE_KINDS = new Set(['wrong', 'change', 'tool']);
function bubbleIntent(b) {
  const kind = BUBBLE_KINDS.has(b?.kind) ? b.kind : 'wrong';
  const expected = typeof b?.expected === 'string' && b.expected.trim() ? b.expected.trim() : null;
  return { kind, expected, want_proposal: typeof b?.want_proposal === 'boolean' ? b.want_proposal : kind === 'change' };
}
const attachmentFiles = (b) => (Array.isArray(b?.attachments) ? b.attachments : []).map((a) => attachmentMeta(a?.id)).filter(Boolean);

// R3: captures/ 폴더 최근 200장 초과 시 오래된 것부터 삭제.
function pruneCapturesDir(capturesRoot) {
  if (!fs.existsSync(capturesRoot)) return;
  const files = [];
  for (const dateDir of fs.readdirSync(capturesRoot).sort()) {
    const full = path.join(capturesRoot, dateDir);
    try { if (!fs.statSync(full).isDirectory()) continue; } catch { continue; }
    for (const f of fs.readdirSync(full).sort()) files.push(path.join(full, f));
  }
  if (files.length > 200) {
    for (const f of files.slice(0, files.length - 200)) {
      try { fs.unlinkSync(f); } catch { /* ignore */ }
    }
  }
}

// ── img-proxy ────────────────────────────────────────────────────────────────
// GET /img-proxy?url=<https URL>
// 허용 호스트: manifest.proxy_hosts[] 또는 기본 ['images.storeport.app']
// 403: 비허용 호스트 · 400: http(s) 외 스킴 · 5MB 초과 시 중단 · LRU 캐시 200개.
const PROXY_ALLOWED_HOSTS = Array.isArray(CONFIG.proxy_hosts) && CONFIG.proxy_hosts.length > 0
  ? CONFIG.proxy_hosts
  : ['images.storeport.app'];
const PROXY_MAX_SIZE = 5 * 1024 * 1024; // 5MB
const _proxyCache = new Map(); // url → { buf, ct }
function proxyEvict() {
  if (_proxyCache.size > 200) {
    const oldest = _proxyCache.keys().next().value;
    _proxyCache.delete(oldest);
  }
}

// 사설IP·로컬호스트 여부 판단 — SSRF 리다이렉트 차단용.
function isPrivateHost(h) {
  if (!h) return true;
  const host = h.toLowerCase().replace(/^\[/, '').replace(/]$/, '');
  if (host === 'localhost' || host === '0.0.0.0') return true;
  const v4 = host.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
  if (v4) {
    const a = Number(v4[1]), b = Number(v4[2]);
    if (a === 127) return true;
    if (a === 10) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 169 && b === 254) return true;
    return false;
  }
  if (host === '::1' || host === '::') return true;
  if (/^f[cd]/i.test(host)) return true;
  if (/^fe80/i.test(host)) return true;
  return false;
}

// mountPath 가 선언된 레인 → 매칭 함수. 어떤 lane 이든 mountPath 기반 lookup.
function findLaneByMountPath(urlPath) {
  for (const app of (CONFIG.apps ?? [])) {
    const mp = typeof app.mountPath === 'string' ? app.mountPath : '';
    if (!mp) continue;
    if (urlPath === mp || urlPath === mp.replace(/\/$/, '') || urlPath.startsWith(mp.endsWith('/') ? mp : mp + '/')) {
      return { app, mountPath: mp };
    }
  }
  return null;
}

// M3-1212-B: `/<laneId>` (끝 슬래시 없음) → `/<laneId>/`. 레인 경로가 아니면 null.
//   슬래시가 없으면 레인 정적 경로에 안 걸려 앱이 엉뚱한 라우트("Unmatched Route")를 그린다.
function laneSlashRedirect(urlPath) {
  return LANE_IDS.some((id) => urlPath === '/' + id) ? urlPath + '/' : null;
}

// ── 버전 정보 수집 (승인 path.json 용) ──────────────────────────────────────
function getVersionShas() {
  let relaySha7 = null;
  try { relaySha7 = execFileSync('git', ['rev-parse', '--short=7', 'HEAD'], { cwd: REPO_ROOT, stdio: ['pipe','pipe','pipe'] }).toString().trim(); } catch { /* ignore */ }

  let storeportSha7 = null;
  if (BOOTSTRAP_FILE) {
    const boot = safeReadJson(BOOTSTRAP_FILE);
    storeportSha7 = boot?.storeport?.sha7 ?? null;
  }

  let forkSha7 = null;
  const forkSidecar = path.join(HOME, '.hub-runner', 'sim-build', `p${PORT}-fork.json`);
  const forkData = safeReadJson(forkSidecar);
  if (forkData?.lanes) {
    for (const info of Object.values(forkData.lanes)) {
      if (info?.sha7) { forkSha7 = info.sha7; break; }
    }
  }

  return { fork: forkSha7, storeport: storeportSha7, relay: relaySha7 };
}

// trace 첫·마지막 화면으로 경로 이름 추론
function inferPathName(steps, fallback) {
  if (!Array.isArray(steps) || steps.length === 0) return fallback || 'unknown';
  const first = steps[0]?.screen || '';
  const last = steps[steps.length - 1]?.screen || '';
  if (!first && !last) return fallback || 'unknown';
  if (first === last) return first || fallback || 'unknown';
  return `${first} → ${last}`;
}

// 승인한 경로의 id 는 걸은 내용에서 정해진다(walkPathId). 셸은 모델 경로 id 만 알므로 그 이름으로 물으면
// 같은 모델 경로에서 가장 최근에 승인한 정답지를 준다.
function latestExpected(id) {
  for (const row of channelListPaths().approved) {
    if (row.id !== id && channelLoadPathRecord('path', row.id)?.meta.model_path_id !== id) continue;
    const expected = channelLoadExpected(row.id);
    if (expected) return expected;
  }
  return channelLoadExpected(id);
}

// 금액 칸인지(value_type)는 앱의 후보 목록이 안다 — 대본이 판정과 같은 규칙으로 견주도록 정답 값에 적어 둔다.
function withValueTypes(expected) {
  const types = Object.fromEntries((appJson('expected-candidates.json')?.candidates ?? []).map((c) => [c.key, c.value_type]));
  return {
    ...expected,
    steps: (expected.steps ?? []).map((s) => ({ ...s, values: (s.values ?? []).map((v) => (types[v.key] ? { ...v, value_type: types[v.key] } : v)) })),
  };
}

const APPROVED_SPEC_DIR = path.resolve(REPO_ROOT, 'sim/verify/approved');
function writeApprovedSpec(pathId, text) {
  fs.mkdirSync(APPROVED_SPEC_DIR, { recursive: true });
  const fp = path.join(APPROVED_SPEC_DIR, pathId + '.spec.mjs');
  fs.writeFileSync(fp, text);
  return fp;
}

// ── HTTP ─────────────────────────────────────────────────────────────────────
// build/routes/ 의 주소들이 쓰는 것.
// 지금 떠 있는 앱 코드 { <레인>: sha } — 부를 때마다 빌드 사이드카를 새로 읽는다. 모르는 레인은 빠진다.
const runningCode = () => Object.fromEntries(Object.entries(safeReadJson(path.join(HOME, '.hub-runner', 'sim-build', `p${PORT}-fork.json`))?.lanes ?? {}).flatMap(([id, l]) => (l?.sha7 ? [[id, l.sha7]] : [])));
const ROUTE_CTX = {
  inboxDir: INBOX_DIR, storeDir: STORE_DIR, channelOn: SIM_CHANNEL_ON, appId: APP_ID, runningCode,
  tokenOk: _tokenOk, reject403: _reject403, readBody, scrub: scrubBody, sendJson, sendAttachment, sendFile: serveFile,
  appReset: { rules: CONFIG.replay, sidecar: BOOTSTRAP_FILE, port: PRIMARY_PORT, root: REPO_ROOT }, // M0-1219-A
};

async function handleRequest(req, res) {
  const rawUrl = req.url ?? '/';
  const [urlPath, qs] = rawUrl.split('?');
  const query = {};
  try {
    decodeURIComponent(urlPath); // 깨진 % 는 경로에 있어도 거절
    if (qs) for (const p of qs.split('&')) {
      const eq = p.indexOf('=');
      if (eq >= 0) query[decodeURIComponent(p.slice(0, eq))] = decodeURIComponent(p.slice(eq + 1));
    }
  } catch {
    sendPlain(req, res, 400, 'bad_url', '주소가 잘못됐어요');
    return;
  }
  const method = req.method?.toUpperCase() ?? 'GET';

  if (method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,POST,PATCH,DELETE,OPTIONS',
      'Access-Control-Allow-Headers': '*',
    });
    res.end();
    return;
  }

  // M3-1212-B: 레인 경로에 끝 슬래시를 붙인다. 브라우저에 영구 캐시되지 않게 302.
  const slashTarget = laneSlashRedirect(urlPath);
  if (slashTarget && (method === 'GET' || method === 'HEAD')) {
    res.writeHead(302, { Location: slashTarget + (qs ? '?' + qs : '') });
    res.end();
    return;
  }

  // ── img-proxy (캡처 라이브러리용 CORS 우회) ──────────────────────────────
  if (method === 'GET' && urlPath === '/img-proxy') {
    const targetUrl = query.url ?? '';
    const CORS_HDRS = { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'public,max-age=60' };
    // 스킴 검사
    if (!/^https?:\/\//i.test(targetUrl)) {
      res.writeHead(400, { 'Content-Type': 'application/json', ...CORS_HDRS });
      res.end(JSON.stringify({ error: 'url must be http or https' }));
      return;
    }
    let parsed;
    try { parsed = new URL(targetUrl); } catch {
      res.writeHead(400, { 'Content-Type': 'application/json', ...CORS_HDRS });
      res.end(JSON.stringify({ error: 'invalid url' }));
      return;
    }
    if (!PROXY_ALLOWED_HOSTS.includes(parsed.hostname)) {
      res.writeHead(403, { 'Content-Type': 'application/json', ...CORS_HDRS });
      res.end(JSON.stringify({ error: 'host not allowed' }));
      return;
    }
    // 캐시 히트
    if (_proxyCache.has(targetUrl)) {
      const { buf, ct } = _proxyCache.get(targetUrl);
      _proxyCache.delete(targetUrl);
      _proxyCache.set(targetUrl, { buf, ct }); // LRU: 맨 뒤로
      res.writeHead(200, { 'Content-Type': ct, ...CORS_HDRS });
      res.end(buf);
      return;
    }
    // 업스트림 fetch — redirect:'manual' 로 3xx 직접 처리 (SSRF 차단)
    try {
      const upstream = await fetch(targetUrl, { signal: AbortSignal.timeout(10000), redirect: 'manual' });

      // 3xx 리다이렉트: Location 을 허용목록·사설IP 재검사 후 1회만 추종
      if (upstream.status >= 300 && upstream.status < 400) {
        const loc = upstream.headers.get('location') ?? '';
        let locParsed;
        try { locParsed = new URL(loc, targetUrl); } catch {
          res.writeHead(400, { 'Content-Type': 'application/json', ...CORS_HDRS });
          res.end(JSON.stringify({ error: 'invalid redirect url' }));
          return;
        }
        if (!/^https?:$/i.test(locParsed.protocol) ||
            !PROXY_ALLOWED_HOSTS.includes(locParsed.hostname) ||
            isPrivateHost(locParsed.hostname)) {
          res.writeHead(403, { 'Content-Type': 'application/json', ...CORS_HDRS });
          res.end(JSON.stringify({ error: 'redirect to disallowed host' }));
          return;
        }
        // 허용된 호스트로 1회 추종 — 추가 리다이렉트 차단
        const second = await fetch(locParsed.href, { signal: AbortSignal.timeout(10000), redirect: 'error' });
        if (!second.ok) {
          res.writeHead(second.status, { 'Content-Type': 'application/json', ...CORS_HDRS });
          res.end(JSON.stringify({ error: 'upstream error after redirect', status: second.status }));
          return;
        }
        const ct2 = second.headers.get('content-type') ?? 'application/octet-stream';
        const chunks2 = []; let total2 = 0; let tooLarge2 = false;
        for await (const chunk of second.body) {
          total2 += chunk.length;
          if (total2 > PROXY_MAX_SIZE) { tooLarge2 = true; break; }
          chunks2.push(chunk);
        }
        if (tooLarge2) {
          res.writeHead(413, { 'Content-Type': 'application/json', ...CORS_HDRS });
          res.end(JSON.stringify({ error: 'resource too large' }));
          return;
        }
        const buf2 = Buffer.concat(chunks2);
        _proxyCache.set(targetUrl, { buf: buf2, ct: ct2 });
        proxyEvict();
        res.writeHead(200, { 'Content-Type': ct2, ...CORS_HDRS });
        res.end(buf2);
        return;
      }

      if (!upstream.ok) {
        res.writeHead(upstream.status, { 'Content-Type': 'application/json', ...CORS_HDRS });
        res.end(JSON.stringify({ error: 'upstream error', status: upstream.status }));
        return;
      }
      const ct = upstream.headers.get('content-type') ?? 'application/octet-stream';
      const chunks = [];
      let total = 0;
      let tooLarge = false;
      for await (const chunk of upstream.body) {
        total += chunk.length;
        if (total > PROXY_MAX_SIZE) { tooLarge = true; break; }
        chunks.push(chunk);
      }
      if (tooLarge) {
        res.writeHead(413, { 'Content-Type': 'application/json', ...CORS_HDRS });
        res.end(JSON.stringify({ error: 'resource too large' }));
        return;
      }
      const buf = Buffer.concat(chunks);
      _proxyCache.set(targetUrl, { buf, ct });
      proxyEvict();
      res.writeHead(200, { 'Content-Type': ct, ...CORS_HDRS });
      res.end(buf);
    } catch (err) {
      res.writeHead(502, { 'Content-Type': 'application/json', ...CORS_HDRS });
      res.end(JSON.stringify({ error: 'fetch failed', detail: String(err) }));
    }
    return;
  }

  // ── 셸 전용 API (프록시 대상 아님) ──────────────────────────────────────
  // GET /sim-config.json → adapter config + names + proposals + paths(25 featured)
  if (method === 'GET' && (urlPath === '/sim-config.json' || urlPath === '/sim/config')) {
    const names = {};
    for (const app of (CONFIG.apps ?? [])) {
      const rel = path.join('names', app.id + '.json');
      names[app.id] = safeReadJson(path.join(APP_DIR, rel)) ?? safeReadJson(path.join(LANE_FROM[app.id].dir, rel)) ?? {};
    }
    const pathsRaw = safeReadJson(path.join(APP_DIR, 'model/paths.json')) ?? null;
    // M0-1205-B: path-status.json 로 경로 상태 덮어쓰기 — 새로고침 뒤에도 (성공) 유지.
    const runtimeStatusMap = safeReadJson(path.join(INBOX_DIR, 'path-status.json')) ?? {};
    const paths = Array.isArray(pathsRaw?.paths)
      ? pathsRaw.paths.slice(0, 25).map((p, i) => {
          const pid = p.id ?? ('P-' + String(i + 1).padStart(2, '0'));
          return {
            id: pid,
            title: p.title ?? p.name ?? ('경로 ' + (i + 1)),
            status: runtimeStatusMap[pid]?.status ?? p.status ?? '미확인',
            cells: Array.isArray(p.cells) ? p.cells : [],
            events: Array.isArray(p.events) ? p.events : [],
          };
        })
      : null;
    // M0-1205-B: 승인 파일 → 경로별 최근 trace (슬림: app+testid 만) — 비교 기준.
    const approvalsDir = path.join(INBOX_DIR, 'approvals');
    const approvedTraces = {};
    if (fs.existsSync(approvalsDir)) {
      for (const f of fs.readdirSync(approvalsDir).sort()) {
        if (!f.endsWith('.json')) continue;
        const data = safeReadJson(path.join(approvalsDir, f));
        if (!data || !data.pathId || !Array.isArray(data.trace)) continue;
        if (SIM_CHANNEL_ON && channelIsFailedPath(data.walkId ?? data.pathId)) continue; // 실패로 되돌린 경로는 비교 기준이 아니다
        // 파일명 = ISO 타임스탬프 → 오름차순 sort → 마지막이 최신.
        approvedTraces[data.pathId] = data.trace
          .map(s => ({ app: s.app, testid: s.testid }))
          .filter(s => s && s.app && s.testid);
      }
    }
    // R-β1 · M1-1203-R: 액션 지도 (화면 박스 + 액션 줄) 데이터를 셸에 넘긴다.
    //   생성기 산출물(build/action-map.json) 을 그대로 전달 — 코어는 앱 구조 모름 (A4).
    const actionMap = appJson('build/action-map.json');
    const proposalsDir = path.join(APP_DIR, 'proposals');
    const rawProposals = [];
    if (fs.existsSync(proposalsDir)) {
      for (const f of fs.readdirSync(proposalsDir).filter(x => x.endsWith('.json')).sort()) {
        const data = safeReadJson(path.join(proposalsDir, f));
        if (!data) continue;
        const id = data.id ?? f.replace(/\.json$/, '');
        let builds = data.builds ?? null;
        if (builds) {
          const ok = LANE_IDS.every((lid) => fs.existsSync(path.join(OUT_DIR, 'proposals', id, lid, 'index.html')));
          if (!ok) builds = null;
        }
        rawProposals.push({ id, name: data.name ?? f, note: data.note ?? '', builds, data });
      }
    }
    // M3-1204-D: 시제품 제안 — APP_DIR/proposals/<id>/ (meta.json + index.html)
    const protoProposals = [];
    if (fs.existsSync(proposalsDir)) {
      for (const name of fs.readdirSync(proposalsDir).sort()) {
        if (name.startsWith('_') || name.startsWith('.')) continue;
        const dir = path.join(proposalsDir, name);
        let st; try { st = fs.statSync(dir); } catch { continue; }
        if (!st.isDirectory()) continue;
        const metaFp = path.join(dir, 'meta.json');
        const htmlFp = path.join(dir, 'index.html');
        if (!fs.existsSync(metaFp) || !fs.existsSync(htmlFp)) continue;
        const meta = safeReadJson(metaFp);
        if (!meta) continue;
        protoProposals.push({
          id: name,
          name: meta.title ?? name,
          note: meta.note ?? '',
          builds: null,
          prototype: true,
          protoUrl: `/proposals/${APP_ID}/${name}/`,
          meta,
        });
      }
    }
    const proposals = [
      ...rawProposals.filter(p => !!p.builds),
      ...rawProposals.filter(p => !p.builds),
      ...protoProposals,
    ];
    // M2-1202-G · 부트스트랩 사이드카에서 data_source 블록만 상위로 끌어올려 셸에 전달.
    //   토큰/URL 은 포함하지 않는다 (mode/label 만 평문 OK).
    let dataSource = null;
    let storeportBuild = null;
    if (BOOTSTRAP_FILE) {
      const boot = safeReadJson(BOOTSTRAP_FILE);
      if (boot && boot.data_source && typeof boot.data_source === 'object') {
        dataSource = {
          mode: boot.data_source.mode ?? null,
          label: boot.data_source.label ?? null,
        };
      }
      // M3-1203-N · storeport sha — 셸 "server storeport@<sha7>" 배지.
      if (boot && boot.storeport && typeof boot.storeport === 'object') {
        storeportBuild = {
          sha7: boot.storeport.sha7 ?? null,
          origin_sha7: boot.storeport.origin_sha7 ?? null,
          stale: !!boot.storeport.stale,
        };
      }
    }
    // M3-1203-N · 앱 빌드 사이드카 — sim-build-fork.mjs 가 남긴 레인별 sha.
    //   파일: ~/.hub-runner/sim-build/p${SIM_PORT}-fork.json
    let appBuild = null;
    const forkSidecar = path.join(HOME, '.hub-runner', 'sim-build', `p${PORT}-fork.json`);
    if (fs.existsSync(forkSidecar)) {
      const fb = safeReadJson(forkSidecar);
      if (fb && fb.lanes && typeof fb.lanes === 'object') {
        appBuild = { lanes: {} };
        for (const [id, info] of Object.entries(fb.lanes)) {
          if (!info) continue;
          appBuild.lanes[id] = {
            sha7: info.sha7 ?? null,
            origin_sha7: info.origin_sha7 ?? null,
            stale: !!info.stale,
            cached: !!info.cached,
            error: info.error ?? null,
          };
        }
      }
    }
    // M0-1207-P §A: 앱별 정답 값 후보 목록 — expected-candidates.json 있으면 그대로 전달.
    //   A4 — 코어는 앱 모름. 셸이 이 목록을 iframe 에 질의해 값 수집.
    const expectedCandidates = appJson('expected-candidates.json');
    res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify({
      config: CONFIG,
      names,
      paths,
      proposals,
      selected_lanes: SELECTED_LANES,
      off_lanes: OFF_LANES,
      data_source: dataSource,
      app_build: appBuild,
      storeport_build: storeportBuild,
      action_map: actionMap,
      approved_traces: approvedTraces,
      expected_candidates: expectedCandidates,
      // M0-1207-P §D: 셸 밖 호출 차단용 토큰. 로컬 호스트 전용 · approvals · bump POST 에 필수.
      session_token: SIM_SESSION_TOKEN,
    }));
    return;
  }

  // 상태·말풍선·승인 저장 API
  // R3: 화면 캡처 저장 — bridge 가 pointerdown 직후 POST.
  //   Body: { app, testid, dataUrl, normRect }
  //   응답: { ok:true, captureUrl:"/captures/YYYY-MM-DD/step-testid.jpg" }
  if (method === 'POST' && urlPath === '/captures') {
    const body = await readBody(req);
    if (!body || typeof body.dataUrl !== 'string') {
      res.writeHead(400, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
      res.end(JSON.stringify({ ok: false, error: 'missing dataUrl' }));
      return;
    }
    const dateStr = new Date().toISOString().slice(0, 10);
    const captDir = path.join(OUT_DIR, 'captures', dateStr);
    fs.mkdirSync(captDir, { recursive: true });
    const safeTestid = String(body.testid || 'unknown').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 60);
    const ext = body.dataUrl.startsWith('data:image/jpeg') ? 'jpg' : 'png';
    const filename = safeTestid + '.' + ext;
    const filePath = path.join(captDir, filename);
    const b64 = body.dataUrl.split(',')[1] ?? '';
    if (!b64) {
      res.writeHead(400, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
      res.end(JSON.stringify({ ok: false, error: 'invalid dataUrl' }));
      return;
    }
    fs.writeFileSync(filePath, Buffer.from(b64, 'base64'));
    pruneCapturesDir(path.join(OUT_DIR, 'captures'));
    const captureUrl = '/captures/' + dateStr + '/' + filename;
    res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify({ ok: true, captureUrl }));
    return;
  }

  if (method === 'POST' && urlPath === '/sim/inbox') {
    const body = scrubBody(await readBody(req));
    const iso = new Date().toISOString().replace(/[:.]/g, '-');
    const fp = path.join(INBOX_DIR, iso + '.json');
    // 기존 sim-inbox 쓰기 유지 (회귀 방지)
    fs.writeFileSync(fp, JSON.stringify(body ?? {}, null, 2));

    // R-α6: 채널 저장 (SIM_CHANNEL=off 면 생략)
    let pushed = null;
    let pushError = null;
    const bubbleIds = {}; // 화면 번호 → 저장소 번호 (오케 확인 조회용)
    if (SIM_CHANNEL_ON && body && typeof body === 'object') {
      const newBubbles = Array.isArray(body.bubbles)
        ? body.bubbles.filter(b => !b.sent)
        : [];
      if (body.bubble && typeof body.bubble === 'string' && body.bubble.trim()) {
        newBubbles.push({ text: body.bubble.trim(), step: body.step, targets: [] });
      }
      // M0-1217-X: 화면의 "시험으로 보내기" = 본문 test: true → 이번에 보내는 말풍선 전부 채널 _test/ 자리 (감시 장치가 일감으로 안 집음)
      const saveOpts = body.test === true ? { test: true } : {};
      if (newBubbles.length > 0) {
        const laneIds = LANE_IDS;
        let allPushed = true;
        for (const b of newBubbles) {
          const chain = bubbleChain(b.targets); // 한 번만 계산 (M1-1217-AC)
          const record = {
            on_proposal: chain.on_proposal, // 제안 위 말풍선이면 {bubble, n} · 맨 위 (M0-1217-RA)
            ...(b.channel_id ? { id: b.channel_id } : {}), // 이미 저장소에 있는 말풍선 = 새 판
            at: body.at ?? new Date().toISOString(),
            app: APP_ID,
            screen: null,
            testid: Array.isArray(b.targets) ? b.targets : [],
            step_id: b.step != null ? String(b.step) : null,
            path_id: body.pathId ?? null,
            version: {},
            config: { lanes: laneIds },
            trace_id: null,
            text: b.text ?? '',
            screenshot: null,
            chain_from_bubble_id: chain.chain_from_bubble_id,
            ...bubbleIntent(b),
          };
          const files = attachmentFiles(b);
          const r = await channelSaveBubble(record, files, saveOpts).catch(e => {
            console.error('[serve] channel.saveBubble 오류:', errorBrief(e));
            return { pushed: false, error: maskPaths(e) };
          });
          if (r.bubble_id && b.id != null) bubbleIds[b.id] = r.bubble_id;
          if (!r.pushed) {
            allPushed = false;
            if (!pushError) pushError = r.error ?? 'push failed';
          }
        }
        pushed = allPushed;
        if (!pushed) console.warn('[serve] channel push:false — 로컬 커밋 보존');
      }
    }

    res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
    const resp = { ok: true, file: fp, bubble_ids: bubbleIds };
    if (pushed !== null) resp.pushed = pushed;
    if (pushError) resp.pushError = pushError;
    res.end(JSON.stringify(resp));
    return;
  }
  // M3-1213-C: 경로의 첫 단계에서 셸이 묻는다 — 어떤 데이터 · 어떤 상태에서 걷기 시작했는지.
  if (method === 'GET' && urlPath === '/sim/replay-start') {
    sendJson(res, 200, { ok: true, start: await replayStart() });
    return;
  }

  if (method === 'POST' && urlPath === '/sim/approvals') {
    // M0-1207-P §D: 토큰 필수.
    if (!_tokenOk(req)) { _reject403(res); return; }
    const body = await readBody(req);
    // v-lite R3 §[REQ 2]: 말풍선이 있는 경로는 서버가 거절 (화면에서 막혔더라도 우회 요청 대비).
    //   틀림 말풍선은 보냈든 안 보냈든 거절 (Kyu 12-12 "막기").
    //   화면 바꾸기는 이미 오케에게 보낸 것이면 막지 않는다 (M0-1207-R · 화면 규칙과 같게).
    //   설계심 도구 문제 말풍선은 제품 판정과 무관하므로 막지 않는다 (M3-1212-E).
    const blocking = (Array.isArray(body?.bubbles) ? body.bubbles : [])
      .filter((b) => { const { kind } = bubbleIntent(b); return kind === 'wrong' || (kind === 'change' && !b?.sent); });
    if (blocking.length > 0) {
      res.writeHead(400, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
      res.end(JSON.stringify({ ok: false, error: 'bubbles_present', note: '틀림 말풍선이나 안 보낸 말풍선이 있는 경로는 통과로 끝낼 수 없어요' }));
      return;
    }
    const rawTrace = Array.isArray(body?.trace) ? body.trace : [];
    const scrubbedTrace = scrubTrace(rawTrace);
    const warnings = scrubbedTrace.filter((s) => !s.testid).map((s) => `step #${s.n} testid 없음 — 대본은 selector 로 찾는다`);
    const modelPathId = typeof body?.pathId === 'string' ? body.pathId : null;
    const pathId = walkPathId(scrubbedTrace);
    const approvedAt = body?.at ?? new Date().toISOString();

    // M3-1212-J: 대본을 먼저 만들어 본다. 걸은 단계나 정답 값이 하나라도 안 옮겨지면 아무것도 저장하지 않고 거절한다.
    let expected, script;
    const replay = replayOf(body?.replay, scrubbedTrace);
    try {
      if (!body?.expectedValues || typeof body.expectedValues !== 'object') throw new Error('정답 값이 같이 오지 않음');
      expected = { ...withValueTypes(scrubExpected(body.expectedValues, secretsOf(rawTrace))), path_id: pathId };
      if (replay) {
        // 승인할 때 떠 있던 오류 문구 — 다시 걸을 때 여기 없는 오류가 뜨면 빨강이다.
        expected.alerts = [...new Map((body.replay?.alerts ?? []).map((a) => [a.app + a.text, hideTyped(scrubJson({ app: a.app, text: a.text }), secretsOf(rawTrace))])).values()];
        const paths = Object.fromEntries(rawTrace.map((s, i) => [s?.n ?? i + 1, s?.path]));
        const waits = scrubbedTrace.map((_, i) => waitsFor(scrubbedTrace, i, { paths, after: body.replay?.screens_after, expected }));
        scrubbedTrace.forEach((s, i) => { s.wait_for = waits[i]; });
        const gaps = replayGaps({ replay, steps: scrubbedTrace });
        if (gaps.length) {
          sendJson(res, 400, {
            ok: false, error: 'replay_incomplete', gaps, ask_customer: !replay.customer.state && !scrubbedTrace.some((s) => s.lookup),
            note: '나중에 다시 걸을 재료가 빠져 저장하지 않았어요 — ' + gaps.join(' · '),
          });
          return;
        }
      }
      script = buildCheckedScript({ walked: rawTrace.length, pathId, approvedAt, steps: scrubbedTrace, expected, replay, port: PORT });
      if (hasPhone(JSON.stringify([scrubbedTrace, expected, replay]) + script.text)) throw new Error('기록에 전화번호처럼 보이는 숫자가 남아 있음');
    } catch (e) {
      sendJson(res, 400, { ok: false, error: 'script_mismatch', note: '대본을 만들 수 없어 저장하지 않았어요 — ' + (e?.message || e) });
      return;
    }

    // 같은 길을 다시 승인하는데 확인하는 값이 줄면 한 번 묻는다 — 조용히 헐거워지지 않게.
    const before = SIM_CHANNEL_ON && !channelIsFailedPath(pathId) ? channelLoadExpected(pathId) : null;
    const had = before ? countDistinct(before) : 0;
    const now = countDistinct(expected);
    if (now < had && body.confirm_values !== now) {
      sendJson(res, 409, { ok: false, error: 'fewer_values', values: now, note: `저번 승인보다 확인하는 값이 줄어요 (${had}가지 → ${now}가지). 그래도 승인하려면 한 번 더 눌러 주세요` });
      return;
    }

    const pathDir = path.join(INBOX_DIR, pathId);
    fs.mkdirSync(pathDir, { recursive: true });
    fs.writeFileSync(path.join(pathDir, 'trace.jsonl'), scrubbedTrace.map((s) => JSON.stringify(s) + '\n').join(''));
    fs.writeFileSync(path.join(pathDir, 'expected.json'), JSON.stringify(expected, null, 2));
    const specPath = writeApprovedSpec(pathId, script.text);

    // ── 채널 저장소에 경로 · 정답 값 기록 (M0-1207-C) ──────────────────────
    let channelResult = { pushed: null };
    let expectedResult = { pushed: null };
    if (SIM_CHANNEL_ON) {
      const versions = getVersionShas();
      try {
        channelResult = await channelSavePath({
          pathId,
          pathJson: {
            id: pathId,
            model_path_id: modelPathId,
            name: inferPathName(scrubbedTrace, pathId),
            status: 'approved',
            approved_at: approvedAt,
            version: versions,
            step_count: scrubbedTrace.length,
            replay,
            lane_screens: laneScreensOf(body.replay?.lane_screens, scrubbedTrace),
            flow: typeof body.flow === 'string' ? scrubBody(body).flow.slice(0, 300) : null,
            bubble_ids: (Array.isArray(body.bubbles) ? body.bubbles : []).map((b) => b?.channel_id).filter(Boolean),
          },
          traceSteps: scrubbedTrace,
          specContent: script.text,
          approvalEntry: { at: approvedAt, kind: 'final', code: versions },
        });
        expectedResult = await channelSaveExpected({ pathId, expected });
      } catch (e) {
        console.warn('[serve] 정답지 저장 오류:', errorBrief(e));
      }
      // 못 올린 것(push 대기)은 괜찮지만, 저장소에 빠짐없이 적혔는지는 다시 읽어 확인한다.
      const saved = channelLoadPathRecord('path', pathId);
      const savedExpected = channelLoadExpected(pathId);
      if (saved?.meta.approved_at !== approvedAt || saved.trace.length !== script.counts.steps
        || (replay && replayGaps({ replay: saved.meta.replay, steps: saved.trace }).length > 0)
        || savedExpected?.locked_at !== expected.locked_at || countExpected(savedExpected) !== script.counts.checks) {
        const why = channelResult.error ?? expectedResult.error ?? '저장된 내용이 걸은 것과 다름';
        sendJson(res, 500, { ok: false, error: 'save_incomplete', note: '저장소에 정답지가 다 적히지 않았어요 — 다시 눌러 주세요 (' + why + ')' });
        return;
      }
      if (channelResult.pushed === false) console.warn('[serve] channel path push:false — 로컬 보존');
    }

    // 승인 기록은 저장이 끝난 뒤에만 남긴다 — 경로 비교 기준(approved_traces)이 이 파일을 읽는다.
    const fp = path.join(INBOX_DIR, 'approvals', new Date().toISOString().replace(/[:.]/g, '-') + '.json');
    fs.writeFileSync(fp, JSON.stringify({ ...scrubBody(body), walkId: pathId, trace: scrubbedTrace, expectedValues: expected, replay }, null, 2));
    fs.writeFileSync(path.join(pathDir, 'summary.json'), JSON.stringify({
      path_id: pathId,
      model_path_id: modelPathId,
      approved_at: approvedAt,
      version: body.version ?? null,
      step_count: scrubbedTrace.length,
      check_count: script.counts.checks,
      unmapped_step_count: scrubbedTrace.filter((s) => !s.testid).length,
      warnings,
      approval_file: fp,
    }, null, 2));

    sendJson(res, 200, {
      ok: true,
      file: fp,
      path_id: pathId,
      step_count: scrubbedTrace.length,
      script: script.counts,
      spec_path: specPath,
      channel_saved: channelResult.pushed,
      expected_saved: expectedResult.pushed,
    });
    return;
  }
  // M3-1212-E: 실패로 종료 → 실패 케이스 저장. 정답지(paths/·expected)에는 쓰지 않는다.
  if (method === 'POST' && urlPath === '/sim/failures') {
    if (!_tokenOk(req)) { _reject403(res); return; }
    const raw = await readBody(req);
    const body = scrubBody(raw); // 실패 저장은 거절할 수 없으니 모르는 칸은 가리고 저장한다
    const trace = body?.trace ?? [];
    const bubbles = (Array.isArray(body?.bubbles) ? body.bubbles : []).map((b) => ({ ...b, ...bubbleIntent(b) }));
    if (trace.length === 0 || !bubbles.some((b) => b.kind !== 'tool')) {
      sendJson(res, 400, { ok: false, error: '틀린 곳을 짚은 말풍선이 있어야 실패로 저장할 수 있어요' });
      return;
    }
    const at = body.at ?? new Date().toISOString();
    const pathId = typeof body.pathId === 'string' ? body.pathId : null;
    const caseJson = {
      status: 'failed', state: 'sent', at, app: APP_ID, path_id: pathId,
      name: inferPathName(trace, pathId), flow: typeof body.flow === 'string' ? body.flow.slice(0, 300) : null,
      version: getVersionShas(), config: { lanes: SELECTED_LANES }, step_count: trace.length,
      want_proposal: body.want_proposal === true,
      auto: (Array.isArray(body.auto) ? body.auto : []).slice(0, 200),
      replay: failureReplay(raw, trace),
    };
    const rows = bubbles.map((b) => {
      const { kind, expected, want_proposal } = b;
      const entry = {
        id: b.channel_id ?? null, kind, expected, want_proposal, step: b.step ?? null, where: b.where ?? null, screen_id: b.screen_id ?? null,
        now: typeof b.now === 'string' ? b.now.slice(0, 240) : null, text: b.text ?? '', targets: b.targets ?? [], shot: b.shot ?? null,
      };
      const photo = bubblePhoto(b.shot, body.shots_guarded === true);
      if (b.channel_id && b.sent) return { entry, photo };
      const chain = bubbleChain(b.targets); // 한 번만 계산 (M1-1217-AC)
      const record = {
        on_proposal: chain.on_proposal, // 제안 위 말풍선이면 {bubble, n} · 맨 위 (M0-1217-RA)
        ...(b.channel_id ? { id: b.channel_id } : {}), // 보낸 뒤 고쳤거나 못 올린 말풍선 = 새 판
        at, app: APP_ID, screen: null, testid: b.targets ?? [], step_id: b.step != null ? String(b.step) : null, path_id: pathId,
        version: {}, config: { lanes: LANE_IDS }, trace_id: null, text: b.text ?? '', screenshot: null, chain_from_bubble_id: chain.chain_from_bubble_id,
        kind, expected, want_proposal,
      };
      return { entry, record, photo, files: attachmentFiles(b) };
    });
    // 채널이 막혀도 걸은 기록은 이 컴퓨터에 남긴다.
    const dir = path.join(INBOX_DIR, 'failures');
    fs.mkdirSync(dir, { recursive: true });
    const fp = path.join(dir, new Date().toISOString().replace(/[:.]/g, '-') + '.json');
    fs.writeFileSync(fp, JSON.stringify({ ...caseJson, trace, bubbles: rows.map((r) => r.entry) }, null, 2));
    if (!SIM_CHANNEL_ON) { sendJson(res, 200, { ok: true, case_id: null, pushed: null, file: fp }); return; }
    const saved = await channelSaveFailure({ caseJson, traceSteps: trace, bubbles: rows })
      .catch((e) => ({ case_id: null, error: maskPaths(e?.message || e) }));
    if (!saved.case_id) { sendJson(res, 500, { ok: false, error: saved.error ?? '저장 실패', file: fp }); return; }
    sendJson(res, 200, { ok: true, ...saved, file: fp });
    return;
  }
  // M3-1213-T: 화면별 주소 (경로 목록 · 응답 · 제안 · 합치기 · 받아 오기) 는 build/routes/ 의 주소표에.
  if (await handleRoute({ req, res, method, urlPath, query }, ROUTE_CTX)) return;
  // GET /sim/expected/:pathId
  if (method === 'GET' && urlPath.startsWith('/sim/expected/')) {
    const pathIdRaw = urlPath.slice('/sim/expected/'.length).split('/')[0];
    if (!pathIdRaw) {
      res.writeHead(400, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
      res.end(JSON.stringify({ ok: false, error: 'pathId required' }));
      return;
    }
    const data = latestExpected(pathIdRaw);
    if (!data) {
      res.writeHead(404, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
      res.end(JSON.stringify({ ok: false, error: 'not_found' }));
      return;
    }
    res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify({ ok: true, expected: data }));
    return;
  }
  // POST /sim/expected/:pathId/bump — Kyu 클릭 전용 (셸에서만 호출)
  if (method === 'POST' && urlPath.startsWith('/sim/expected/') && urlPath.endsWith('/bump')) {
    // M0-1207-P §D: R0-1207-L 지적 — 셸 밖 호출 차단. 토큰 없으면 403.
    if (!_tokenOk(req)) { _reject403(res); return; }
    const inner = urlPath.slice('/sim/expected/'.length, -'/bump'.length);
    const pathIdRaw = inner.split('/')[0];
    if (!pathIdRaw) {
      res.writeHead(400, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
      res.end(JSON.stringify({ ok: false, error: 'pathId required' }));
      return;
    }
    const body = await readBody(req);
    const next = withValueTypes(scrubExpected((body && typeof body === 'object') ? body : {}));
    // 정답 값이 바뀌면 대본도 같이 바꾼다 — 옛 값을 검사하는 대본이 남지 않게.
    const record = SIM_CHANNEL_ON ? channelLoadPathRecord('path', pathIdRaw) : null;
    let script = null;
    if (record && record.meta.status !== 'failed') {
      try {
        script = buildCheckedScript({ pathId: pathIdRaw, approvedAt: record.meta.approved_at, steps: record.trace, expected: next, replay: record.meta.replay, port: PORT });
      } catch (e) {
        sendJson(res, 400, { ok: false, error: 'script_mismatch', note: '대본을 만들 수 없어 저장하지 않았어요 — ' + (e?.message || e) });
        return;
      }
    }
    let bumpResult;
    try {
      bumpResult = await channelBumpExpected(pathIdRaw, next);
      if (script) {
        writeApprovedSpec(pathIdRaw, script.text);
        await channelSavePath({
          pathId: pathIdRaw, pathJson: record.meta, traceSteps: record.trace, specContent: script.text,
          approvalEntry: { at: new Date().toISOString(), kind: 'script_rebuilt', expected_version: bumpResult.to },
        });
      }
    } catch (e) {
      res.writeHead(500, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
      res.end(JSON.stringify({ ok: false, error: maskPaths(e?.message || e) }));
      return;
    }
    res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify({ ok: bumpResult.pushed, ...bumpResult }));
    return;
  }
  if (method === 'POST' && urlPath === '/sim/path-status') {
    const body = await readBody(req);
    const fp = path.join(INBOX_DIR, 'path-status.json');
    let prev = {};
    if (fs.existsSync(fp)) { try { prev = JSON.parse(fs.readFileSync(fp, 'utf8')); } catch { prev = {}; } }
    if (body && body.pathId) prev[body.pathId] = { status: body.status, at: body.at, trace: body.trace };
    fs.writeFileSync(fp, JSON.stringify(prev, null, 2));
    res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify({ ok: true, file: fp }));
    return;
  }
  // M0-1207-G: 말풍선 스샷 로컬 저장 (~/curiocity-sim-store/shots/<id>.webp).
  if (method === 'POST' && urlPath === '/sim/bubble-shots') {
    const body = await readBody(req);
    if (!body || typeof body.dataUrl !== 'string' || body.bubbleId == null) {
      res.writeHead(400, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
      res.end(JSON.stringify({ ok: false, error: 'missing dataUrl or bubbleId' }));
      return;
    }
    const shotsDir = path.join(STORE_DIR, 'shots');
    fs.mkdirSync(shotsDir, { recursive: true });
    const safeId = String(body.bubbleId).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 60);
    const filePath = path.join(shotsDir, safeId + '.webp');
    const b64 = body.dataUrl.split(',')[1] ?? '';
    if (!b64) {
      res.writeHead(400, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
      res.end(JSON.stringify({ ok: false, error: 'invalid dataUrl' }));
      return;
    }
    fs.writeFileSync(filePath, Buffer.from(b64, 'base64'));
    res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify({ ok: true, url: '/sim/shots/' + safeId, file: filePath }));
    return;
  }
  if (method === 'GET' && urlPath.startsWith('/sim/shots/')) {
    const fname = urlPath.slice('/sim/shots/'.length);
    const safeId = fname.replace(/[^a-zA-Z0-9_.-]/g, '_').slice(0, 70);
    const shotsDir = path.join(STORE_DIR, 'shots');
    const filePath = path.join(shotsDir, safeId + '.webp');
    if (fs.existsSync(filePath)) {
      res.writeHead(200, { 'Content-Type': 'image/webp', 'Cache-Control': 'no-cache', 'Access-Control-Allow-Origin': '*' });
      res.end(fs.readFileSync(filePath));
    } else {
      res.writeHead(404, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
      res.end(JSON.stringify({ ok: false }));
    }
    return;
  }

  // M3-1212-C: 말풍선 첨부 올리기 · 보기 · 저장된 말풍선 목록
  if (method === 'POST' && urlPath === '/sim/attachments') {
    if (!_tokenOk(req)) { _reject403(res); return; }
    const body = await readBody(req);
    const buf = Buffer.from(String(body?.dataUrl ?? '').split(',')[1] ?? '', 'base64');
    if (buf.length === 0) { sendJson(res, 400, { ok: false, error: '빈 파일' }); return; }
    if (buf.length > ATTACH_MAX_BYTES) { sendJson(res, 413, { ok: false, error: '10MB 초과' }); return; }
    const id = crypto.randomBytes(12).toString('hex');
    const meta = { id, name: String(body.name ?? 'file').slice(0, 120), type: String(body.type ?? '').slice(0, 100) };
    fs.mkdirSync(ATTACH_DIR, { recursive: true });
    fs.writeFileSync(path.join(ATTACH_DIR, id), buf);
    fs.writeFileSync(path.join(ATTACH_DIR, id + '.json'), JSON.stringify(meta));
    sendJson(res, 200, { ok: true, attachment: { ...meta, url: '/sim/attachments/' + id } });
    return;
  }
  if (method === 'GET' && urlPath.startsWith('/sim/attachments/')) {
    const meta = attachmentMeta(urlPath.slice('/sim/attachments/'.length));
    if (!meta || !fs.existsSync(meta.path)) { sendJson(res, 404, { ok: false, error: 'not_found' }); return; }
    sendAttachment(res, meta.path, meta);
    return;
  }
  if (method === 'GET' && urlPath === '/sim/bubbles') {
    const bubbles = (SIM_CHANNEL_ON ? channelListBubbles() : []).map((b) => ({
      id: b.id, at: b.at, revision: b.revision ?? 1, text: b.text, step_id: b.step_id, ...bubbleIntent(b),
      attachments: (b.attachments ?? []).map((a) => ({
        id: b.id + '/' + a.file, name: a.name, type: a.type,
        url: `/sim/bubble-files/${b.id}/${encodeURIComponent(a.file)}`,
      })),
    }));
    sendJson(res, 200, { ok: true, bubbles });
    return;
  }
  if (method === 'GET' && urlPath.startsWith('/sim/bubble-files/')) {
    const [bubbleId, file] = urlPath.slice('/sim/bubble-files/'.length).split('/').map((x) => { try { return decodeURIComponent(x); } catch { return ''; } });
    const fp = file ? channelBubbleFilePath(bubbleId, file) : null;
    if (!fp) { sendJson(res, 404, { ok: false, error: 'not_found' }); return; }
    const meta = channelListBubbles(Infinity).find((b) => b.id === bubbleId)?.attachments?.find((a) => a.file === file);
    sendAttachment(res, fp, meta ?? { name: file });
    return;
  }

  if (method === 'GET' && urlPath === '/sim/standin') {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(standin ? standin.status() : { enabled: false, label: null, active: false }));
    return;
  }

  if (method === 'GET' && urlPath === '/sim/bubble-acks') {
    const rawIds = typeof query.ids === 'string' ? query.ids : '';
    const ids = rawIds.split(',').map(s => s.trim()).filter(Boolean);
    const result = channelCheckAcks(ids);
    res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify(result));
    return;
  }
  if (urlPath === '/sim/server-state') {
    res.writeHead(410, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify({ error: 'gone', note: 'fake server removed — R-α2. storeport 시계·상태는 /admin/__sim/* 에서 조회.' }));
    return;
  }
  if (method === 'POST' && urlPath === '/sim/prop-version') {
    const body = await readBody(req);
    const nextId = body && typeof body.propId === 'string' && body.propId.length > 0 ? body.propId : null;
    if (nextId == null) {
      res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
      res.end(JSON.stringify({ ok: true, propId: null, note: 'proposal overlay removed with fake server (R-α2). 제안 전환 = R-STRP-5 브랜치 스위치.' }));
      return;
    }
    res.writeHead(501, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify({ ok: false, error: 'proposal_overlay_removed', note: 'R-α2 에서 가짜 서버가 제거되며 overlay 라우트도 사라짐. R-STRP-5 (제안=브랜치) 완료 후 복귀.' }));
    return;
  }
  // 시계: 어댑터 매니페스트의 clock.api.advance|reset|now 와 매핑.
  //   clock API 는 "POST /admin/sim-clock {action:...}" 과 같은 선언 문자열이므로
  //   파싱해 메서드·경로만 가져오고 본문은 셸 요청으로 만든다.
  const clockApi = CONFIG.clock?.api ?? null;
  if (clockApi && urlPath === '/sim/clock') {
    const parseEndpoint = (decl) => {
      if (typeof decl !== 'string') return null;
      const m = decl.match(/^(GET|POST|PATCH|DELETE)\s+(\S+)/);
      if (!m) return null;
      return { method: m[1], path: m[2] };
    };
    if (method === 'GET') {
      const ep = parseEndpoint(clockApi.now);
      if (ep) {
        await proxy.forward({ method: ep.method, path: ep.path, query: {}, headers: req.headers, body: null, res });
        return;
      }
    }
    if (method === 'POST') {
      const body = await readBody(req);
      const isReset = body && typeof body === 'object' && body.reset === true;
      const ep = parseEndpoint(isReset ? clockApi.reset : clockApi.advance);
      if (ep) {
        const payload = isReset ? { action: 'reset' } : { action: 'advance', ms: Number((body && body.ms) ?? 0) };
        await proxy.forward({ method: ep.method, path: ep.path, query: {}, headers: req.headers, body: payload, res });
        return;
      }
    }
  }

  // ── 매니페스트가 가리키는 접두는 백엔드로 포워드 ────────────────────────
  const target = routeBackend(BACKENDS, urlPath);
  if (target) {
    const body = await readBody(req, { bytes: true });
    const stood = standin && onPrimary(target) ? await standin.before({ method, path: urlPath, query, headers: req.headers, body }) : null;
    if (stood) {
      recordProxy(target.name, { method, path: urlPath, query, status: stood.status, standin: true });
      res.writeHead(stood.status, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(stood.json));
      return;
    }
    await proxies[target.name].forward({ method, path: urlPath, query, headers: req.headers, body, res });
    return;
  }

  // 루트 → 셸(설계심) · M0-1207-P §D: HTML 에 세션 토큰 주입.
  if (urlPath === '/' || urlPath === '') {
    if (_serveShellIndex(res, path.join(OUT_DIR, 'shell', 'index.html'))) return;
  }
  // 셸 자산
  if (urlPath.startsWith('/shell/') || urlPath === '/shell') {
    const sub = urlPath.replace(/^\/shell/, '') || '/index.html';
    const f = safeJoin(path.join(OUT_DIR, 'shell'), sub);
    // M0-1207-P §D: /shell/index.html 접근도 셸 진입으로 간주 — 토큰 주입.
    if (f && f.endsWith('/index.html')) {
      if (_serveShellIndex(res, f)) return;
    } else if (f && serveFile(res, f)) return;
  }
  // 셸의 js · css — 루트(/)로 열면 ./app.js 가 /app.js 로 온다. 셸 폴더에 있는 파일만.
  if (/^\/[a-z][a-z-]*\.(?:js|css)$/.test(urlPath)) {
    if (serveFile(res, path.join(OUT_DIR, 'shell', urlPath.slice(1)))) return;
  }

  // mountPath 매칭: 어떤 레인의 mountPath 로 들어오면 그 레인의 index 또는 하위 자산 응답.
  const mounted = findLaneByMountPath(urlPath);
  if (mounted) {
    const { app, mountPath } = mounted;
    const laneDir = path.join(OUT_DIR, app.id);
    const sub = urlPath.slice(mountPath.replace(/\/$/, '').length) || '/';
    const f = safeJoin(laneDir, sub === '/' ? '/index.html' : sub);
    if (f) {
      if (f.endsWith('/index.html')) {
        if (serveLaneIndex(res, f, app.id)) return;
      } else if (serveFile(res, f)) return;
    }
    const hasExt = /\.[a-zA-Z0-9]+$/.test(sub);
    if (!hasExt) {
      if (serveLaneIndex(res, path.join(laneDir, 'index.html'), app.id)) return;
    }
  }

  // 레거시 공통 자산 (Expo _expo·assets·favicon) → 첫 레인에서 찾기.
  if (urlPath.startsWith('/_expo/') || urlPath.startsWith('/assets/') || urlPath === '/favicon.ico') {
    for (const id of LANE_IDS) {
      const f = safeJoin(path.join(OUT_DIR, id), urlPath);
      if (f && serveFile(res, f)) return;
    }
  }

  const direct = safeJoin(OUT_DIR, urlPath);
  if (direct) {
    const isLaneIndex = LANE_IDS.some((id) => direct === path.join(OUT_DIR, id, 'index.html'));
    if (isLaneIndex) {
      const laneId = LANE_IDS.find((id) => direct === path.join(OUT_DIR, id, 'index.html'));
      if (serveLaneIndex(res, direct, laneId)) return;
    } else if (serveFile(res, direct)) return;
  }

  // `/<laneId>/...` fallback
  for (const id of LANE_IDS) {
    const prefix = '/' + id + '/';
    if (urlPath.startsWith(prefix)) {
      const idx = path.join(OUT_DIR, id, 'index.html');
      // M3-1212-B: mountPath 로 빌드된 앱은 `/<laneId>/` 로 열면 라우터가 "Unmatched Route" 를 그린다.
      //   앱이 뜨기 전에 주소만 mountPath 로 바꾼다. HTTP 리다이렉트 금지 — 상시 서버 헬스가 이 경로의 200 을 본다.
      const mp = LANE_BY_ID[id]?.mountPath;
      const fixUrl = mp && mp !== prefix
        ? `<script>history.replaceState(null,'',${JSON.stringify(mp)}+location.pathname.slice(${prefix.length})+location.search+location.hash)</script>`
        : '';
      if (serveLaneIndex(res, idx, id, fixUrl)) return;
    }
  }
  const propMatch = urlPath.match(/^\/proposals\/([^/]+)\/([^/]+)(?:\/|$)/);
  if (propMatch && LANE_IDS.includes(propMatch[2])) {
    const hasExt = /\.[a-zA-Z0-9]+$/.test(urlPath);
    if (!hasExt) {
      const idx = path.join(OUT_DIR, 'proposals', propMatch[1], propMatch[2], 'index.html');
      if (serveFile(res, idx)) return;
    }
  }
  // M3-1204-D: 시제품 제안 서빙 — GET /proposals/<app>/<id>/
  //   APP_DIR/proposals/<id>/index.html 직접 서빙 · safeJoin 으로 경로 탈출(`..`) 차단.
  if (propMatch && propMatch[1] === APP_ID && !LANE_IDS.includes(propMatch[2])) {
    const protoBase = path.join(APP_DIR, 'proposals');
    const f = safeJoin(protoBase, '/' + propMatch[2] + '/index.html');
    if (f && serveFile(res, f)) return;
  }

  noteUnknown(method, urlPath);
  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('Not found: ' + urlPath);
}

// 마지막 그물: 요청 하나의 오류가 서버 전체를 끄지 않는다.
// Host 는 뒤 서버로 넘길 때 떼므로 여기서만 확인할 수 있다. 남의 이름을 이 컴퓨터로 돌려 부르는 사이트를 막는다.
const HOSTS = (process.env.SIM_HOSTS ?? '').split(/\s+/).filter(Boolean);
const server = http.createServer((req, res) => {
  if (HOSTS.length && !HOSTS.includes(String(req.headers.host).toLowerCase())) { res.writeHead(403, { 'Content-Type': 'text/plain;charset=utf-8' }); res.end('이 주소로는 열 수 없습니다'); return; }
  handleRequest(req, res).catch((e) => failRequest(req, res, e));
});

server.listen(PORT, HOST, () => {
  console.log(`[serve] shell: http://${HOST}:${PORT}/`);
  console.log(`[serve] dev-host: http://${HOST}:${PORT}/dev-host.html`);
  console.log(`[serve] inbox: ${shortPath(INBOX_DIR)}`);
  console.log(`[serve] outDir: ${shortPath(OUT_DIR)}`);
  console.log(`[serve] observer log: ${shortPath(OBS_LOG)}`);

  if (SIM_CHANNEL_ON) {
    // M0-1207-C: 채널 저장소에서 approved specs 복원 (로컬 캐시 → 정본 = channel)
    channelLoadApprovedSpecs(APPROVED_SPEC_DIR).then(r => {
      // 승인했다가 실패로 되돌린 경로의 대본이 이 컴퓨터에 남아 있으면 치운다 — 오답지는 대본이 아니다.
      for (const row of channelListPaths().failed) {
        if (row.kind === 'path') fs.rmSync(path.join(APPROVED_SPEC_DIR, row.id + '.spec.mjs'), { force: true });
      }
      if (r.count > 0) console.log(`[serve] channel: approved spec ${r.count}개 복원`);
    }).catch(e => {
      console.warn('[serve] channel: approved spec 복원 실패 —', errorBrief(e));
    });

    // M0-1207-D: 시작 시 대기 기록 재전송
    channelFlushPending().then(r => {
      if (r.flushed > 0 || r.pending > 0) {
        console.log(`[serve] channel: 대기 기록 ${r.flushed}건 저장 ✓ / ${r.pending}건 계속 대기`);
      }
    }).catch(e => {
      console.warn('[serve] channel: flushPending 오류 —', errorBrief(e));
    });
  }
});

process.on('SIGTERM', () => server.close(() => process.exit(0)));
process.on('SIGINT',  () => server.close(() => process.exit(0)));
