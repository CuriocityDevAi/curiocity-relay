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

function rewriteHtmlBase(htmlPath, base) {
  // <link href="/_expo/ → <link href="/base/_expo/
  // <script src="/_expo/ → <script src="/base/_expo/
  // 절대 경로(/assets/, /_expo/) → 상대 경로 (./assets/, ./_expo/)
  if (!fs.existsSync(htmlPath)) return;
  let html = fs.readFileSync(htmlPath, 'utf8');
  // /_expo/ → /base/_expo/
  html = html.replace(/\/_expo\//g, `/${base}/_expo/`);
  // /assets/ → /base/assets/ (favicon 등)
  html = html.replace(/\/favicon\.ico/g, `/${base}/favicon.ico`);
  // window.__BASE_PATH__ 주입 (런타임 경로 보정용)
  html = html.replace('</head>', `  <script>window.__SIM_BASE__ = "/${base}/";</script>\n</head>`);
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
  const indexHtml = path.join(destDir, 'index.html');
  rewriteHtmlBase(indexHtml, appId);
  console.log(`[assemble][${appId}] base path 재작성 완료`);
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
const posRoutesPath = path.resolve(adapterDir, 'server/pos/index.js');
const cdRoutesPath = path.resolve(adapterDir, 'server/cd/routes.js');
const snapshotsPath = path.resolve(adapterDir, 'server/cd/snapshots.js');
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
