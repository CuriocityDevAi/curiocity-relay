#!/usr/bin/env node
/**
 * sim/core/build/serve.mjs — assemble.mjs 출력 디렉토리를 정적으로 서빙한다.
 *
 * 포트 8095 고정. 의존성 없음 (node http).
 * - / → dev-host.html 로 리다이렉트
 * - /dev-host.html → outDir/dev-host.html
 * - /pos/** → outDir/pos/** (SPA fallback: outDir/pos/index.html)
 * - /cd/**  → outDir/cd/**  (SPA fallback: outDir/cd/index.html)
 * - /bridge.js, /server.mjs → outDir/<file>
 * - /admin/**, /customer-display/**, /store/**, /auth/** → 가짜 서버
 *
 * 환경변수:
 *   SIM_OUT   outDir 기본: ~/curiocity-live/sim-out/meros-pos-cd
 *   SIM_PORT  기본: 8095
 */

import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import { createServer as createFakeServer } from '../server/core.js';
import { createClock } from '../server/clock.js';
import { routes as posRoutes } from '../../apps/meros-pos-cd/server/pos/index.js';
import { cdRoutes } from '../../apps/meros-pos-cd/server/cd/routes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../../..');
const HOME = process.env.HOME ?? process.env.USERPROFILE ?? '';

const PORT = process.env.SIM_PORT ? parseInt(process.env.SIM_PORT) : 8095;
const HOST = process.env.SIM_HOST ?? '127.0.0.1';
const OUT_DIR = process.env.SIM_OUT
  ? path.resolve(process.env.SIM_OUT)
  : path.resolve(HOME, 'curiocity-live/sim-out/meros-pos-cd');
const INBOX_DIR = process.env.SIM_INBOX
  ? path.resolve(process.env.SIM_INBOX)
  : path.resolve(HOME, 'curiocity-live/sim-inbox');
const ADAPTER_DIR = path.resolve(REPO_ROOT, 'sim/apps/meros-pos-cd');

if (!fs.existsSync(OUT_DIR)) {
  console.error(`[serve] 출력 디렉토리 없음: ${OUT_DIR}`);
  console.error('[serve] 먼저 실행: node sim/core/build/assemble.mjs apps/meros-pos-cd');
  process.exit(1);
}
fs.mkdirSync(INBOX_DIR, { recursive: true });
fs.mkdirSync(path.join(INBOX_DIR, 'approvals'), { recursive: true });

// ── 가짜 서버 ────────────────────────────────────────────────────────────────
const seedPath = path.resolve(REPO_ROOT, 'sim/apps/meros-pos-cd/seed/default.json');
const seedData = JSON.parse(fs.readFileSync(seedPath, 'utf8'));
const clock = createClock();
const BASE_ROUTES = { ...posRoutes, ...cdRoutes };

// M0-1130-AI: 설계심 propVer 전환 시 overlay 를 얹은 서버로 교체.
//   store 는 다시 생성하지 않고 state 를 보존 (key 1 ↔ 0 토글이 거래 흐름을 깨지 않도록).
let fakeServer = createFakeServer({ seed: seedData, clock, routes: BASE_ROUTES });
let activePropId = null;

async function loadProposalOverlay(propId) {
  if (!propId) return null;
  const overlayPath = path.join(
    ADAPTER_DIR,
    'proposals',
    propId,
    'server',
    'routes-overlay.js',
  );
  if (!fs.existsSync(overlayPath)) {
    console.warn(`[serve][overlay] not found: ${overlayPath}`);
    return null;
  }
  // Cache-busting so repeat switches pick up edits during dev.
  const url = pathToFileURL(overlayPath).href + '?t=' + Date.now();
  const mod = await import(url);
  if (typeof mod.assembleRoutes === 'function') {
    return mod.assembleRoutes({ basePosRoutes: posRoutes, baseCdRoutes: cdRoutes });
  }
  return { ...BASE_ROUTES, ...(mod.posRoutesProposal ?? {}), ...(mod.cdRoutesProposal ?? {}) };
}

async function switchServer(nextPropId) {
  const nextRoutes = nextPropId
    ? (await loadProposalOverlay(nextPropId)) ?? BASE_ROUTES
    : BASE_ROUTES;
  const prevState = fakeServer.getState();
  fakeServer = createFakeServer({ seed: prevState, clock, routes: nextRoutes });
  activePropId = nextPropId ?? null;
  console.log(`[serve] routes switched → propId=${activePropId ?? '(base)'}`);
}

await fakeServer.handle('POST', '/admin/register-sessions', {
  body: { stock_location_id: 'sloc_01', opening_float: 0 },
});
console.log('[serve] 가짜 서버 초기화 완료');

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

function serveFile(res, filePath) {
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) return false;
  const ext = path.extname(filePath).toLowerCase();
  const ct = MIME[ext] ?? 'application/octet-stream';
  res.writeHead(200, { 'Content-Type': ct, 'Access-Control-Allow-Origin': '*' });
  fs.createReadStream(filePath).pipe(res);
  return true;
}

async function readBody(req) {
  return new Promise((resolve) => {
    const chunks = [];
    req.on('data', c => chunks.push(c));
    req.on('end', () => {
      const str = Buffer.concat(chunks).toString('utf8');
      if (!str) return resolve(null);
      try { resolve(JSON.parse(str)); } catch { resolve(str); }
    });
  });
}

function safeReadJson(fp) {
  if (!fs.existsSync(fp)) return null;
  try { return JSON.parse(fs.readFileSync(fp, 'utf8')); } catch { return null; }
}

// outDir 밖으로 벗어나지 않는 경로인지 확인
function safeJoin(baseDir, relPath) {
  const full = path.resolve(baseDir, '.' + relPath);
  if (!full.startsWith(baseDir + path.sep) && full !== baseDir) return null;
  return full;
}

// ── HTTP ─────────────────────────────────────────────────────────────────────
const server = http.createServer(async (req, res) => {
  const rawUrl = req.url ?? '/';
  const [urlPath, qs] = rawUrl.split('?');
  const query = {};
  if (qs) for (const p of qs.split('&')) {
    const eq = p.indexOf('=');
    if (eq >= 0) query[decodeURIComponent(p.slice(0, eq))] = decodeURIComponent(p.slice(eq + 1));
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

  // 가짜 인증
  if (urlPath === '/auth/user/emailpass' || urlPath === '/admin/auth' || urlPath.startsWith('/auth/')) {
    const fakeToken = 'sim_bearer_token_placeholder';
    res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify({ token: fakeToken, access_token: fakeToken }));
    return;
  }
  if (urlPath === '/admin/users/me') {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify({ user: { id: 'user_01', email: 'demo@meros.id', first_name: 'Demo', last_name: 'Cashier' } }));
    return;
  }

  // ── 셸 전용 API ──────────────────────────────────────────────────────────
  // GET /sim-config.json → adapter config + names + proposals + paths(26 featured)
  if (method === 'GET' && (urlPath === '/sim-config.json' || urlPath === '/sim/config')) {
    const cfg = safeReadJson(path.join(ADAPTER_DIR, 'sim.config.json'));
    const namesPos = safeReadJson(path.join(ADAPTER_DIR, 'names/pos.json')) ?? {};
    const namesCd = safeReadJson(path.join(ADAPTER_DIR, 'names/cd.json')) ?? {};
    const pathsRaw = safeReadJson(path.join(ADAPTER_DIR, 'model/paths.json')) ?? null;
    const paths = Array.isArray(pathsRaw?.paths)
      ? pathsRaw.paths.slice(0, 25).map((p, i) => ({
          id: p.id ?? ('P-' + String(i + 1).padStart(2, '0')),
          title: p.title ?? p.name ?? ('경로 ' + (i + 1)),
          status: p.status ?? '미확인',
          // M0-1130-AJ REQ 4: 상단 경로 popover 가 "걸은 칸" 을 굵게 표시하기 위해 cells 도 내려 보냄.
          cells: Array.isArray(p.cells) ? p.cells : [],
          events: Array.isArray(p.events) ? p.events : [],
        }))
      : null;
    const proposalsDir = path.join(ADAPTER_DIR, 'proposals');
    const rawProposals = [];
    if (fs.existsSync(proposalsDir)) {
      for (const f of fs.readdirSync(proposalsDir).filter(x => x.endsWith('.json')).sort()) {
        const data = safeReadJson(path.join(proposalsDir, f));
        if (!data) continue;
        // M0-1130-AH G4: builds 가 있고 실제 빌드가 존재할 때만 전환 가능.
        const id = data.id ?? f.replace(/\.json$/, '');
        let builds = data.builds ?? null;
        if (builds) {
          const posOk = fs.existsSync(path.join(OUT_DIR, 'proposals', id, 'pos', 'index.html'));
          const cdOk  = fs.existsSync(path.join(OUT_DIR, 'proposals', id, 'cd',  'index.html'));
          if (!posOk || !cdOk) builds = null;
        }
        rawProposals.push({ id, name: data.name ?? f, note: data.note ?? '', builds, data });
      }
    }
    // M0-1130-AI: 키 1·2·3 이 항상 "탑재된(=builds 가 실존하는) 제안" 을 가리키도록 정렬.
    //   builds 가 있는 제안을 앞으로 (파일명 사전순 유지), 없는 제안은 뒤로.
    const proposals = [
      ...rawProposals.filter(p => !!p.builds),
      ...rawProposals.filter(p => !p.builds),
    ];
    res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify({ config: cfg, names: { pos: namesPos, cd: namesCd }, paths, proposals }));
    return;
  }
  // POST /sim/inbox → 말풍선+선택+trace 저장
  if (method === 'POST' && urlPath === '/sim/inbox') {
    const body = await readBody(req);
    const iso = new Date().toISOString().replace(/[:.]/g, '-');
    const fp = path.join(INBOX_DIR, iso + '.json');
    fs.writeFileSync(fp, JSON.stringify(body ?? {}, null, 2));
    res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify({ ok: true, file: fp }));
    return;
  }
  // POST /sim/approvals → 어떤 버전·경로·trace 를 승인했는지
  if (method === 'POST' && urlPath === '/sim/approvals') {
    const body = await readBody(req);
    const iso = new Date().toISOString().replace(/[:.]/g, '-');
    const fp = path.join(INBOX_DIR, 'approvals', iso + '.json');
    fs.writeFileSync(fp, JSON.stringify(body ?? {}, null, 2));
    res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify({ ok: true, file: fp }));
    return;
  }
  // POST /sim/path-status → path-status.json (누적 overwrite)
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
  // GET /sim/server-state → 현재 가짜 서버 state 스냅샷
  if (urlPath === '/sim/server-state') {
    if (method === 'GET') {
      const s = fakeServer.getState ? fakeServer.getState() : null;
      res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
      res.end(JSON.stringify(s));
      return;
    }
    if (method === 'POST') {
      const body = await readBody(req);
      if (fakeServer.setState && body && body.state) fakeServer.setState(body.state);
      res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
      res.end(JSON.stringify({ ok: true }));
      return;
    }
  }
  // M0-1130-AI: 설계심 propVer 전환 → 가짜 서버 라우트 swap.
  //   POST /sim/prop-version  { propId: string | null }  — null|"" 이면 base 로 복귀.
  if (method === 'POST' && urlPath === '/sim/prop-version') {
    const body = await readBody(req);
    const nextId = body && typeof body.propId === 'string' && body.propId.length > 0 ? body.propId : null;
    try {
      await switchServer(nextId);
      res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
      res.end(JSON.stringify({ ok: true, propId: activePropId }));
    } catch (e) {
      res.writeHead(500, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
      res.end(JSON.stringify({ ok: false, error: e?.message ?? String(e) }));
    }
    return;
  }
  // M0-1130-AI: 시계 빨리 감기 — 설계심 버튼 전용. body: { ms: number }
  if (urlPath === '/sim/clock') {
    if (method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
      res.end(JSON.stringify({ now: clock.now().toISOString(), propId: activePropId }));
      return;
    }
    if (method === 'POST') {
      const body = await readBody(req);
      const ms = Number(body?.ms ?? 0);
      if (Number.isFinite(ms) && ms >= 0) clock.advance(ms);
      res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
      res.end(JSON.stringify({ ok: true, now: clock.now().toISOString(), advancedMs: ms }));
      return;
    }
  }

  // 가짜 API 라우팅 — prefix + 경계(/ or ? or end) 로 매칭해 /customer-display-web 등 정적 경로 오탐 방지
  const isFakeApi = ['/admin', '/customer-display', '/store'].some(p =>
    urlPath === p || urlPath.startsWith(p + '/') || urlPath.startsWith(p + '?')
  );
  if (isFakeApi) {
    const body = await readBody(req);
    const result = await fakeServer.handle(method, urlPath + (qs ? '?' + qs : ''), {
      body,
      headers: Object.fromEntries(Object.entries(req.headers).map(([k, v]) => [k, String(v)])),
      query,
    });
    res.writeHead(result.status, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify(result.body ?? null));
    return;
  }

  // 루트 → 셸(설계심)
  if (urlPath === '/' || urlPath === '') {
    if (serveFile(res, path.join(OUT_DIR, 'shell', 'index.html'))) return;
  }
  // 셸 자산
  if (urlPath.startsWith('/shell/') || urlPath === '/shell') {
    const sub = urlPath.replace(/^\/shell/, '') || '/index.html';
    const f = safeJoin(path.join(OUT_DIR, 'shell'), sub);
    if (f && serveFile(res, f)) return;
  }
  // app.js 가 import 될 때(루트 상대) — / app.js 직접 조회
  if (urlPath === '/app.js') {
    if (serveFile(res, path.join(OUT_DIR, 'shell', 'app.js'))) return;
  }

  // 호환 alias: dev-server.mjs 경로 → sim-out 경로
  //   /pos-app.html             → pos/index.html
  //   /customer-display-web/**  → cd/**
  //   /_expo/**, /assets/**, /favicon.ico → pos/<same>
  if (urlPath === '/pos-app.html') {
    if (serveFile(res, path.join(OUT_DIR, 'pos', 'index.html'))) return;
  }
  if (urlPath.startsWith('/customer-display-web/') || urlPath === '/customer-display-web') {
    // M0-1130-AH G2: CD index.html 자산은 `/customer-display-web/cd/...` 로 참조한다.
    // `/^\/customer-display-web/` 만 지우면 `/cd/_expo/...` 가 남아 OUT_DIR/cd/cd/_expo/... (없음)
    // → fallback 으로 cd/index.html 을 JS 요청에도 반환 → "Unexpected token '<'".
    // `(/\/cd)?` 까지 지워서 OUT_DIR/cd/_expo/... 로 정확히 매칭한다.
    const sub = urlPath.replace(/^\/customer-display-web(\/cd)?/, '') || '/index.html';
    const f = safeJoin(path.join(OUT_DIR, 'cd'), sub);
    if (f && serveFile(res, f)) return;
    // SPA fallback: 확장자 없는 (HTML) 요청만 index.html 로. JS/CSS 요청은 404.
    const hasExt = /\.[a-zA-Z0-9]+$/.test(sub);
    if (!hasExt) {
      if (serveFile(res, path.join(OUT_DIR, 'cd', 'index.html'))) return;
    }
  }
  if (urlPath.startsWith('/_expo/') || urlPath.startsWith('/assets/') || urlPath === '/favicon.ico') {
    const f = safeJoin(path.join(OUT_DIR, 'pos'), urlPath);
    if (f && serveFile(res, f)) return;
  }

  // 정적: outDir 안 그대로
  const direct = safeJoin(OUT_DIR, urlPath);
  if (direct && serveFile(res, direct)) return;

  // SPA fallback (앱별)
  if (urlPath.startsWith('/pos/')) {
    const idx = path.join(OUT_DIR, 'pos', 'index.html');
    if (serveFile(res, idx)) return;
  }
  if (urlPath.startsWith('/cd/')) {
    const idx = path.join(OUT_DIR, 'cd', 'index.html');
    if (serveFile(res, idx)) return;
  }
  // M0-1130-AH G4: 제안 빌드 SPA fallback — /proposals/<id>/{pos,cd}/<spa route>
  const propMatch = urlPath.match(/^\/proposals\/([^/]+)\/(pos|cd)(?:\/|$)/);
  if (propMatch) {
    const hasExt = /\.[a-zA-Z0-9]+$/.test(urlPath);
    if (!hasExt) {
      const idx = path.join(OUT_DIR, 'proposals', propMatch[1], propMatch[2], 'index.html');
      if (serveFile(res, idx)) return;
    }
  }

  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('Not found: ' + urlPath);
});

server.listen(PORT, HOST, () => {
  console.log(`[serve] shell: http://${HOST}:${PORT}/`);
  console.log(`[serve] dev-host: http://${HOST}:${PORT}/dev-host.html`);
  console.log(`[serve] inbox: ${INBOX_DIR}`);
  console.log(`[serve] outDir: ${OUT_DIR}`);
});

process.on('SIGTERM', () => server.close(() => process.exit(0)));
process.on('SIGINT',  () => server.close(() => process.exit(0)));
