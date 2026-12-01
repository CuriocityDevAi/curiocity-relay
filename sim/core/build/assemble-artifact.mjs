#!/usr/bin/env node
/**
 * sim/core/build/assemble-artifact.mjs
 * 서버 없이 브라우저만으로 도는 정적 번들을 만든다 (claude.ai 아티팩트 업로드용).
 *
 * 사용법:
 *   node sim/core/build/assemble-artifact.mjs apps/meros-pos-cd
 *
 * 환경변수:
 *   SIM_POS_DIST / SIM_CD_DIST  각 앱 dist 경로 (기본값 = assemble.mjs 와 동일)
 *   SIM_ART_OUT                 출력 경로 (기본: ~/curiocity-live/sim-artifact/<adapter_id>)
 *
 * 특징 (M0-1130-AE):
 * - 모든 경로를 **상대 경로** 로 재작성 (아티팩트는 하위 경로에서 열림)
 * - 가짜 서버가 **브라우저 안**에서 돈다 (in-page fetch 가로채기 + postMessage 라우팅)
 *   선택 근거 3줄:
 *     1) 서비스 워커는 claude.ai 아티팩트 sandboxing 상 등록 가능성이 불확실 — 호환 리스크.
 *     2) in-page bridge 는 dev-host.html 로 이미 검증된 패턴 — 재사용으로 신규 코드 최소화.
 *     3) api.meros.id 외부 호출 0 유지 — bridge 가 모든 /admin/* /customer-display/* /store/* /auth/* 를 가로챔.
 * - localStorage 저장 어댑터 (try/catch)
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../../..');
const HOME = process.env.HOME ?? process.env.USERPROFILE ?? '';

// ── 인수 파싱 ─────────────────────────────────────────────────────────────────
const args = process.argv.slice(2);
const adapterArg = args.find((a) => !a.startsWith('--')) ?? 'apps/meros-pos-cd';

const adapterCandidates = [
  path.resolve(REPO_ROOT, adapterArg),
  path.resolve(REPO_ROOT, 'sim', adapterArg),
];
const adapterDir = adapterCandidates.find((p) => fs.existsSync(p));
if (!adapterDir) {
  console.error(`[assemble-artifact] 어댑터 디렉토리 없음: ${adapterCandidates.join(' | ')}`);
  process.exit(1);
}

const configPath = path.join(adapterDir, 'sim.config.json');
const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
console.log(`[assemble-artifact] 어댑터: ${config.id} — ${config.title}`);

// ── 출력 ──────────────────────────────────────────────────────────────────────
const outDir = process.env.SIM_ART_OUT
  ? path.resolve(process.env.SIM_ART_OUT)
  : path.resolve(HOME, 'curiocity-live/sim-artifact', config.id);

if (outDir === adapterDir || outDir.startsWith(adapterDir + path.sep)) {
  console.error(`[assemble-artifact] 출력(${outDir}) 이 어댑터 소스와 겹침 — 중단`);
  process.exit(1);
}

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });
console.log(`[assemble-artifact] 출력: ${outDir}`);

// ── 도우미 ────────────────────────────────────────────────────────────────────
function copyDir(src, dest, { skip = () => false } = {}) {
  if (!fs.existsSync(src)) return false;
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (skip(s, entry)) continue;
    if (entry.isDirectory()) copyDir(s, d, { skip });
    else fs.copyFileSync(s, d);
  }
  return true;
}

function safeReadJson(fp) {
  if (!fs.existsSync(fp)) return null;
  try { return JSON.parse(fs.readFileSync(fp, 'utf8')); } catch { return null; }
}

/**
 * 앱 index.html 을 상대 경로로 재작성한다. base = 'pos' | 'cd'.
 * - /customer-display-web/cd/  → ''  (상대: index.html 과 같은 디렉토리)
 * - /customer-display-web/     → ''
 * - /pos/                       → ''
 * - /_expo/                     → '_expo/'
 * - /assets/                    → 'assets/'
 * - /favicon.ico                → 'favicon.ico'
 * 또 토큰 선주입 + 가짜 서버로 URL 재작성 + bridge.js 주입.
 */
function rewriteAppHtml(htmlPath, base, { bridgeHref = '../bridge.js' } = {}) {
  if (!fs.existsSync(htmlPath)) return;
  let html = fs.readFileSync(htmlPath, 'utf8');

  // 1) 알려진 절대 경로 접두어 제거/상대화 — 순서 중요 (긴 패턴 먼저)
  html = html.replace(/"\/customer-display-web\/cd\//g, '"');
  html = html.replace(/"\/customer-display-web\//g, '"');
  html = html.replace(/"\/pos\/_expo\//g, '"_expo/');
  html = html.replace(/"\/pos\/assets\//g, '"assets/');
  html = html.replace(/"\/pos\//g, '"');
  html = html.replace(/"\/cd\/_expo\//g, '"_expo/');
  html = html.replace(/"\/cd\//g, '"');
  html = html.replace(/"\/_expo\//g, '"_expo/');
  html = html.replace(/"\/assets\//g, '"assets/');
  html = html.replace(/"\/favicon\.ico/g, '"favicon.ico');

  // 2) <base href="./"> 없으면 삽입 — 상대 경로 해석 고정
  if (!/<base[^>]*href/i.test(html)) {
    html = html.replace(/<head([^>]*)>/i, '<head$1>\n  <base href="./">');
  }

  // 3) 기존 preload / bridge <script> 블록 제거 (assemble.mjs 가 심은 것)
  html = html.replace(
    /\s*<script>\s*\(function\(\)\{[\s\S]*?window\.__SIM_BASE__[\s\S]*?\}\)\(\);?\s*<\/script>\s*/g,
    '',
  );
  html = html.replace(/\s*<script[^>]*src=["'][^"']*bridge\.js[^"']*["'][^>]*><\/script>\s*/g, '');

  // 4) 아티팩트용 preload: 세션/토큰 + api.meros.id → 동일 오리진 재작성 + bridge
  const preload = `  <script>
  (function(){
    try {
      localStorage.setItem('medusa_auth_token', 'sim_bearer_token_placeholder');
      localStorage.setItem('meros.secureStorage.v1.apiKey', 'sim_bearer_token_placeholder');
      localStorage.setItem('meros.secureStorage.v1.userEmail', 'demo@meros.id');
      localStorage.setItem('meros.secureStorage.v1.medusaUrl', 'https://api.meros.id');
      localStorage.setItem('meros.secureStorage.v1.sales_channel_id', 'sc_01');
      localStorage.setItem('meros.secureStorage.v1.stock_location_id', 'sloc_01');
      localStorage.setItem('meros.secureStorage.v1.region_id', 'reg_01');
      localStorage.setItem('cd_device_token', 'sim-device-token-fixed');
    } catch (_) {}
    var REWRITE = ['api.meros.id','admin.meros.id','admin.meros.co.id','api.meros.co.id'];
    function rewrite(url) {
      try {
        if (typeof url !== 'string' || !/^https?:\\/\\//i.test(url)) return url;
        var u = new URL(url);
        if (REWRITE.indexOf(u.hostname) !== -1) return u.pathname + u.search + u.hash;
      } catch (_) {}
      return url;
    }
    var _fetch = window.fetch.bind(window);
    window.fetch = function (input, init) {
      try {
        if (typeof input === 'string') return _fetch(rewrite(input), init);
        if (input instanceof URL) {
          if (REWRITE.indexOf(input.hostname) !== -1) {
            return _fetch(input.pathname + input.search + input.hash, init);
          }
        } else if (input && typeof input.url === 'string') {
          var r = rewrite(input.url);
          if (r !== input.url) return _fetch(r, init);
        }
      } catch (_) {}
      return _fetch(input, init);
    };
    var _open = XMLHttpRequest.prototype.open;
    XMLHttpRequest.prototype.open = function (method, url) {
      var a = Array.prototype.slice.call(arguments);
      a[1] = rewrite(url);
      return _open.apply(this, a);
    };
  })();
  </script>
  <script src="${bridgeHref}" data-app="${base}" data-intercept="/admin/,/customer-display/,/store/,/auth/"></script>
`;
  html = html.replace(/<\/head>/i, preload + '</head>');
  fs.writeFileSync(htmlPath, html, 'utf8');
}

// ── 각 앱 dist 복사 ──────────────────────────────────────────────────────────
for (const app of config.apps) {
  const appId = app.id;
  let srcDist;
  if (appId === 'pos') {
    srcDist = process.env.SIM_POS_DIST
      ?? path.resolve(HOME, 'curiocity-live/M1-1130-S/dist');
  } else if (appId === 'cd') {
    srcDist = process.env.SIM_CD_DIST
      ?? path.resolve(HOME, 'curiocity-live/G-S1-1130N/apps/customer-display/dist');
  } else {
    srcDist = path.join(adapterDir, app.dist ?? appId);
  }

  const destDir = path.join(outDir, appId);
  console.log(`[assemble-artifact][${appId}] src: ${srcDist}`);

  if (!fs.existsSync(srcDist)) {
    console.warn(`[assemble-artifact][${appId}] dist 없음 — placeholder`);
    fs.mkdirSync(destDir, { recursive: true });
    fs.writeFileSync(path.join(destDir, 'index.html'),
      `<!DOCTYPE html><html><body><h1>dist missing</h1><p>${srcDist}</p></body></html>`);
    continue;
  }

  // 소스맵 제외 (크기 절감)
  copyDir(srcDist, destDir, {
    skip: (full, entry) => entry.isFile() && (entry.name.endsWith('.map') || entry.name === '.DS_Store'),
  });

  rewriteAppHtml(path.join(destDir, 'index.html'), appId);

  // Expo 런타임이 하드코딩된 "/_expo/" 로 chunk 를 동적 로드 → 하위 경로 호스팅
  // 환경에서 root 로 빠짐. chunk JS/CSS 안의 "/_expo/", "/assets/" 를 상대로 재작성.
  rewriteChunkAbsolutes(path.join(destDir, '_expo'));

  console.log(`[assemble-artifact][${appId}] 복사·재작성 완료`);
}

function rewriteChunkAbsolutes(expoDir) {
  if (!fs.existsSync(expoDir)) return;
  const stack = [expoDir];
  let touched = 0;
  let patched = 0;
  // Expo/Metro 의 buildUrlForBundle 은 chunk 로더가 사용하는 URL 을 scriptLocation(=현재
  // 로딩 스크립트의 src) 기준으로 만든다. 서브 디렉토리에서 chunk 가 chunk 를 로드하면
  // 상대 URL 이 중복 디렉토리로 해석됨. 그 함수를 document.baseURI 기준으로 교체.
  const BUILD_URL_RE = /buildUrlForBundle=function\(e\)\{if\(\/\^https\?:\\\/\\\/\/\.test\(e\)\)return e;const\{url:t\}=\(0,u\.default\)\(\);return t\?new URL\(e,t\)\.toString\(\):`\/\/\$\{e\.replace\(\/\^\\\/\+\/,''\)\}`\}/;
  const BUILD_URL_REPLACEMENT = "buildUrlForBundle=function(e){if(/^https?:\\/\\//.test(e))return e;return new URL(e.replace(/^\\/+/,''),document.baseURI).toString()}";

  while (stack.length) {
    const dir = stack.pop();
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) { stack.push(full); continue; }
      if (!/\.(js|css|mjs)$/.test(e.name)) continue;
      const orig = fs.readFileSync(full, 'utf8');
      // 절대 경로 접두어 → 상대. buildUrlForBundle 패치와 결합되어 iframe baseURI 기준 해석.
      let out = orig.replace(/(["'`])\/customer-display-web\/cd\//g, '$1');
      out = out.replace(/(["'`])\/customer-display-web\//g, '$1');
      out = out.replace(/(["'`])\/_expo\//g, '$1_expo/');
      out = out.replace(/(["'`])\/assets\//g, '$1assets/');
      // Metro buildUrlForBundle → baseURI 기반
      if (BUILD_URL_RE.test(out)) {
        out = out.replace(BUILD_URL_RE, BUILD_URL_REPLACEMENT);
        patched++;
      }
      if (out !== orig) { fs.writeFileSync(full, out); touched++; }
    }
  }
  if (touched) console.log(`[assemble-artifact]   chunk 재작성: 경로 ${touched} 파일 · buildUrlForBundle 패치 ${patched}`);
}

// ── 등록된 제안 빌드 복사 (M0-1201-B) ──────────────────────────────────────────
// proposals/*.json 중 sourceDist.pos/cd 를 가진 항목을 outDir/proposals/<id>/ 로 복사.
// 아티팩트 번들에서도 키 1 → P-1130-1718 등이 "빌드 없음" 으로 떨어지지 않게.
{
  const propsAdapterDir = path.join(adapterDir, 'proposals');
  if (fs.existsSync(propsAdapterDir)) {
    for (const f of fs.readdirSync(propsAdapterDir).filter(x => x.endsWith('.json')).sort()) {
      let meta;
      try { meta = JSON.parse(fs.readFileSync(path.join(propsAdapterDir, f), 'utf8')); } catch { continue; }
      const src = meta.sourceDist;
      if (!src?.pos || !src?.cd) continue;
      const pid = meta.id ?? f.replace(/\.json$/, '');
      const expandHome = (p) => p.startsWith('~') ? path.join(HOME, p.slice(1)) : p;
      const posSrc = path.resolve(expandHome(src.pos));
      const cdSrc = path.resolve(expandHome(src.cd));
      if (!fs.existsSync(posSrc) || !fs.existsSync(cdSrc)) {
        console.warn(`[assemble-artifact][proposal:${pid}] sourceDist 누락 — 건너뜀`);
        continue;
      }
      const propRoot = path.join(outDir, 'proposals', pid);
      fs.rmSync(propRoot, { recursive: true, force: true });
      fs.mkdirSync(propRoot, { recursive: true });
      copyDir(posSrc, path.join(propRoot, 'pos'), {
        skip: (full, entry) => entry.isFile() && (entry.name.endsWith('.map') || entry.name === '.DS_Store'),
      });
      copyDir(cdSrc, path.join(propRoot, 'cd'), {
        skip: (full, entry) => entry.isFile() && (entry.name.endsWith('.map') || entry.name === '.DS_Store'),
      });
      rewriteAppHtml(path.join(propRoot, 'pos', 'index.html'), `proposals/${pid}/pos`, { bridgeHref: '../../../bridge.js' });
      rewriteAppHtml(path.join(propRoot, 'cd', 'index.html'), `proposals/${pid}/cd`, { bridgeHref: '../../../bridge.js' });
      rewriteChunkAbsolutes(path.join(propRoot, 'pos', '_expo'));
      rewriteChunkAbsolutes(path.join(propRoot, 'cd', '_expo'));
      console.log(`[assemble-artifact][proposal:${pid}] 복사·재작성 완료`);
    }
  }
}

// ── bridge.js 복사 ────────────────────────────────────────────────────────────
const bridgeSrc = path.resolve(REPO_ROOT, 'sim/core/bridge/bridge.js');
fs.copyFileSync(bridgeSrc, path.join(outDir, 'bridge.js'));
console.log('[assemble-artifact] bridge.js 복사 완료');

// ── sim-config.json 베이크 (서버 응답과 동일 모양) ────────────────────────────
const namesPos = safeReadJson(path.join(adapterDir, 'names/pos.json')) ?? {};
const namesCd = safeReadJson(path.join(adapterDir, 'names/cd.json')) ?? {};
const pathsRaw = safeReadJson(path.join(adapterDir, 'model/paths.json'));
const featuredPaths = Array.isArray(pathsRaw?.paths)
  ? pathsRaw.paths.slice(0, 25).map((p, i) => ({
      id: p.id ?? ('P-' + String(i + 1).padStart(2, '0')),
      title: p.title ?? p.name ?? ('경로 ' + (i + 1)),
      status: p.status ?? '미확인',
    }))
  : null;
const proposalsDir = path.join(adapterDir, 'proposals');
const proposals = [];
if (fs.existsSync(proposalsDir)) {
  for (const f of fs.readdirSync(proposalsDir).filter((x) => x.endsWith('.json')).sort()) {
    const data = safeReadJson(path.join(proposalsDir, f));
    if (data) proposals.push({ name: data.name ?? f, note: data.note ?? '', data });
  }
}
const bakedConfig = {
  config,
  names: { pos: namesPos, cd: namesCd },
  paths: featuredPaths,
  proposals,
};
fs.writeFileSync(path.join(outDir, 'sim-config.json'), JSON.stringify(bakedConfig, null, 2));
console.log('[assemble-artifact] sim-config.json 베이크 완료');

// ── 가짜 서버 번들 (server.mjs) ───────────────────────────────────────────────
// core (store/clock/router) + adapter routes + seed 를 하나의 ES 모듈로 평탄화.
// 브라우저 import() 로 로드. Node 의존성(import 'url'/'path'/'module') 제거.
const coreServerDir = path.resolve(REPO_ROOT, 'sim/core/server');
const seedPath = path.resolve(adapterDir, config.seed ?? 'seed/default.json');
const seedJson = fs.existsSync(seedPath) ? fs.readFileSync(seedPath, 'utf8') : '{}';

function readRaw(fp) { return fs.readFileSync(fp, 'utf8'); }

// 평탄화 규칙: 'export const' → 'const', 'import { ... } from ...' 전부 제거.
function flatten(src) {
  return src
    .replace(/^export\s+async\s+function\s+/gm, 'async function ')
    .replace(/^export\s+function\s+/gm, 'function ')
    .replace(/^export\s+const\s+/gm, 'const ')
    .replace(/^export\s+let\s+/gm, 'let ')
    .replace(/^export\s+default\s+/gm, 'const __default_')
    .replace(/^export\s+\{[^}]*\};?\s*$/gm, '')
    .replace(/^import\s+[^;]+;?\s*$/gm, '');
}

// R-α2 (M3-1201-G): 가짜 adapter server 가 삭제됨. 아티팩트(폰 미리보기) 는
// R-STRP-5 이후 "결과 보기" 라운드에서 복구. 지금은 stub bundle 을 만들어 두어
// 셸 import 가 터지지 않도록만 한다.
const adapterServerDir = path.resolve(adapterDir, 'server');
const serverBundle = fs.existsSync(adapterServerDir)
  ? (() => {
      const snapshotsRaw = readRaw(path.join(adapterDir, 'server/cd/snapshots.js'));
      const snapshotsNoVendor = snapshotsRaw
        .replace(/let\s+_vendor\s*=\s*null;\s*try\s*\{[\s\S]*?\}\s*catch[\s\S]*?\}/m, 'const _vendor = null;')
        .replace(/const\s+__dirname\s*=\s*path\.dirname\(fileURLToPath\(import\.meta\.url\)\);?/, '');
      const snapshotsFlat = flatten(snapshotsNoVendor);
      const cdFlat = flatten(readRaw(path.join(adapterDir, 'server/cd/routes.js')));
      const posFlat = flatten(readRaw(path.join(adapterDir, 'server/pos/index.js')))
        .replace(/\bnanoid\b/g, '__pos_nanoid');
      return `// sim fake-server bundle (artifact) — auto-generated by assemble-artifact.mjs
// DO NOT EDIT

export const seed = ${seedJson};
export const interceptPrefixes = ${JSON.stringify(config.intercept ?? [])};

${flatten(readRaw(path.join(coreServerDir, 'store.js')))}
${flatten(readRaw(path.join(coreServerDir, 'clock.js')))}
${flatten(readRaw(path.join(coreServerDir, 'router.js')))}
${snapshotsFlat}
${cdFlat}
${posFlat}

export { createStore, createClock, createRouter };
export const allRoutes = { ...routes, ...cdRoutes };
`;
    })()
  : `// sim fake-server bundle STUB (R-α2 · adapter server 삭제) — Mac 셸(8095)
// 통로 경유 · 아티팩트 폰 미리보기는 후속 라운드에서 복구.
export const seed = ${seedJson};
export const interceptPrefixes = ${JSON.stringify(config.intercept ?? [])};
export function createStore(){ return { get: () => ({}), set: () => {} }; }
export function createClock(){ let t = Date.now(); return { now: () => new Date(t), advance: (ms) => { t += ms; }, reset: () => { t = Date.now(); } }; }
export function createRouter(){ return { match: () => null }; }
export const allRoutes = {};
`;
fs.writeFileSync(path.join(outDir, 'server.mjs'), serverBundle);
console.log(`[assemble-artifact] server.mjs ${fs.existsSync(adapterServerDir) ? '번들' : 'stub (R-α2)'} 완료`);

// ── 셸(설계심) 복사 ──────────────────────────────────────────────────────────
const shellSrc = path.resolve(REPO_ROOT, 'sim/core/shell');
const shellDest = path.join(outDir, 'shell');
copyDir(shellSrc, shellDest, {
  skip: (full, entry) => entry.isDirectory() && entry.name === '__tests__',
});
console.log('[assemble-artifact] 셸 복사 완료');

// ── 아티팩트 루트 index.html — 셸 + 가짜 서버 + 저장 어댑터 ───────────────────
const shellHtml = fs.readFileSync(path.join(shellSrc, 'index.html'), 'utf8');

// shell/index.html 내용을 그대로 base 삼되, <script src="./app.js"> 를 shell/app.js
// 로 바꾸고 head 에 fake-server + storage-adapter 셋업 스크립트 삽입.
const adapterSetup = `
<script type="module">
// ── 가짜 서버 초기화 ─────────────────────────────────────────────────────────
import * as srv from './server.mjs';

const seed = JSON.parse(JSON.stringify(srv.seed));
const store = srv.createStore(seed);
const clock = srv.createClock();
const router = srv.createRouter(srv.allRoutes);

function handleOne(method, pathStr, { body = null, headers = {}, query = {} } = {}) {
  const matched = router.match(method, pathStr);
  if (!matched) return { status: 404, body: { error: 'Not found', path: pathStr } };

  const rawState = JSON.parse(store.getJson());
  const liveStore = Object.assign(rawState, {
    get: () => JSON.parse(JSON.stringify(rawState)),
    patch: (p) => { Object.assign(rawState, p); },
    set: (n) => { Object.keys(rawState).forEach((k) => delete rawState[k]); Object.assign(rawState, n); },
  });
  Object.defineProperty(liveStore, '__snapRef', { value: null, writable: true, configurable: true, enumerable: false });

  const ctx = {
    params: matched.params,
    query: { ...(matched.query ?? {}), ...(query ?? {}) },
    body,
    headers,
    store: liveStore,
    now: () => clock.now(),
    emit: () => {},
  };
  try {
    const r = matched.handler(ctx);
    const prom = (r && typeof r.then === 'function') ? r : Promise.resolve(r);
    return prom.then((result) => {
      const { get: _g, patch: _p, set: _s, ...clean } = rawState;
      store.set(clean);
      return result ?? { status: 200, body: null };
    });
  } catch (err) {
    return { status: 500, body: { error: err?.message ?? 'Internal error' } };
  }
}

// seed 에 register_session 이 없으면 하나 연다
(async () => {
  const s = store.get();
  if (!(s.register_sessions ?? []).length) {
    await handleOne('POST', '/admin/register-sessions', {
      body: { stock_location_id: 'sloc_01', opening_float: 0 },
    });
  }
})();

// ── bridge sim:req → 가짜 서버 → sim:res (iframe 안 앱의 fetch 가로채기) ─────
window.addEventListener('message', async (ev) => {
  const d = ev.data;
  if (!d || typeof d !== 'object') return;
  if (d.type !== 'sim:req') return;
  let parsed = d.body;
  if (typeof parsed === 'string') { try { parsed = JSON.parse(parsed); } catch (_) {} }
  const res = await handleOne(d.method, d.path, { body: parsed, headers: d.headers ?? {}, query: d.query ?? {} });
  try {
    ev.source.postMessage({ type: 'sim:res', id: d.id, status: res.status, body: res.body, headers: res.headers ?? {} }, '*');
  } catch (_) {}
});

// ── 저장 어댑터 (localStorage) ─────────────────────────────────────────────
const LS_INBOX = '__sim_inbox__';
const LS_APPROVALS = '__sim_approvals__';
const LS_PATH_STATUS = '__sim_path_status__';

function lsGet(key, fallback) {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; }
  catch (_) { return fallback; }
}
function lsSet(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (_) { return false; }
}

async function loadBaked() {
  const r = await fetch('./sim-config.json');
  return r.json();
}

window.__sim_api__ = {
  async getConfig() { return await loadBaked(); },
  async getServerState() { return store.get(); },
  async setServerState(state) { if (state) store.set(state); return { ok: true }; },
  async saveInbox(payload) {
    const list = lsGet(LS_INBOX, []);
    list.push({ at: new Date().toISOString(), ...payload });
    lsSet(LS_INBOX, list);
    return { ok: true, count: list.length };
  },
  async saveApproval(payload) {
    const list = lsGet(LS_APPROVALS, []);
    list.push({ at: new Date().toISOString(), ...payload });
    lsSet(LS_APPROVALS, list);
    return { ok: true, count: list.length };
  },
  async savePathStatus(payload) {
    const map = lsGet(LS_PATH_STATUS, {});
    if (payload && payload.pathId) {
      map[payload.pathId] = { status: payload.status, at: payload.at, trace: payload.trace };
      lsSet(LS_PATH_STATUS, map);
    }
    return { ok: true };
  },
};
window.__sim_iframe_base__ = './';
window.__sim_mode__ = 'artifact';
</script>
`;

let artifactHtml = shellHtml
  .replace(/<script type="module" src="\.\/app\.js"><\/script>/, '<script type="module" src="./shell/app.js"></script>')
  .replace(/<\/head>/i, adapterSetup + '</head>');

fs.writeFileSync(path.join(outDir, 'index.html'), artifactHtml, 'utf8');
console.log('[assemble-artifact] index.html 생성 완료');

// ── 크기 보고 & 한계 검증 ────────────────────────────────────────────────────
function walk(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p));
    else out.push(p);
  }
  return out;
}

const files = walk(outDir);
const sizes = files.map((f) => ({ file: f, size: fs.statSync(f).size }));
const total = sizes.reduce((s, x) => s + x.size, 0);
const maxFile = sizes.reduce((m, x) => x.size > m.size ? x : m, { size: 0, file: '' });
const LIMIT_COUNT = 256;
const LIMIT_PER_FILE = 32 * 1024 * 1024;
const LIMIT_TOTAL = 64 * 1024 * 1024;

const report = {
  outDir,
  fileCount: files.length,
  totalMB: +(total / 1024 / 1024).toFixed(2),
  maxFileMB: +(maxFile.size / 1024 / 1024).toFixed(2),
  maxFilePath: path.relative(outDir, maxFile.file),
  limits: { count: LIMIT_COUNT, perFileMB: LIMIT_PER_FILE / 1024 / 1024, totalMB: LIMIT_TOTAL / 1024 / 1024 },
  pass: files.length <= LIMIT_COUNT && total <= LIMIT_TOTAL && maxFile.size <= LIMIT_PER_FILE,
};
console.log('[assemble-artifact] 크기 보고:', JSON.stringify(report, null, 2));

fs.writeFileSync(path.join(outDir, '.manifest.json'), JSON.stringify(report, null, 2));

if (!report.pass) {
  console.error('[assemble-artifact] 한계 초과 — 업로드 불가');
  process.exit(2);
}

console.log('[assemble-artifact] 완료');
