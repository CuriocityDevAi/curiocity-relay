#!/usr/bin/env node
/**
 * sim/core/build/assemble.mjs
 * 사용법: node sim/core/build/assemble.mjs apps/meros-pos-cd [--out dist/sim]
 *
 * 1. 어댑터 sim.config.json 읽기
 * 2. 각 앱 dist 복사: pos → dist/sim/pos/, cd → dist/sim/cd/
 *    POS _expo 절대 경로(/\_expo/...)를 하위 경로(/pos/\_expo/...)로 재작성
 *    CD  _expo 절대 경로(/\_expo/...)를 하위 경로(/cd/\_expo/...)로 재작성
 * 3. bridge.js 복사 → dist/sim/bridge.js
 * 4. 가짜 서버 번들 → dist/sim/server.mjs (core + adapter routes + seed)
 * 5. dev-host.html → dist/sim/dev-host.html
 * 6. dist/sim.zip 생성
 *
 * 환경변수:
 *   SIM_POS_DIST   POS dist 경로 (기본: config.apps[pos].dist 경로 → 없으면 ~/curiocity-live/M1-1130-S/dist)
 *   SIM_CD_DIST    CD  dist 경로 (기본: config.apps[cd].dist 경로  → 없으면 빌드 필요)
 *   SIM_OUT        출력 경로     (기본: ~/curiocity-live/sim-out/<adapter_id>)
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../../..');

// ── 인수 파싱 ─────────────────────────────────────────────────────────────────
const args = process.argv.slice(2);
const adapterArg = args.find(a => !a.startsWith('--')) ?? 'apps/meros-pos-cd';
const outArgFull = args.find(a => a.startsWith('--out='));
const outIdx = args.indexOf('--out');
const outArg = outArgFull
  ? outArgFull.slice(6)
  : (outIdx >= 0 ? args[outIdx + 1] : null);

// M0-1130-AH G4: --proposal <id> 모드 — 제안용 추가 빌드를 OUT_DIR/proposals/<id>/ 로 넣는다.
// 메인 OUT_DIR 는 지우지 않고, 어댑터 proposals/<id>.json 메타파일을 생성/갱신한다.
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
const proposalPosDist = argVal('--pos-dist');
const proposalCdDist  = argVal('--cd-dist');
const proposalServerPatch = argVal('--server-patch');

// 어댑터 경로 해석 — 다음 순서로 시도:
//   1) REPO_ROOT/<arg>            (e.g. "sim/apps/meros-pos-cd")
//   2) REPO_ROOT/sim/<arg>        (e.g. "apps/meros-pos-cd")  ← 설계서 안내용
const adapterCandidates = [
  path.resolve(REPO_ROOT, adapterArg),
  path.resolve(REPO_ROOT, 'sim', adapterArg),
];
const adapterDir = adapterCandidates.find(p => fs.existsSync(p));
if (!adapterDir) {
  console.error(`[assemble] 어댑터 디렉토리 없음: ${adapterCandidates.join(' | ')}`);
  process.exit(1);
}

// ── sim.config.json 읽기 ──────────────────────────────────────────────────────
const configPath = path.join(adapterDir, 'sim.config.json');
if (!fs.existsSync(configPath)) {
  console.error(`[assemble] sim.config.json 없음: ${configPath}`);
  process.exit(1);
}
const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
console.log(`[assemble] 어댑터: ${config.id} — ${config.title}`);

// ── 출력 경로 ──────────────────────────────────────────────────────────────────
const HOME = process.env.HOME ?? process.env.USERPROFILE ?? '';
const defaultOut = path.resolve(HOME, 'curiocity-live/sim-out', config.id);
const outDir = outArg
  ? path.resolve(outArg)
  : (process.env.SIM_OUT
    ? path.resolve(process.env.SIM_OUT)
    : defaultOut);

// 소스 디렉토리 보호: adapterDir 하위를 절대 덮어쓰지 않는다
if (outDir === adapterDir || outDir.startsWith(adapterDir + path.sep)) {
  console.error(`[assemble] 오류: 출력 경로(${outDir})가 어댑터 소스와 겹침 — 중단`);
  process.exit(1);
}

// M0-1130-AH G4: --proposal 모드는 OUT_DIR 를 지우지 않고 proposals/<id>/ 서브디렉토리만 다룬다.
if (proposalId) {
  if (!fs.existsSync(outDir)) {
    console.error(`[assemble][proposal] OUT_DIR 가 없음: ${outDir} — 메인 빌드를 먼저 실행하세요`);
    process.exit(1);
  }
  if (!proposalPosDist || !proposalCdDist) {
    console.error('[assemble][proposal] --pos-dist 와 --cd-dist 가 필수입니다');
    process.exit(1);
  }
  const propRoot = path.join(outDir, 'proposals', proposalId);
  fs.rmSync(propRoot, { recursive: true, force: true });
  fs.mkdirSync(propRoot, { recursive: true });
  console.log(`[assemble][proposal] id=${proposalId} → ${propRoot}`);

  const specs = [
    { id: 'pos', src: path.resolve(proposalPosDist), dst: path.join(propRoot, 'pos'), base: `proposals/${proposalId}/pos` },
    { id: 'cd',  src: path.resolve(proposalCdDist),  dst: path.join(propRoot, 'cd'),  base: `proposals/${proposalId}/cd`,  rewriteCdLegacy: true },
  ];
  for (const s of specs) {
    if (!fs.existsSync(s.src)) {
      console.error(`[assemble][proposal][${s.id}] dist 없음: ${s.src}`);
      process.exit(1);
    }
    copyDir(s.src, s.dst);
    rewriteHtmlBase(path.join(s.dst, 'index.html'), s.base, { rewriteCdLegacy: !!s.rewriteCdLegacy });
    console.log(`[assemble][proposal][${s.id}] 복사+재작성 완료`);
  }

  // M0-1130-AI: server-patch 는 proposals/<id>/server/routes-overlay.js 를 기본 위치로 찾는다.
  //   `--server-patch` 는 명시 경로이지만 serve.mjs 는 기본 위치를 쓰므로 meta 에는
  //   basename 과 serverOverlay 플래그만 둔다. hasDefaultOverlay=true 면 shell 이
  //   "서버 overlay 로딩됨" 을 띠에 표시.
  const defaultOverlay = path.join(adapterDir, 'proposals', proposalId, 'server', 'routes-overlay.js');
  const hasDefaultOverlay = fs.existsSync(defaultOverlay);
  const metaPath = path.join(adapterDir, 'proposals', `${proposalId}.json`);
  const meta = {
    id: proposalId,
    name: proposalName ?? proposalId,
    note: proposalNote ?? '',
    builds: {
      pos: `/proposals/${proposalId}/pos/index.html`,
      cd:  `/proposals/${proposalId}/cd/index.html`,
    },
    serverPatch: proposalServerPatch ? path.basename(proposalServerPatch) : (hasDefaultOverlay ? 'routes-overlay.js' : null),
    serverOverlay: hasDefaultOverlay || !!proposalServerPatch,
    _createdAt: new Date().toISOString(),
  };
  fs.mkdirSync(path.dirname(metaPath), { recursive: true });
  fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2) + '\n', 'utf8');
  console.log(`[assemble][proposal] 메타 기록: ${metaPath}`);
  console.log('[assemble][proposal] 완료 — serve.mjs 재시작 없이도 반영됨 (sim-config 재읽음)');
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

function rewriteHtmlBase(htmlPath, base, options = {}) {
  // <link href="/_expo/ → <link href="/base/_expo/
  // <script src="/_expo/ → <script src="/base/_expo/
  // 절대 경로(/assets/, /_expo/) → 상대 경로 (./assets/, ./_expo/)
  if (!fs.existsSync(htmlPath)) return;
  let html = fs.readFileSync(htmlPath, 'utf8');
  // M0-1130-AH G4 + M0-1201-K: CD 소스 dist 는 mountPath `/customer-display-web/`
  //   가 박혀 있다. 제안 빌드는 `/customer-display-web/cd/` (중첩). 메인 CD 빌드는
  //   `/customer-display-web/` 이다. rewriteCdLegacy 가 true 면 둘 다 /${base}/ 로
  //   정규화한다. 이후의 `/_expo/`·`/favicon.ico` 치환은 **건너뛴다** — 이미 /base/
  //   prefix 가 붙었기에 다시 돌리면 `/${base}/${base}/_expo/` 로 이중 프리픽스가
  //   생긴다(기존 버그, 메인 CD 가 serve.mjs line 289 fallback 으로 가려지고 있었음).
  if (options.rewriteCdLegacy) {
    html = html.replace(/\/customer-display-web\/cd\//g, `/${base}/`);
    html = html.replace(/\/customer-display-web\//g, `/${base}/`);
  } else {
    // POS 경로: 소스 dist 가 /_expo/...·/favicon.ico 로 시작하므로 prefix 추가.
    html = html.replace(/\/_expo\//g, `/${base}/_expo/`);
    html = html.replace(/\/favicon\.ico/g, `/${base}/favicon.ico`);
  }

  // M0-1201-K: A2(바깥 세계) 허용 범위 사전 설정만 남긴다. apiKey · device_token ·
  //   가짜 seed ID 주입은 A3 위반(앱 동작 위조) 이므로 제거 — 번들은 포크 그대로,
  //   인증은 proxy 가 /admin/* 에 admin JWT 를 주입해 처리(http-proxy.mjs 기존 로직).
  //   남는 것: 서버 주소(설정) · 로그인 화면 프리필 이메일 · fetch/XHR 재작성(네트워크 목적지).
  const preload = `  <script>
  (function(){
    try {
      // 설정: POS 가 "어느 서버인지" 알게 함. apiKey 는 심지 않는다(A3).
      localStorage.setItem('meros.secureStorage.v1.medusaUrl', 'https://api.meros.id');
      // 로그인 화면 프리필(사용성) — 비밀/토큰 아님.
      localStorage.setItem('meros.secureStorage.v1.userEmail', 'demo@meros.id');
    } catch(_) {}
    var REWRITE = ['api.meros.id','admin.meros.id','admin.meros.co.id','api.meros.co.id'];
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
        // Medusa SDK 는 URL 객체를 전달 — string · URL · Request 세 가지 모두 대응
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
  <script src="/bridge.js" data-app="${base}"></script>
`;
  html = html.replace('</head>', preload + '</head>');
  fs.writeFileSync(htmlPath, html, 'utf8');
}

// ── 각 앱 dist 복사 ──────────────────────────────────────────────────────────
for (const app of config.apps) {
  const appId = app.id; // 'pos' | 'cd'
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
  console.log(`[assemble][${appId}] src: ${srcDist}`);

  if (!fs.existsSync(srcDist)) {
    console.warn(`[assemble][${appId}] dist 없음 — 건너뜀: ${srcDist}`);
    fs.mkdirSync(destDir, { recursive: true });
    fs.writeFileSync(path.join(destDir, 'index.html'), `<html><body>dist missing: ${srcDist}</body></html>`);
    continue;
  }

  copyDir(srcDist, destDir);
  console.log(`[assemble][${appId}] 복사 완료`);

  // index.html base path 재작성
  // M0-1201-K: CD 는 원본 dist 에 /customer-display-web/cd/_expo/... 절대 경로가
  //   박혀 있어 rewriteCdLegacy 가 필요하다. 지금은 serve.mjs line 289 가
  //   prefix strip 으로 가려주지만, 번들 자체가 /cd/_expo/... 로 나오게 해야
  //   serve.mjs 가 CD 경로를 "아는" 비대칭(경계 침범) 이 제거된다.
  const indexHtml = path.join(destDir, 'index.html');
  rewriteHtmlBase(indexHtml, appId, { rewriteCdLegacy: appId === 'cd' });
  console.log(`[assemble][${appId}] base path 재작성 완료`);
}

// ── 등록된 제안 빌드 복사 (M0-1201-B) ──────────────────────────────────────────
// proposals/*.json 중 sourceDist.pos / sourceDist.cd 를 가진 항목을 OUT_DIR/proposals/<id>/
// 로 복사한다. 이 단계가 없으면 OUT_DIR 재생성 때 proposals/ 가 함께 지워져 키 1 이
// "빌드 없음" 으로 떨어진다 (M0-1201-B 모티브 — switchPropIframes app.js:916-920).
//
// `--proposal` 하위 명령은 외부 빌드 대본에서 사용. 여기서는 등록된 메타만 보고 복사만 함.
{
  const propsAdapterDir = path.join(adapterDir, 'proposals');
  if (fs.existsSync(propsAdapterDir)) {
    for (const f of fs.readdirSync(propsAdapterDir).filter(x => x.endsWith('.json')).sort()) {
      const metaPath = path.join(propsAdapterDir, f);
      let meta;
      try { meta = JSON.parse(fs.readFileSync(metaPath, 'utf8')); } catch { continue; }
      const src = meta.sourceDist;
      if (!src?.pos || !src?.cd) continue;
      const pid = meta.id ?? f.replace(/\.json$/, '');
      const expandHome = (p) => p.startsWith('~') ? path.join(HOME, p.slice(1)) : p;
      const posSrc = path.resolve(expandHome(src.pos));
      const cdSrc = path.resolve(expandHome(src.cd));
      if (!fs.existsSync(posSrc) || !fs.existsSync(cdSrc)) {
        console.warn(`[assemble][proposal:${pid}] sourceDist 누락 — 건너뜀 (pos=${posSrc} cd=${cdSrc})`);
        continue;
      }
      const propRoot = path.join(outDir, 'proposals', pid);
      fs.rmSync(propRoot, { recursive: true, force: true });
      fs.mkdirSync(propRoot, { recursive: true });
      copyDir(posSrc, path.join(propRoot, 'pos'));
      rewriteHtmlBase(path.join(propRoot, 'pos', 'index.html'), `proposals/${pid}/pos`);
      copyDir(cdSrc, path.join(propRoot, 'cd'));
      rewriteHtmlBase(path.join(propRoot, 'cd', 'index.html'), `proposals/${pid}/cd`, { rewriteCdLegacy: true });
      console.log(`[assemble][proposal:${pid}] 복사·재작성 완료 (sourceDist)`);
    }
  }
}

// ── bridge.js 복사 ────────────────────────────────────────────────────────────
const bridgeSrc = path.resolve(HOME, 'curiocity-live/M1-1130-X/bridge.js');
const bridgeDest = path.join(outDir, 'bridge.js');
if (fs.existsSync(bridgeSrc)) {
  fs.copyFileSync(bridgeSrc, bridgeDest);
  console.log('[assemble] bridge.js 복사 완료');
} else {
  // relay repo 에 있는 bridge 사용
  const bridgeRelay = path.resolve(REPO_ROOT, 'sim/core/bridge/bridge.js');
  if (fs.existsSync(bridgeRelay)) {
    fs.copyFileSync(bridgeRelay, bridgeDest);
    console.log('[assemble] bridge.js (relay) 복사 완료');
  } else {
    console.warn('[assemble] bridge.js 없음 — 빈 파일');
    fs.writeFileSync(bridgeDest, '// bridge.js placeholder');
  }
}

// ── 가짜 서버 번들 (server.mjs) ───────────────────────────────────────────────
// core 모듈 + 어댑터 routes 를 하나의 self-contained ESM 파일로 번들
// Node.js 환경에서 실행 (dev-host.html 의 ServiceWorker-like inline server)
const coreServerDir = path.resolve(REPO_ROOT, 'sim/core/server');
// R-α2 (M3-1201-G): 가짜 adapter 라우트는 번들 템플릿에 interpolate 되지 않던
// dead ref — 가짜 서버(sim/apps/meros-pos-cd/server/**) 삭제와 함께 제거.
const seedPath = path.resolve(adapterDir, config.seed ?? 'seed/default.json');
const seedData = fs.existsSync(seedPath) ? fs.readFileSync(seedPath, 'utf8') : '{}';

// server.mjs: 브라우저에서 import 가능한 번들 (ES 모듈, 외부 deps 없음)
// 각 모듈을 inline 하고, dev-host.html 이 importScripts/import 로 사용
const serverBundle = `
// sim fake-server bundle — auto-generated by assemble.mjs
// DO NOT EDIT

export const seed = ${seedData};

export const interceptPrefixes = ${JSON.stringify(config.intercept ?? [])};

// ── store ──────────────────────────────────────────────────────────────────────
${fs.readFileSync(path.join(coreServerDir, 'store.js'), 'utf8').replace(/^export /gm, '')}
export { createStore };

// ── clock ─────────────────────────────────────────────────────────────────────
${fs.readFileSync(path.join(coreServerDir, 'clock.js'), 'utf8').replace(/^export /gm, '')}
export { createClock };

// ── router ────────────────────────────────────────────────────────────────────
${fs.readFileSync(path.join(coreServerDir, 'router.js'), 'utf8').replace(/^export /gm, '')}
export { createRouter };
`;

fs.writeFileSync(path.join(outDir, 'server.mjs'), serverBundle);
console.log('[assemble] server.mjs 번들 완료');

// ── dev-host.html 복사 ────────────────────────────────────────────────────────
const devHostSrc = path.resolve(REPO_ROOT, 'sim/core/build/dev-host.html');
if (fs.existsSync(devHostSrc)) {
  fs.copyFileSync(devHostSrc, path.join(outDir, 'dev-host.html'));
  console.log('[assemble] dev-host.html 복사 완료');
} else {
  console.warn('[assemble] dev-host.html 없음 — 나중에 추가');
}

// ── 셸(설계심) 복사 ──────────────────────────────────────────────────────────
const shellSrc = path.resolve(REPO_ROOT, 'sim/core/shell');
const shellDest = path.join(outDir, 'shell');
if (fs.existsSync(shellSrc)) {
  copyDir(shellSrc, shellDest);
  const testsDir = path.join(shellDest, '__tests__');
  if (fs.existsSync(testsDir)) fs.rmSync(testsDir, { recursive: true, force: true });
  console.log('[assemble] 셸 복사 완료');
} else {
  console.warn('[assemble] 셸 소스 없음:', shellSrc);
}

// ── sim.zip 생성 (outDir 바깥에 둬서 리포 안 들어가게) ────────────────────────
// 기본: <outDir>/../<outDir_name>.zip (예: ~/curiocity-live/sim-out/meros-pos-cd.zip)
const zipPath = path.join(path.dirname(outDir), `${path.basename(outDir)}.zip`);
try {
  fs.rmSync(zipPath, { force: true });
  execSync(`cd "${path.dirname(outDir)}" && zip -r "${zipPath}" "${path.basename(outDir)}" -x "*.DS_Store"`, {
    stdio: 'pipe',
  });
  const zipSizeMB = (fs.statSync(zipPath).size / 1024 / 1024).toFixed(1);
  console.log(`[assemble] sim.zip 완료: ${zipPath} (${zipSizeMB} MB)`);
} catch (e) {
  console.warn('[assemble] zip 실패:', e.message);
}

console.log('[assemble] 완료');
