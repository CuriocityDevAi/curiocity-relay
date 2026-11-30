#!/usr/bin/env node
/**
 * dev-server.mjs  —  POS·CD 통합 개발 서버 (Playwright 테스트용)
 * 포트: 8094
 *
 * 경로:
 *   /                        → dev-host.html
 *   /_expo/**                → POS dist (Expo web export, 절대 경로 그대로)
 *   /assets/**               → POS assets
 *   /favicon.ico             → POS favicon
 *   /customer-display-web/** → CD dist (CD app 기본 baseUrl)
 *   /admin/**                → 가짜 서버 (POS API)
 *   /customer-display/**     → 가짜 서버 (CD API)
 *   /auth/**                 → 가짜 서버 (인증 API)
 *   /store/**                → 가짜 서버 (스토어 API)
 *   /dev-host.html           → dev-host.html
 */

import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createFakeServer } from '../../../core/server/core.js';
import { createClock } from '../../../core/server/clock.js';
import { routes as posRoutes } from '../server/pos/index.js';
import { cdRoutes } from '../server/cd/routes.js';
const seedData = JSON.parse(fs.readFileSync(new URL('../seed/default.json', import.meta.url), 'utf8'));

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.SIM_PORT ? parseInt(process.env.SIM_PORT) : 8094;
const HOME = process.env.HOME ?? '';

const POS_DIST = process.env.SIM_POS_DIST ?? path.resolve(HOME, 'curiocity-live/M1-1130-S/dist');
const CD_DIST  = process.env.SIM_CD_DIST  ?? path.resolve(HOME, 'curiocity-live/G-S1-1130N/apps/customer-display/dist');
const BUILD_DIR = __dirname;

// ── 가짜 서버 초기화 ──────────────────────────────────────────────────────────
const clock = createClock();
const allRoutes = { ...posRoutes, ...cdRoutes };
const fakeServer = createFakeServer({ seed: seedData, clock, routes: allRoutes });

// 세션 자동 시작
await fakeServer.handle('POST', '/admin/register-sessions', {
  body: { stock_location_id: 'sloc_01', opening_float: 0 },
});
console.log('[dev-server] 가짜 서버 초기화 완료');

// ── MIME 타입 ─────────────────────────────────────────────────────────────────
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
  res.writeHead(200, { 'Content-Type': ct });
  fs.createReadStream(filePath).pipe(res);
  return true;
}

// ── 본문 읽기 헬퍼 ────────────────────────────────────────────────────────────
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

// ── HTTP 서버 ─────────────────────────────────────────────────────────────────
const server = http.createServer(async (req, res) => {
  const rawUrl = req.url ?? '/';
  const [urlPath, qs] = rawUrl.split('?');
  const query = {};
  if (qs) for (const p of qs.split('&')) {
    const eq = p.indexOf('=');
    if (eq >= 0) query[decodeURIComponent(p.slice(0, eq))] = decodeURIComponent(p.slice(eq + 1));
  }
  const method = req.method?.toUpperCase() ?? 'GET';

  // OPTIONS 프리플라이트
  if (method === 'OPTIONS') {
    res.writeHead(204, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST,PATCH,DELETE,OPTIONS', 'Access-Control-Allow-Headers': '*' });
    res.end();
    return;
  }

  // 인증 엔드포인트 (가짜 — 항상 성공)
  if (urlPath === '/auth/user/emailpass' || urlPath === '/admin/auth' || urlPath.startsWith('/auth/')) {
    const fakeToken = 'sim_bearer_token_placeholder';
    res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify({ token: fakeToken, access_token: fakeToken }));
    return;
  }

  // /admin/users/me (Medusa v2 me endpoint)
  if (urlPath === '/admin/users/me') {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify({ user: { id: 'user_01', email: 'demo@meros.id', first_name: 'Demo', last_name: 'Cashier' } }));
    return;
  }

  const isFakeApi = ['/admin', '/customer-display', '/store'].some(p => urlPath.startsWith(p));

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

  // dev-host.html
  if (urlPath === '/' || urlPath === '/dev-host.html') {
    // dev-host.html 에 POS·CD URL 주입
    const devHostPath = path.resolve(__dirname, '../../../core/build/dev-host.html');
    if (fs.existsSync(devHostPath)) {
      let html = fs.readFileSync(devHostPath, 'utf8');
      // BASE 경로 보정: dev-host 에서 POS·CD URL 을 절대 URL 로 주입
      html = html.replace(
        "const BASE = window.location.pathname.replace(/\\/[^/]*$/, '');",
        "const BASE = '';"
      );
      html = html.replace(
        "const POS_URL = BASE + '/pos/index.html';",
        "const POS_URL = '/pos-app.html';"
      );
      html = html.replace(
        "const CD_URL  = BASE + '/cd/index.html';",
        "const CD_URL  = '/customer-display-web/';"
      );
      res.writeHead(200, { 'Content-Type': 'text/html;charset=utf-8' });
      res.end(html);
      return;
    }
  }

  // POS: /pos-app.html → POS index.html
  if (urlPath === '/pos-app.html') {
    if (serveFile(res, path.join(POS_DIST, 'index.html'))) return;
  }

  // POS static files: /_expo/**, /assets/**, /favicon.ico
  if (urlPath.startsWith('/_expo/') || urlPath.startsWith('/assets/') || urlPath === '/favicon.ico') {
    if (serveFile(res, path.join(POS_DIST, urlPath))) return;
  }

  // CD static files: /customer-display-web/**
  if (urlPath.startsWith('/customer-display-web/') || urlPath === '/customer-display-web') {
    const cdPath = urlPath.replace(/^\/customer-display-web/, '') || '/index.html';
    if (serveFile(res, path.join(CD_DIST, cdPath))) return;
    // fallback: CD SPA index.html
    if (serveFile(res, path.join(CD_DIST, 'index.html'))) return;
  }

  // bridge.js
  if (urlPath === '/bridge.js') {
    const bridgePath = path.resolve(HOME, 'curiocity-live/M1-1130-X/bridge.js');
    if (serveFile(res, bridgePath)) return;
  }

  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('Not found: ' + urlPath);
});

server.listen(PORT, () => {
  console.log(`[dev-server] http://localhost:${PORT}/`);
  console.log(`[dev-server] POS: http://localhost:${PORT}/pos-app.html`);
  console.log(`[dev-server] CD:  http://localhost:${PORT}/customer-display-web/`);
  console.log(`[dev-server] dev-host: http://localhost:${PORT}/dev-host.html`);
});

// 종료 시그널 처리
process.on('SIGTERM', () => server.close(() => process.exit(0)));
process.on('SIGINT',  () => server.close(() => process.exit(0)));
