#!/usr/bin/env node
/**
 * sim/core/build/serve.mjs — assemble.mjs 출력 디렉토리를 정적으로 서빙한다.
 *
 * R-α2 · M3-1201-G: 가짜 서버(sim/apps/meros-pos-cd/server/**) 제거. 모든
 * /admin · /customer-display · /store · /auth 요청은 observer/http-proxy.mjs
 * 로 진짜 storeport (scripts/sim-boot-storeport.sh 로 띄운 commerce-core,
 * 기본 127.0.0.1:8093) 에 그대로 넘긴다.
 *
 * 포트 8095 고정. 의존성 없음 (node http).
 * - / → dev-host.html 로 리다이렉트
 * - /dev-host.html → outDir/dev-host.html
 * - /pos/** → outDir/pos/** (SPA fallback: outDir/pos/index.html)
 * - /cd/**  → outDir/cd/**  (SPA fallback: outDir/cd/index.html)
 * - /bridge.js, /server.mjs → outDir/<file>
 * - /admin/**, /customer-display/**, /store/**, /auth/** → http-proxy → storeport
 *
 * 환경변수:
 *   SIM_OUT                 outDir 기본: ~/curiocity-live/sim-out/meros-pos-cd
 *   SIM_PORT                설계심 셸 포트 기본: 8095
 *   SIM_STOREPORT_HOST      진짜 백엔드 host 기본: 127.0.0.1
 *   SIM_STOREPORT_PORT      진짜 백엔드 port 기본: 8093
 *   SIM_ADMIN_TOKEN_FILE    admin JWT 사이드카 경로 (M3-1201-H).
 *                           기본: ~/.hub-runner/sim-boot/p<storeport_port>-admin.json
 *                           없으면 /admin/__sim/* 는 401 로 뜬다.
 */

import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createHttpProxy } from '../observer/http-proxy.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../../..');
const HOME = process.env.HOME ?? process.env.USERPROFILE ?? '';

const PORT = process.env.SIM_PORT ? parseInt(process.env.SIM_PORT) : 8095;
const HOST = process.env.SIM_HOST ?? '127.0.0.1';
const STOREPORT_HOST = process.env.SIM_STOREPORT_HOST ?? '127.0.0.1';
const STOREPORT_PORT = process.env.SIM_STOREPORT_PORT ? parseInt(process.env.SIM_STOREPORT_PORT) : 8093;
const ADMIN_TOKEN_FILE = process.env.SIM_ADMIN_TOKEN_FILE
  ?? path.resolve(process.env.HOME ?? '', `.hub-runner/sim-boot/p${STOREPORT_PORT}-admin.json`);
// M3-1201-I: 부트스트랩 사이드카 (sim-boot-storeport.sh 가 발급).
//   매니페스트 bootstrap 블록(sim/apps/meros-pos-cd/manifest.yaml) 의 선언을
//   이 파일로 채워 POS·CD iframe HTML 에 사전 주입한다.
const BOOTSTRAP_FILE = process.env.SIM_BOOTSTRAP_FILE
  ?? path.resolve(process.env.HOME ?? '', `.hub-runner/sim-boot/p${STOREPORT_PORT}-bootstrap.json`);
const OUT_DIR = process.env.SIM_OUT
  ? path.resolve(process.env.SIM_OUT)
  : path.resolve(HOME, 'curiocity-live/sim-out/meros-pos-cd');
const INBOX_DIR = process.env.SIM_INBOX
  ? path.resolve(process.env.SIM_INBOX)
  : path.resolve(HOME, 'curiocity-live/sim-inbox');

if (!fs.existsSync(OUT_DIR)) {
  console.error(`[serve] 출력 디렉토리 없음: ${OUT_DIR}`);
  console.error('[serve] 먼저 실행: node sim/core/build/assemble.mjs apps/meros-pos-cd');
  process.exit(1);
}
fs.mkdirSync(INBOX_DIR, { recursive: true });
fs.mkdirSync(path.join(INBOX_DIR, 'approvals'), { recursive: true });
fs.mkdirSync(path.join(INBOX_DIR, 'observer'), { recursive: true });

// ── 관찰 훅 (R-α4 가 규칙 실행 담당 · 여기선 jsonl 기록까지) ────────────────
const OBS_LOG = path.join(INBOX_DIR, 'observer', 'http-proxy.jsonl');
function recordProxy(entry) {
  const line = JSON.stringify({ at: new Date().toISOString(), ...entry });
  try { fs.appendFileSync(OBS_LOG, line + '\n'); } catch { /* 기록 실패는 무시 */ }
}

// ── 진짜 storeport 로 가는 프록시 ────────────────────────────────────────────
const proxy = createHttpProxy({
  forwardTo: `${STOREPORT_HOST}:${STOREPORT_PORT}`,
  adminTokenFile: ADMIN_TOKEN_FILE,
  onRecord: recordProxy,
});
console.log(`[serve] proxy → http://${STOREPORT_HOST}:${STOREPORT_PORT}`);
console.log(`[serve] admin-token-file: ${ADMIN_TOKEN_FILE}${fs.existsSync(ADMIN_TOKEN_FILE) ? '' : ' (missing — /admin/* 는 401)'}`);
console.log(`[serve] bootstrap-file:   ${BOOTSTRAP_FILE}${fs.existsSync(BOOTSTRAP_FILE) ? '' : ' (missing — POS 로그인 화면·CD 페어링 화면으로 뜸)'}`);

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

// M3-1201-I: iframe index.html 을 응답할 때 부트스트랩 사이드카를 읽어
// localStorage 사전 주입 스크립트를 <head> 앞쪽에 삽입한다. 매니페스트의
// bootstrap 블록(sim/apps/meros-pos-cd/manifest.yaml) 선언이 원장이지만,
// 스키마 v0.2 에 해당 필드가 아직 없어 파서를 따로 두지 않는다. 키 매핑은
// 아래 BOOTSTRAP_LANES 가 그 블록의 사본 — 매니페스트가 바뀌면 이 상수도 바꿔야 한다.
// 사이드카가 없으면 삽입을 생략한다(M0-1201-K 처럼 번들에 가짜 토큰이 남지 않음).
const BOOTSTRAP_LANES = {
  pos: {
    prefix: 'meros.secureStorage.v1.',
    keys: {
      apiKey: 'admin.token',
      userEmail: 'admin.email',
      medusaUrl: '__literal:https://api.meros.id',
      sales_channel_id: 'seed.sales_channel_id',
      stock_location_id: 'seed.stock_location_id',
      region_id: 'seed.region_id',
      register_session_id: 'seed.register_session_id',
    },
  },
  cd: {
    prefix: '',
    keys: {
      cd_device_token: 'cd.device_token',
    },
  },
};

function pickPath(obj, dotted) {
  return dotted.split('.').reduce((o, k) => (o && typeof o === 'object' ? o[k] : undefined), obj);
}

function buildBootstrapScript(laneId) {
  const spec = BOOTSTRAP_LANES[laneId];
  if (!spec) return null;
  const data = safeReadJson(BOOTSTRAP_FILE);
  if (!data) return null; // 사이드카 없음 → 주입 생략(앱이 평소대로 로그인·페어링 화면으로 간다)
  const entries = [];
  for (const [key, ref] of Object.entries(spec.keys)) {
    const value = ref.startsWith('__literal:') ? ref.slice(10) : pickPath(data, ref);
    if (value == null || value === '') continue;
    entries.push([spec.prefix + key, String(value)]);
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

function serveLaneIndex(res, filePath, laneId) {
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) return false;
  const inject = buildBootstrapScript(laneId);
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

const ADAPTER_DIR = path.resolve(REPO_ROOT, 'sim/apps/meros-pos-cd');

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

  // ── 셸 전용 API (프록시 대상 아님) ──────────────────────────────────────
  // GET /sim-config.json → adapter config + names + proposals + paths(25 featured)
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
  // POST /sim/approvals
  if (method === 'POST' && urlPath === '/sim/approvals') {
    const body = await readBody(req);
    const iso = new Date().toISOString().replace(/[:.]/g, '-');
    const fp = path.join(INBOX_DIR, 'approvals', iso + '.json');
    fs.writeFileSync(fp, JSON.stringify(body ?? {}, null, 2));
    res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify({ ok: true, file: fp }));
    return;
  }
  // POST /sim/path-status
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
  // 가짜 서버 state 조회/덮어쓰기 — 진짜 storeport 는 /admin/__sim/* 로 대체.
  // 과거 호환: 410 Gone 을 돌려 셸이 안전하게 폴백할 수 있게 한다.
  if (urlPath === '/sim/server-state') {
    res.writeHead(410, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify({ error: 'gone', note: 'fake server removed — R-α2. storeport 시계·상태는 /admin/__sim/* 에서 조회.' }));
    return;
  }
  // 제안 라우트 overlay 는 가짜 서버 전용. 진짜 storeport 로는 제안=브랜치(R-STRP-5) 가 처리.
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
  // 시계: 진짜 storeport 의 /admin/sim-clock 으로 위임.
  //   GET  /sim/clock          → GET  /admin/sim-clock
  //   POST /sim/clock {ms}     → POST /admin/sim-clock {action:"advance", ms}
  //   POST /sim/clock {reset}  → POST /admin/sim-clock {action:"reset"}
  //   M3-1201-I · PR #521: Medusa 라우트 자동 발견이 `__` 접두 폴더를 제외한다.
  //   기존 `/admin/__sim/clock` 은 등록 자체가 안 돼 proxy 가 404 를 받았음.
  //   폴더를 `sim-clock` 으로 바꿔 라우트가 실제로 뜨게 됨.
  if (urlPath === '/sim/clock') {
    if (method === 'GET') {
      await proxy.forward({ method: 'GET', path: '/admin/sim-clock', query: {}, headers: req.headers, body: null, res });
      return;
    }
    if (method === 'POST') {
      const body = await readBody(req);
      const payload = body && typeof body === 'object' && body.reset === true
        ? { action: 'reset' }
        : { action: 'advance', ms: Number((body && body.ms) ?? 0) };
      await proxy.forward({ method: 'POST', path: '/admin/sim-clock', query: {}, headers: req.headers, body: payload, res });
      return;
    }
  }

  // ── storeport 로 프록시: /admin · /customer-display · /store · /auth ──
  const isForwarded = ['/admin', '/customer-display', '/store', '/auth'].some(p =>
    urlPath === p || urlPath.startsWith(p + '/') || urlPath.startsWith(p + '?')
  );
  if (isForwarded) {
    const body = await readBody(req);
    await proxy.forward({ method, path: urlPath, query, headers: req.headers, body, res });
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
  if (urlPath === '/app.js') {
    if (serveFile(res, path.join(OUT_DIR, 'shell', 'app.js'))) return;
  }

  // 호환 alias
  if (urlPath === '/pos-app.html') {
    if (serveLaneIndex(res, path.join(OUT_DIR, 'pos', 'index.html'), 'pos')) return;
  }
  if (urlPath.startsWith('/customer-display-web/') || urlPath === '/customer-display-web') {
    const sub = urlPath.replace(/^\/customer-display-web(\/cd)?/, '') || '/index.html';
    const f = safeJoin(path.join(OUT_DIR, 'cd'), sub);
    if (f) {
      // index.html 은 부트스트랩 삽입, 자산은 그대로.
      if (f.endsWith('/index.html')) {
        if (serveLaneIndex(res, f, 'cd')) return;
      } else if (serveFile(res, f)) return;
    }
    const hasExt = /\.[a-zA-Z0-9]+$/.test(sub);
    if (!hasExt) {
      if (serveLaneIndex(res, path.join(OUT_DIR, 'cd', 'index.html'), 'cd')) return;
    }
  }
  if (urlPath.startsWith('/_expo/') || urlPath.startsWith('/assets/') || urlPath === '/favicon.ico') {
    const f = safeJoin(path.join(OUT_DIR, 'pos'), urlPath);
    if (f && serveFile(res, f)) return;
  }

  const direct = safeJoin(OUT_DIR, urlPath);
  if (direct) {
    // lane 의 index.html 로 직접 경로가 떨어진 경우 부트스트랩 삽입.
    if (direct === path.join(OUT_DIR, 'pos', 'index.html')) {
      if (serveLaneIndex(res, direct, 'pos')) return;
    } else if (direct === path.join(OUT_DIR, 'cd', 'index.html')) {
      if (serveLaneIndex(res, direct, 'cd')) return;
    } else if (serveFile(res, direct)) return;
  }

  if (urlPath.startsWith('/pos/')) {
    const idx = path.join(OUT_DIR, 'pos', 'index.html');
    if (serveLaneIndex(res, idx, 'pos')) return;
  }
  if (urlPath.startsWith('/cd/')) {
    const idx = path.join(OUT_DIR, 'cd', 'index.html');
    if (serveLaneIndex(res, idx, 'cd')) return;
  }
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
  console.log(`[serve] observer log: ${OBS_LOG}`);
});

process.on('SIGTERM', () => server.close(() => process.exit(0)));
process.on('SIGINT',  () => server.close(() => process.exit(0)));
