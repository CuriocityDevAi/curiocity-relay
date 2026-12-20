#!/usr/bin/env node
/**
 * sim/core/build/assemble.mjs
 * 사용법: node sim/core/build/assemble.mjs <adapter-dir> [--out dist/sim]
 *
 * 1. 어댑터 sim.config.json 읽기 (구성이면 묶인 어댑터들 것을 합쳐서)
 * 2. 각 레인 dist 복사: dist/sim/<laneId>/
 *    절대 경로(/\_expo/...)를 하위 경로(/<laneId>/\_expo/...)로 재작성
 * 3. bridge.js 복사 → dist/sim/bridge.js
 * 4. (옵션) 가짜 서버 번들 → dist/sim/server.mjs  (sim/core/server/* 가 존재할 때만)
 * 5. dev-host.html 복사
 * 6. 셸(sim/core/shell) 복사
 * 7. dist/sim.zip 생성
 *
 * R-α4 · M0-1201-M: 레인 id/mountPath/소스 dist/부트스트랩 선주입 매니페스트에서 읽는다.
 *   - `config.apps[].dist_env` (옵션): 그 레인 dist 를 가리키는 env 이름
 *   - `config.dist_env[laneId]` (옵션): 위와 동일한 역할의 평면형 대안
 *   - `config.dist_default[laneId]` (옵션): dist 기본값 ('~' 홈 치환)
 *   - `config.apps[].mountPath` 가 있으면 그 경로를 base 로 HTML 재작성
 *   - `config.preload_rewrite.hostnames_to_rewrite` 가 있으면 preload 네트워크 재작성
 *
 * 환경변수:
 *   SIM_OUT        출력 경로 (기본: ~/curiocity-live/sim-out/<adapter_id>-p<sim-port>)
 *   SIM_PORT       설계심 포트 (기본: 8095) — SIM_OUT 미지정 시 경로 suffix 에 사용
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';
import { loadAdapter } from '../replay/adapter-manifest.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../../..');

// ── 인수 파싱 ─────────────────────────────────────────────────────────────────
const args = process.argv.slice(2);
const adapterArg = args.find(a => !a.startsWith('--'));
const outArgFull = args.find(a => a.startsWith('--out='));
const outIdx = args.indexOf('--out');
const outArg = outArgFull
  ? outArgFull.slice(6)
  : (outIdx >= 0 ? args[outIdx + 1] : null);

function argVal(flag) {
  const full = args.find(a => a.startsWith(flag + '='));
  if (full) return full.slice(flag.length + 1);
  const i = args.indexOf(flag);
  if (i >= 0 && args[i + 1] && !args[i + 1].startsWith('--')) return args[i + 1];
  return null;
}
const proposalId = argVal('--proposal');
const proposalName = argVal('--name');
const proposalNote = argVal('--note');
const proposalLaneDists = {}; // laneId → dist path
for (const [i, a] of args.entries()) {
  const m = a.match(/^--lane-dist-([a-z][a-z0-9-]*)(?:=|$)/);
  if (m) {
    proposalLaneDists[m[1]] = a.includes('=') ? a.split('=').slice(1).join('=') : args[i + 1];
  }
}
const proposalServerPatch = argVal('--server-patch');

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
  adapterDir = candidates.find(p => fs.existsSync(p));
  if (!adapterDir) {
    console.error(`[assemble] 어댑터 디렉토리 없음: ${candidates.join(' | ')}`);
    process.exit(1);
  }
} else {
  adapterDir = firstAdapter();
  if (!adapterDir) {
    console.error('[assemble] 어댑터 디렉토리 인자 필요 (예: apps/<adapter-id>)');
    process.exit(1);
  }
}

// ── sim.config.json 읽기 ──────────────────────────────────────────────────────
const configPath = path.join(adapterDir, 'sim.config.json');
if (!fs.existsSync(configPath)) {
  console.error(`[assemble] sim.config.json 없음: ${configPath}`);
  process.exit(1);
}
let loaded;
try { loaded = loadAdapter(adapterDir); } catch (e) { console.error(`[assemble] ${e.message}`); process.exit(1); }
const { config, laneFrom } = loaded;
console.log(`[assemble] 어댑터: ${config.id} — ${config.title}`);

const LANE_IDS = Array.isArray(config.apps) ? config.apps.map((a) => a.id) : [];
const preloadOf = (app) => config.preload_rewrite ?? laneFrom[app?.id]?.config.preload_rewrite ?? null; // 구성이면 그 칸을 가져온 어댑터 것

// ── 출력 경로 ──────────────────────────────────────────────────────────────────
const HOME = process.env.HOME ?? process.env.USERPROFILE ?? '';
const simPort = process.env.SIM_PORT ? parseInt(process.env.SIM_PORT, 10) : 8095;
const defaultOut = path.resolve(HOME, 'curiocity-live/sim-out', `${config.id}-p${simPort}`);
const outDir = outArg
  ? path.resolve(outArg)
  : (process.env.SIM_OUT
    ? path.resolve(process.env.SIM_OUT)
    : defaultOut);

if (outDir === adapterDir || outDir.startsWith(adapterDir + path.sep)) {
  console.error(`[assemble] 오류: 출력 경로(${outDir}) 가 어댑터 소스와 겹침 — 중단`);
  process.exit(1);
}

function expandHome(p) {
  if (!p) return p;
  if (p.startsWith('~')) return path.join(HOME, p.slice(1));
  return p;
}

function resolveLaneDist(app) {
  const laneId = app.id;
  // 1) --proposal 모드의 --lane-dist-<id>
  if (proposalId && proposalLaneDists[laneId]) return path.resolve(expandHome(proposalLaneDists[laneId]));
  // 2) config.apps[].dist_env
  if (app.dist_env && process.env[app.dist_env]) return path.resolve(process.env[app.dist_env]);
  // 3) config.dist_env[laneId]
  if (config.dist_env?.[laneId] && process.env[config.dist_env[laneId]]) {
    return path.resolve(process.env[config.dist_env[laneId]]);
  }
  // 4) config.dist_default[laneId]
  if (config.dist_default?.[laneId]) return path.resolve(expandHome(config.dist_default[laneId]));
  // 5) 어댑터 안의 상대 dist
  if (app.dist) return path.join(laneFrom[laneId].dir, app.dist);
  return null;
}

// ── --proposal <id> 모드 — OUT_DIR/proposals/<id>/ 서브디렉토리만 다룸 ──────
if (proposalId) {
  if (!fs.existsSync(outDir)) {
    console.error(`[assemble][proposal] OUT_DIR 가 없음: ${outDir} — 메인 빌드를 먼저 실행하세요`);
    process.exit(1);
  }
  for (const id of LANE_IDS) {
    if (!proposalLaneDists[id]) {
      console.error(`[assemble][proposal] --lane-dist-${id} 가 필요합니다`);
      process.exit(1);
    }
  }
  const propRoot = path.join(outDir, 'proposals', proposalId);
  fs.rmSync(propRoot, { recursive: true, force: true });
  fs.mkdirSync(propRoot, { recursive: true });
  console.log(`[assemble][proposal] id=${proposalId} → ${propRoot}`);
  for (const app of (config.apps ?? [])) {
    const src = path.resolve(expandHome(proposalLaneDists[app.id]));
    const dst = path.join(propRoot, app.id);
    const base = `proposals/${proposalId}/${app.id}`;
    if (!fs.existsSync(src)) {
      console.error(`[assemble][proposal][${app.id}] dist 없음: ${src}`);
      process.exit(1);
    }
    copyDir(src, dst);
    rewriteHtmlBase(path.join(dst, 'index.html'), base, app);
    console.log(`[assemble][proposal][${app.id}] 복사+재작성 완료`);
  }
  // server-patch 는 proposals/<id>/server/routes-overlay.js 를 기본 위치로 찾음.
  const defaultOverlay = path.join(adapterDir, 'proposals', proposalId, 'server', 'routes-overlay.js');
  const hasDefaultOverlay = fs.existsSync(defaultOverlay);
  const metaPath = path.join(adapterDir, 'proposals', `${proposalId}.json`);
  const meta = {
    id: proposalId,
    name: proposalName ?? proposalId,
    note: proposalNote ?? '',
    builds: Object.fromEntries(LANE_IDS.map((id) => [id, `/proposals/${proposalId}/${id}/index.html`])),
    serverPatch: proposalServerPatch ? path.basename(proposalServerPatch) : (hasDefaultOverlay ? 'routes-overlay.js' : null),
    serverOverlay: hasDefaultOverlay || !!proposalServerPatch,
    _createdAt: new Date().toISOString(),
  };
  fs.mkdirSync(path.dirname(metaPath), { recursive: true });
  fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2) + '\n', 'utf8');
  console.log(`[assemble][proposal] 메타 기록: ${metaPath}`);
  process.exit(0);
}

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });
console.log(`[assemble] 출력: ${outDir}`);

// ── 도우미 ─────────────────────────────────────────────────────────────────────
function copyDir(src, dest) {
  if (!fs.existsSync(src)) return false;
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDir(s, d);
    } else {
      fs.copyFileSync(s, d);
    }
  }
  return true;
}

function rewriteHtmlBase(htmlPath, base, app) {
  if (!fs.existsSync(htmlPath)) return;
  let html = fs.readFileSync(htmlPath, 'utf8');
  // 레인별 레거시 절대 경로 정규화 (매니페스트에 선언된 경우만).
  const legacyPrefix = app?.mountPath && app.mountPath !== '/' + base + '/' ? app.mountPath : null;
  if (legacyPrefix) {
    const nested = legacyPrefix.replace(/\/$/, '') + '/' + app.id + '/';
    html = html.replace(new RegExp(escapeReg(nested), 'g'), `/${base}/`);
    html = html.replace(new RegExp(escapeReg(legacyPrefix), 'g'), `/${base}/`);
  } else {
    html = html.replace(/\/_expo\//g, `/${base}/_expo/`);
    html = html.replace(/\/favicon\.ico/g, `/${base}/favicon.ico`);
  }

  // preload 네트워크 재작성 (매니페스트 선언된 때만 — 외부 호스트 → 동일 오리진).
  const PRELOAD = preloadOf(app);
  const rewrites = Array.isArray(PRELOAD?.hostnames_to_rewrite) ? PRELOAD.hostnames_to_rewrite : [];
  const lsSetters = Array.isArray(PRELOAD?.localStorage_set) ? PRELOAD.localStorage_set : [];
  const lsLines = lsSetters.map((p) =>
    `      localStorage.setItem(${JSON.stringify(p.key)}, ${JSON.stringify(p.value)});`
  ).join('\n');
  const preload = `  <script>
  (function(){
    try {
${lsLines}
    } catch(_) {}
    var REWRITE = ${JSON.stringify(rewrites)};
    function rewrite(url){
      try {
        if (typeof url !== 'string' || !/^https?:\\/\\//i.test(url)) return url;
        var u = new URL(url);
        if (REWRITE.indexOf(u.hostname) !== -1) return u.pathname + u.search + u.hash;
      } catch(_){}
      return url;
    }
    var _fetch = window.fetch.bind(window);
    window.fetch = function(input, init){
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
      } catch(_){}
      return _fetch(input, init);
    };
    var _open = XMLHttpRequest.prototype.open;
    XMLHttpRequest.prototype.open = function(method, url){
      var args = Array.prototype.slice.call(arguments);
      args[1] = rewrite(url);
      return _open.apply(this, args);
    };
    window.__SIM_BASE__ = ${JSON.stringify('/' + base + '/')};
  })();
  </script>
  <script src="/vendor/html-to-image.js"></script>
  <script src="/bridge.js" data-app="${base}"></script>
`;
  html = html.replace('</head>', preload + '</head>');
  fs.writeFileSync(htmlPath, html, 'utf8');
}

function escapeReg(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// ── 각 레인 dist 복사 ─────────────────────────────────────────────────────────
for (const app of (config.apps ?? [])) {
  const srcDist = resolveLaneDist(app);
  const destDir = path.join(outDir, app.id);
  console.log(`[assemble][${app.id}] src: ${srcDist ?? '(unresolved)'}`);

  if (!srcDist || !fs.existsSync(srcDist)) {
    console.warn(`[assemble][${app.id}] dist 없음 — 건너뜀: ${srcDist}`);
    fs.mkdirSync(destDir, { recursive: true });
    fs.writeFileSync(path.join(destDir, 'index.html'), `<html><body>dist missing: ${srcDist}</body></html>`);
    continue;
  }

  copyDir(srcDist, destDir);
  const indexHtml = path.join(destDir, 'index.html');
  rewriteHtmlBase(indexHtml, app.id, app);
  console.log(`[assemble][${app.id}] 복사+base 재작성 완료`);
}

// ── 등록된 제안 빌드 복사 (adapter proposals/*.json 의 sourceDist 참조) ────────
{
  const propsAdapterDir = path.join(adapterDir, 'proposals');
  if (fs.existsSync(propsAdapterDir)) {
    for (const f of fs.readdirSync(propsAdapterDir).filter(x => x.endsWith('.json')).sort()) {
      const metaPath = path.join(propsAdapterDir, f);
      let meta;
      try { meta = JSON.parse(fs.readFileSync(metaPath, 'utf8')); } catch { continue; }
      const src = meta.sourceDist;
      if (!src) continue;
      const pid = meta.id ?? f.replace(/\.json$/, '');
      let allExist = true;
      const srcPaths = {};
      for (const id of LANE_IDS) {
        if (!src[id]) { allExist = false; break; }
        const sp = path.resolve(expandHome(src[id]));
        if (!fs.existsSync(sp)) { allExist = false; break; }
        srcPaths[id] = sp;
      }
      if (!allExist) {
        console.warn(`[assemble][proposal:${pid}] sourceDist 누락 — 건너뜀`);
        continue;
      }
      const propRoot = path.join(outDir, 'proposals', pid);
      fs.rmSync(propRoot, { recursive: true, force: true });
      fs.mkdirSync(propRoot, { recursive: true });
      for (const app of (config.apps ?? [])) {
        copyDir(srcPaths[app.id], path.join(propRoot, app.id));
        rewriteHtmlBase(path.join(propRoot, app.id, 'index.html'), `proposals/${pid}/${app.id}`, app);
      }
      console.log(`[assemble][proposal:${pid}] 복사·재작성 완료 (sourceDist)`);
    }
  }
}

// ── vendor 복사 (sim/core/bridge/vendor → outDir/vendor) ─────────────────────
const vendorSrc = path.resolve(REPO_ROOT, 'sim/core/bridge/vendor');
const vendorDest = path.join(outDir, 'vendor');
if (fs.existsSync(vendorSrc)) {
  fs.mkdirSync(vendorDest, { recursive: true });
  for (const f of fs.readdirSync(vendorSrc)) {
    fs.copyFileSync(path.join(vendorSrc, f), path.join(vendorDest, f));
  }
  console.log('[assemble] vendor 복사 완료');
}

// ── bridge.js 복사 ────────────────────────────────────────────────────────────
const bridgeDest = path.join(outDir, 'bridge.js');
const bridgeRelay = path.resolve(REPO_ROOT, 'sim/core/bridge/bridge.js');
if (fs.existsSync(bridgeRelay)) {
  fs.copyFileSync(bridgeRelay, bridgeDest);
  console.log('[assemble] bridge.js 복사 완료');
} else {
  console.warn('[assemble] bridge.js 없음 — 빈 파일');
  fs.writeFileSync(bridgeDest, '// bridge.js placeholder');
}

// ── 가짜 서버 번들 (선택) ─ core/server/* 와 adapter seed 가 있을 때만 생성 ───
const coreServerDir = path.resolve(REPO_ROOT, 'sim/core/server');
if (fs.existsSync(coreServerDir) && config.seed) {
  const seedPath = path.resolve(adapterDir, config.seed);
  const seedData = fs.existsSync(seedPath) ? fs.readFileSync(seedPath, 'utf8') : '{}';
  const serverBundle = `
// sim fake-server bundle — auto-generated by assemble.mjs
// DO NOT EDIT

export const seed = ${seedData};

export const interceptPrefixes = ${JSON.stringify(config.intercept ?? [])};

${fs.readFileSync(path.join(coreServerDir, 'store.js'), 'utf8').replace(/^export /gm, '')}
export { createStore };

${fs.readFileSync(path.join(coreServerDir, 'clock.js'), 'utf8').replace(/^export /gm, '')}
export { createClock };

${fs.readFileSync(path.join(coreServerDir, 'router.js'), 'utf8').replace(/^export /gm, '')}
export { createRouter };
`;
  fs.writeFileSync(path.join(outDir, 'server.mjs'), serverBundle);
  console.log('[assemble] server.mjs 번들 완료');
}

// ── dev-host.html 복사 ────────────────────────────────────────────────────────
const devHostSrc = path.resolve(REPO_ROOT, 'sim/core/build/dev-host.html');
if (fs.existsSync(devHostSrc)) {
  fs.copyFileSync(devHostSrc, path.join(outDir, 'dev-host.html'));
  console.log('[assemble] dev-host.html 복사 완료');
}

// ── 셸(설계심) 복사 ──────────────────────────────────────────────────────────
const shellSrc = path.resolve(REPO_ROOT, 'sim/core/shell');
const shellDest = path.join(outDir, 'shell');
if (fs.existsSync(shellSrc)) {
  copyDir(shellSrc, shellDest);
  const testsDir = path.join(shellDest, '__tests__');
  if (fs.existsSync(testsDir)) fs.rmSync(testsDir, { recursive: true, force: true });
  console.log('[assemble] 셸 복사 완료');
}

// ── sim.zip 생성 (outDir 바깥에 둬서 리포 안 들어가게) ────────────────────────
const zipPath = path.join(path.dirname(outDir), `${path.basename(outDir)}.zip`);
try {
  fs.rmSync(zipPath, { force: true });
  execSync(`zip -r "${zipPath}" "${path.basename(outDir)}" -x "*.DS_Store"`, {
    stdio: 'pipe',
    cwd: path.dirname(outDir),
  });
  const zipSizeMB = (fs.statSync(zipPath).size / 1024 / 1024).toFixed(1);
  console.log(`[assemble] sim.zip 완료: ${zipPath} (${zipSizeMB} MB)`);
} catch (e) {
  console.warn('[assemble] zip 실패:', e.message);
}

console.log('[assemble] 완료');
