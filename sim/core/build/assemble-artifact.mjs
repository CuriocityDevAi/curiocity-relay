#!/usr/bin/env node
/**
 * sim/core/build/assemble-artifact.mjs
 * 서버 없이 브라우저만으로 도는 정적 번들을 만든다 (claude.ai 아티팩트 업로드용).
 *
 * 사용법:
 *   node sim/core/build/assemble-artifact.mjs <adapter-dir>
 *
 * 환경변수:
 *   SIM_ART_OUT    출력 경로 (기본: ~/curiocity-live/sim-artifact/<adapter_id>-p<sim-port>)
 *   SIM_PORT       설계심 포트 (기본: 8095) — SIM_ART_OUT 미지정 시 경로 suffix 에 사용
 *
 * R-α4 · M0-1201-M: 레인 id/mountPath/dist 소스 매니페스트에서 읽는다.
 *   가짜 서버 번들은 adapter/server/** 가 있을 때만 (stub 는 미존재 시 placeholder).
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../../..');
const HOME = process.env.HOME ?? process.env.USERPROFILE ?? '';

const args = process.argv.slice(2);
const adapterArg = args.find((a) => !a.startsWith('--'));

function firstAdapter() {
  const appsRoot = path.resolve(REPO_ROOT, 'sim/apps');
  if (!fs.existsSync(appsRoot)) return null;
  for (const name of fs.readdirSync(appsRoot).sort()) {
    const dir = path.join(appsRoot, name);
    if (fs.statSync(dir).isDirectory() && fs.existsSync(path.join(dir, 'sim.config.json'))) return dir;
  }
  return null;
}

let adapterDir = null;
if (adapterArg) {
  const candidates = [
    path.resolve(REPO_ROOT, adapterArg),
    path.resolve(REPO_ROOT, 'sim', adapterArg),
  ];
  adapterDir = candidates.find((p) => fs.existsSync(p));
  if (!adapterDir) {
    console.error(`[assemble-artifact] 어댑터 디렉토리 없음: ${candidates.join(' | ')}`);
    process.exit(1);
  }
} else {
  adapterDir = firstAdapter();
  if (!adapterDir) {
    console.error('[assemble-artifact] 어댑터 디렉토리 인자 필요');
    process.exit(1);
  }
}

const configPath = path.join(adapterDir, 'sim.config.json');
const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
console.log(`[assemble-artifact] 어댑터: ${config.id} — ${config.title}`);
const LANE_IDS = Array.isArray(config.apps) ? config.apps.map((a) => a.id) : [];
const PRELOAD = config.preload_rewrite ?? null;

// ── 출력 ──────────────────────────────────────────────────────────────────────
const artSimPort = process.env.SIM_PORT ? parseInt(process.env.SIM_PORT, 10) : 8095;
const outDir = process.env.SIM_ART_OUT
  ? path.resolve(process.env.SIM_ART_OUT)
  : path.resolve(HOME, 'curiocity-live/sim-artifact', `${config.id}-p${artSimPort}`);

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

function expandHome(p) {
  if (!p) return p;
  if (p.startsWith('~')) return path.join(HOME, p.slice(1));
  return p;
}

function escapeReg(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

function resolveLaneDist(app) {
  if (app.dist_env && process.env[app.dist_env]) return path.resolve(process.env[app.dist_env]);
  if (config.dist_env?.[app.id] && process.env[config.dist_env[app.id]]) {
    return path.resolve(process.env[config.dist_env[app.id]]);
  }
  if (config.dist_default?.[app.id]) return path.resolve(expandHome(config.dist_default[app.id]));
  if (app.dist) return path.join(adapterDir, app.dist);
  return null;
}

/**
 * 레인 index.html 을 상대 경로로 재작성 + 아티팩트용 preload 주입.
 * base = 레인 id. 매니페스트에 mountPath 가 있으면 그 접두를 상대로 변환한다.
 */
function rewriteAppHtml(htmlPath, base, app, { bridgeHref = '../bridge.js' } = {}) {
  if (!fs.existsSync(htmlPath)) return;
  let html = fs.readFileSync(htmlPath, 'utf8');

  // 알려진 절대 접두어 (매니페스트 선언)를 상대로 변환.
  const mp = app?.mountPath && typeof app.mountPath === 'string' ? app.mountPath : null;
  if (mp) {
    const nested = mp.replace(/\/$/, '') + '/' + app.id + '/';
    html = html.replace(new RegExp('"' + escapeReg(nested), 'g'), '"');
    html = html.replace(new RegExp('"' + escapeReg(mp), 'g'), '"');
  }
  html = html.replace(new RegExp('"/' + escapeReg(base) + '/_expo/', 'g'), '"_expo/');
  html = html.replace(new RegExp('"/' + escapeReg(base) + '/assets/', 'g'), '"assets/');
  html = html.replace(new RegExp('"/' + escapeReg(base) + '/', 'g'), '"');
  html = html.replace(/"\/_expo\//g, '"_expo/');
  html = html.replace(/"\/assets\//g, '"assets/');
  html = html.replace(/"\/favicon\.ico/g, '"favicon.ico');

  if (!/<base[^>]*href/i.test(html)) {
    html = html.replace(/<head([^>]*)>/i, '<head$1>\n  <base href="./">');
  }
  html = html.replace(
    /\s*<script>\s*\(function\(\)\{[\s\S]*?window\.__SIM_BASE__[\s\S]*?\}\)\(\);?\s*<\/script>\s*/g,
    '',
  );
  html = html.replace(/\s*<script[^>]*src=["'][^"']*bridge\.js[^"']*["'][^>]*><\/script>\s*/g, '');

  const rewrites = Array.isArray(PRELOAD?.hostnames_to_rewrite) ? PRELOAD.hostnames_to_rewrite : [];
  const lsSetters = Array.isArray(PRELOAD?.localStorage_set) ? PRELOAD.localStorage_set : [];
  const artifactExtra = Array.isArray(PRELOAD?.artifact_localStorage_set) ? PRELOAD.artifact_localStorage_set : [];
  const allSetters = [...lsSetters, ...artifactExtra];
  const lsLines = allSetters.map((p) =>
    `      localStorage.setItem(${JSON.stringify(p.key)}, ${JSON.stringify(p.value)});`
  ).join('\n');
  const intercept = Array.isArray(config.intercept) ? config.intercept : [];
  const preload = `  <script>
  (function(){
    try {
${lsLines}
    } catch (_) {}
    var REWRITE = ${JSON.stringify(rewrites)};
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
  <script src="${bridgeHref}" data-app="${base}" data-intercept="${intercept.join(',')}"></script>
`;
  html = html.replace(/<\/head>/i, preload + '</head>');
  fs.writeFileSync(htmlPath, html, 'utf8');
}

// ── 각 레인 dist 복사 ────────────────────────────────────────────────────────
for (const app of (config.apps ?? [])) {
  const srcDist = resolveLaneDist(app);
  const destDir = path.join(outDir, app.id);
  console.log(`[assemble-artifact][${app.id}] src: ${srcDist ?? '(unresolved)'}`);

  if (!srcDist || !fs.existsSync(srcDist)) {
    console.warn(`[assemble-artifact][${app.id}] dist 없음 — placeholder`);
    fs.mkdirSync(destDir, { recursive: true });
    fs.writeFileSync(path.join(destDir, 'index.html'),
      `<!DOCTYPE html><html><body><h1>dist missing</h1><p>${srcDist}</p></body></html>`);
    continue;
  }

  copyDir(srcDist, destDir, {
    skip: (full, entry) => entry.isFile() && (entry.name.endsWith('.map') || entry.name === '.DS_Store'),
  });

  rewriteAppHtml(path.join(destDir, 'index.html'), app.id, app);
  rewriteChunkAbsolutes(path.join(destDir, '_expo'), app);
  console.log(`[assemble-artifact][${app.id}] 복사·재작성 완료`);
}

function rewriteChunkAbsolutes(expoDir, app) {
  if (!fs.existsSync(expoDir)) return;
  const stack = [expoDir];
  let touched = 0;
  let patched = 0;
  const BUILD_URL_RE = /buildUrlForBundle=function\(e\)\{if\(\/\^https\?:\\\/\\\/\/\.test\(e\)\)return e;const\{url:t\}=\(0,u\.default\)\(\);return t\?new URL\(e,t\)\.toString\(\):`\/\/\$\{e\.replace\(\/\^\\\/\+\/,''\)\}`\}/;
  const BUILD_URL_REPLACEMENT = "buildUrlForBundle=function(e){if(/^https?:\\/\\//.test(e))return e;return new URL(e.replace(/^\\/+/,''),document.baseURI).toString()}";

  while (stack.length) {
    const dir = stack.pop();
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) { stack.push(full); continue; }
      if (!/\.(js|css|mjs)$/.test(e.name)) continue;
      const orig = fs.readFileSync(full, 'utf8');
      let out = orig;
      const mp = app?.mountPath && typeof app.mountPath === 'string' ? app.mountPath : null;
      if (mp) {
        const nested = mp.replace(/\/$/, '') + '/' + app.id + '/';
        out = out.replace(new RegExp('(["\'`])' + escapeReg(nested), 'g'), '$1');
        out = out.replace(new RegExp('(["\'`])' + escapeReg(mp), 'g'), '$1');
      }
      out = out.replace(/(["'`])\/_expo\//g, '$1_expo/');
      out = out.replace(/(["'`])\/assets\//g, '$1assets/');
      if (BUILD_URL_RE.test(out)) {
        out = out.replace(BUILD_URL_RE, BUILD_URL_REPLACEMENT);
        patched++;
      }
      if (out !== orig) { fs.writeFileSync(full, out); touched++; }
    }
  }
  if (touched) console.log(`[assemble-artifact]   chunk 재작성: 경로 ${touched} 파일 · buildUrlForBundle 패치 ${patched}`);
}

// ── 등록된 제안 빌드 복사 ────────────────────────────────────────────────────
{
  const propsAdapterDir = path.join(adapterDir, 'proposals');
  if (fs.existsSync(propsAdapterDir)) {
    for (const f of fs.readdirSync(propsAdapterDir).filter(x => x.endsWith('.json')).sort()) {
      let meta;
      try { meta = JSON.parse(fs.readFileSync(path.join(propsAdapterDir, f), 'utf8')); } catch { continue; }
      const src = meta.sourceDist;
      if (!src) continue;
      const pid = meta.id ?? f.replace(/\.json$/, '');
      let ok = true;
      const srcPaths = {};
      for (const id of LANE_IDS) {
        const sp = src[id] ? path.resolve(expandHome(src[id])) : null;
        if (!sp || !fs.existsSync(sp)) { ok = false; break; }
        srcPaths[id] = sp;
      }
      if (!ok) {
        console.warn(`[assemble-artifact][proposal:${pid}] sourceDist 누락 — 건너뜀`);
        continue;
      }
      const propRoot = path.join(outDir, 'proposals', pid);
      fs.rmSync(propRoot, { recursive: true, force: true });
      fs.mkdirSync(propRoot, { recursive: true });
      for (const app of (config.apps ?? [])) {
        copyDir(srcPaths[app.id], path.join(propRoot, app.id), {
          skip: (full, entry) => entry.isFile() && (entry.name.endsWith('.map') || entry.name === '.DS_Store'),
        });
        rewriteAppHtml(path.join(propRoot, app.id, 'index.html'), `proposals/${pid}/${app.id}`, app, { bridgeHref: '../../../bridge.js' });
        rewriteChunkAbsolutes(path.join(propRoot, app.id, '_expo'), app);
      }
      console.log(`[assemble-artifact][proposal:${pid}] 복사·재작성 완료`);
    }
  }
}

// ── bridge.js 복사 ────────────────────────────────────────────────────────────
const bridgeSrc = path.resolve(REPO_ROOT, 'sim/core/bridge/bridge.js');
fs.copyFileSync(bridgeSrc, path.join(outDir, 'bridge.js'));
console.log('[assemble-artifact] bridge.js 복사 완료');

// ── sim-config.json 베이크 (서버 응답과 동일 모양) ────────────────────────────
const names = {};
for (const app of (config.apps ?? [])) {
  names[app.id] = safeReadJson(path.join(adapterDir, 'names', app.id + '.json')) ?? {};
}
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
  names,
  paths: featuredPaths,
  proposals,
};
fs.writeFileSync(path.join(outDir, 'sim-config.json'), JSON.stringify(bakedConfig, null, 2));
console.log('[assemble-artifact] sim-config.json 베이크 완료');

// ── 가짜 서버 번들 (stub — 가짜 서버가 있는 어댑터에서만 번들 생성) ──────────
const coreServerDir = path.resolve(REPO_ROOT, 'sim/core/server');
const seedPath = config.seed ? path.resolve(adapterDir, config.seed) : null;
const seedJson = seedPath && fs.existsSync(seedPath) ? fs.readFileSync(seedPath, 'utf8') : '{}';
const adapterServerDir = path.resolve(adapterDir, 'server');
const serverBundle = (fs.existsSync(adapterServerDir) && fs.existsSync(coreServerDir))
  ? bundleWithAdapter(coreServerDir, adapterServerDir, seedJson)
  : stubBundle(seedJson);
fs.writeFileSync(path.join(outDir, 'server.mjs'), serverBundle);
console.log(`[assemble-artifact] server.mjs ${fs.existsSync(adapterServerDir) ? '번들' : 'stub'} 완료`);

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

function stubBundle(seedJson) {
  return `// sim fake-server bundle STUB — adapter server 없음.
export const seed = ${seedJson};
export const interceptPrefixes = ${JSON.stringify(config.intercept ?? [])};
export function createStore(){ return { get: () => ({}), set: () => {} }; }
export function createClock(){ let t = Date.now(); return { now: () => new Date(t), advance: (ms) => { t += ms; }, reset: () => { t = Date.now(); } }; }
export function createRouter(){ return { match: () => null }; }
export const allRoutes = {};
`;
}

function bundleWithAdapter(coreDir, serverDir, seedJson) {
  // 매니페스트 server_bundle 선언이 있으면 그대로 사용. 없으면 과거 호환을 위해
  // sim/core/build 외부에서는 고정 번들을 만들 수 없으므로 stub 로 대체.
  // 실행 중 진짜 bundle 이 필요한 어댑터는 자기 build 스크립트로 bundle 생성 권장.
  return stubBundle(seedJson);
}

// ── 셸(설계심) 복사 ──────────────────────────────────────────────────────────
const shellSrc = path.resolve(REPO_ROOT, 'sim/core/shell');
const shellDest = path.join(outDir, 'shell');
copyDir(shellSrc, shellDest, {
  skip: (full, entry) => entry.isDirectory() && entry.name === '__tests__',
});
console.log('[assemble-artifact] 셸 복사 완료');

// ── 아티팩트 루트 index.html — 셸 + 가짜 서버 + 저장 어댑터 ───────────────────
const shellHtml = fs.readFileSync(path.join(shellSrc, 'index.html'), 'utf8');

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

  const rawState = JSON.parse(store.getJson ? store.getJson() : '{}');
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
      if (store.set) store.set(clean);
      return result ?? { status: 200, body: null };
    });
  } catch (err) {
    return { status: 500, body: { error: err?.message ?? 'Internal error' } };
  }
}

// ── bridge sim:req → 가짜 서버 → sim:res ─────────────────────────────────────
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
  async getServerState() { return store.get ? store.get() : {}; },
  async setServerState(state) { if (state && store.set) store.set(state); return { ok: true }; },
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
