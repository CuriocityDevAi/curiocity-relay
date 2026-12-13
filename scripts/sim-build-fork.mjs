#!/usr/bin/env node
// scripts/sim-build-fork.mjs — M3-1203-N
//
// 쉬운 말:
//   설계심을 띄우기 직전, POS 앱(=fork 저장소) 이 최신 origin/master 로 되어
//   있는지 확인하고, 그 sha 로 만든 dist 가 캐시에 없으면 web export 로 다시
//   굽는다. 같은 sha dist 가 이미 있으면 빌드는 건너뛴다(빠르게).
//
// 설계 요점(A4 유지):
//   · 어떤 앱·어떤 리포인지는 매니페스트(sim.config.json) build_sources 만 안다.
//   · 코어 스크립트는 "block 을 읽고 실행"만 한다 (MEROS 하드코드 0).
//   · 다른 앱도 build_sources 를 선언하면 같은 규약으로 재사용 가능.
//
// 사용법:
//   node scripts/sim-build-fork.mjs <app-id> [--lane pos] [--port 8095]
//
//   stdout : "export SIM_POS_DIST=... SIM_POS_SHA=..." 형태(공백 구분)
//            셸 스크립트에서 `eval "$(node ...)"` 로 환경 주입.
//   stderr : 사람 읽기용 진행 로그 (▶ ⏭ ✓).
//   sidecar: ~/.hub-runner/sim-build/p${port}-fork.json — serve.mjs 가 이 파일을
//            읽어 /sim-config.json 에 build_info 로 끌어올리고 shell 배지가 쓴다.
//
// 종료 코드: 0 ok · 비 0 fail-loud.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, execSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const HOME = process.env.HOME ?? process.env.USERPROFILE ?? '';

function expand(p) {
  if (!p) return p;
  if (p.startsWith('~')) return path.join(HOME, p.slice(1));
  return p.replace(/\$\{HOME\}/g, HOME);
}

function sh(cmd, opts = {}) {
  const out = execSync(cmd, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], ...opts });
  return typeof out === 'string' ? out.trim() : '';
}

function parseArgs(argv) {
  const out = { appId: null, lane: null, port: '8095', forkRef: null, storepportRef: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--lane') out.lane = argv[++i];
    else if (a === '--port') out.port = argv[++i];
    else if (a === '--fork-ref') out.forkRef = argv[++i];
    else if (a === '--storeport-ref') out.storepportRef = argv[++i];
    else if (!a.startsWith('-') && !out.appId) out.appId = a;
  }
  return out;
}

export function loadConfig(appId) {
  const cfgPath = path.resolve(REPO_ROOT, 'sim/apps', appId, 'sim.config.json');
  if (!fs.existsSync(cfgPath)) throw new Error(`sim.config.json 없음: ${cfgPath}`);
  return JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
}

// 캐시 경로 — sha7 별 dist 격리. 다른 앱도 같은 규약.
export function cacheDirFor(spec, appId, laneId, sha7) {
  const base = expand(spec.dist_cache);
  return path.join(base, appId, laneId, sha7);
}

// 재빌드 필요 여부 — 캐시에 index.html 과 _expo 가 있어야 "쓸만한 dist" 로 본다.
export function isCachedBuild(cacheDir) {
  if (!fs.existsSync(cacheDir)) return false;
  if (!fs.existsSync(path.join(cacheDir, 'index.html'))) return false;
  // Expo web export 는 _expo 폴더에 번들을 둔다. 둘 중 하나는 있어야 함.
  const expo = path.join(cacheDir, '_expo');
  const bundles = path.join(cacheDir, 'bundles');
  return fs.existsSync(expo) || fs.existsSync(bundles);
}

/**
 * 빌드에 빠진 화면 파일 — 그 SHA 의 spec.routes 폴더에 있는 화면이 번들의 화면 목록에 다 있어야 한다 (M3-1213-I).
 * 빈 앱도 index.html 은 있고 빌드는 "성공"한다. routes 선언이 없는 앱은 확인하지 않는다.
 */
export function missingScreens({ spec, mirror, sha, dist }) {
  if (!spec.routes) return [];
  const files = execFileSync('git', ['-C', mirror, 'ls-tree', '-r', '--name-only', sha, '--', spec.routes + '/'], { encoding: 'utf8' })
    .split('\n').map((f) => path.posix.relative(spec.routes, f)).filter((f) => /\.[jt]sx?$/.test(f) && !/\+(api|html|native-intent)\.|\.(ios|android|native|d)\./.test(f));
  if (!files.length) throw new Error(`화면 폴더가 비었음: ${spec.routes}@${sha.slice(0, 7)}`);
  const js = fs.readdirSync(dist, { recursive: true }).filter((f) => f.endsWith('.js')).map((f) => fs.readFileSync(path.join(dist, f), 'utf8'));
  return files.filter((f) => !js.some((t) => t.includes(`"./${f}"`)));
}

// local_mirror 가 git 저장소면 그걸 upstream 으로 삼고, 아니면 repo URL 로 clone.
function ensureMirror(spec) {
  const mirror = expand(spec.local_mirror);
  if (mirror && fs.existsSync(path.join(mirror, '.git'))) {
    return mirror; // Kyu 가 이미 쓰는 fork clone — fetch 만 한다.
  }
  // mirror 없으면 worktree 베이스로 쓸 수 없다. 설계심 전용 베어 클론을 만든다.
  const bare = path.join(expand(spec.dist_cache), '.mirror.git');
  if (!fs.existsSync(bare)) {
    process.stderr.write(`▶ fork 베어 클론 생성: ${bare}\n`);
    fs.mkdirSync(path.dirname(bare), { recursive: true });
    sh(`git clone --bare ${spec.repo} ${bare}`, { stdio: ['ignore', 'inherit', 'inherit'] });
  }
  return bare;
}

// 설계심 전용 worktree 체크아웃.
function ensureWorktree(spec, mirror, sha) {
  const wt = expand(spec.worktree);
  fs.mkdirSync(path.dirname(wt), { recursive: true });

  if (fs.existsSync(path.join(wt, '.git'))) {
    // 이미 있으면 그 sha 로 detach.
    try {
      sh(`git -C ${wt} fetch --quiet ${mirror} ${spec.ref.replace(/^origin\//, '')}`);
    } catch { /* mirror 가 베어라 ref 이름이 다를 수 있음 */ }
    sh(`git -C ${wt} checkout --detach ${sha}`);
    return wt;
  }

  // 없으면 신규 생성 — mirror 가 bare 면 --bare 리포에서 worktree add 를 쓴다.
  process.stderr.write(`▶ 설계심 전용 worktree 생성: ${wt}\n`);
  sh(`git -C ${mirror} worktree add --detach ${wt} ${sha}`, { stdio: ['ignore', 'inherit', 'inherit'] });
  return wt;
}

// 캐시 적중 여부를 포함한 결과 객체. 셸 배지는 stale 를 빨강으로 쓴다.
// refOverride: --fork-ref / --storeport-ref 로 spec.ref 를 덮는다. 없으면 spec.ref 사용.
export async function buildLane({ appId, laneId, spec, port, refOverride }) {
  const mirror = ensureMirror(spec);

  // 1) upstream fetch — 최신 ref 로 sha 해석. refOverride 는 "origin/" 정규화.
  const effectiveRef = refOverride
    ? (refOverride.startsWith('origin/') ? refOverride : `origin/${refOverride}`)
    : spec.ref;
  const effectiveBranch = effectiveRef.replace(/^origin\//, '');

  process.stderr.write(`▶ fetch ${mirror} ${effectiveRef}\n`);
  try {
    sh(`git -C ${mirror} fetch --quiet origin ${effectiveBranch}`);
  } catch (e) {
    process.stderr.write(`⚠ fetch 실패(계속): ${e.message}\n`);
  }
  const originSha  = sh(`git -C ${mirror} rev-parse ${effectiveRef}`);
  const originSha7 = originSha.slice(0, 7);
  const cacheDir = cacheDirFor(spec, appId, laneId, originSha7);

  let cached = false;
  let built  = false;
  let buildMs = 0;
  process.stderr.write(`▶ 캐시 키: sha=${originSha7} · 브랜치=${effectiveBranch}\n`);
  const lost = isCachedBuild(cacheDir) ? missingScreens({ spec, mirror, sha: originSha, dist: cacheDir }) : null;
  if (lost?.length) process.stderr.write(`⚠ 저장된 빌드가 비었음(화면 ${lost.length}개 없음) — 다시 굽는다: ${cacheDir}\n`);
  if (lost?.length === 0) {
    process.stderr.write(`⏭  dist 캐시 히트 — 빌드 생략: ${cacheDir}\n`);
    cached = true;
  } else {
    process.stderr.write(`▶ 캐시 미스 — 빌드 시작 (${effectiveBranch}@${originSha7})\n`);
    // 2) worktree 최신화 — 그 sha 로 체크아웃.
    const wt = ensureWorktree(spec, mirror, originSha);

    // build_cwd: 모노레포 앱처럼 서브디렉토리에서 build/install 이 필요한 경우.
    // 없으면 wt 루트. node_modules 체크·심볼릭·install 모두 buildDir 기준으로 동작.
    const buildDir = spec.build_cwd ? path.join(wt, spec.build_cwd) : wt;
    const nmDir    = path.join(buildDir, 'node_modules');
    const mirrorBase = spec.local_mirror ? expand(spec.build_cwd
      ? path.join(spec.local_mirror, spec.build_cwd)
      : spec.local_mirror) : '';

    // 3) node_modules 없으면 install — local_mirror 에 이미 있으면 심볼릭으로 재사용.
    if (!fs.existsSync(nmDir)) {
      const mirrorNm = mirrorBase ? path.join(mirrorBase, 'node_modules') : '';
      if (mirrorNm && fs.existsSync(mirrorNm)) {
        process.stderr.write(`▶ node_modules 심볼릭: ${mirrorNm} → ${nmDir}\n`);
        fs.mkdirSync(path.dirname(nmDir), { recursive: true });
        try { fs.symlinkSync(mirrorNm, nmDir); } catch { /* fallback to install */ }
      }
      if (!fs.existsSync(nmDir) && spec.install_cmd) {
        process.stderr.write(`▶ ${spec.install_cmd} (최초 1회)\n`);
        sh(spec.install_cmd, { cwd: buildDir, stdio: ['ignore', 2, 2] });
      }
    }

    // 4) build — 첫 빌드 시간 로그.
    // stdout → fd 2(stderr): 외부 $() 캡처 오염 방지(eval 혼입 버그 수정).
    process.stderr.write(`▶ ${spec.build_cmd}\n`);
    const _buildStart = Date.now();
    // Metro 캐시($TMPDIR/metro-cache)는 전에 구운 폴더의 화면 경로를 기억한다 — 그 폴더가 지워졌으면 화면 없는 앱이 나온다.
    // 그래서 빌드에만 빈 임시 폴더를 준다. 이 프로세스의 TMPDIR 은 그대로 둔다(포트 잠금이 거기 있다).
    const buildTmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sim-build-'));
    try {
      sh(spec.build_cmd, { cwd: buildDir, stdio: ['ignore', 2, 2], env: { ...process.env, TMPDIR: buildTmp } });
    } finally {
      fs.rmSync(buildTmp, { recursive: true, force: true, maxRetries: 5 });
    }
    buildMs = Date.now() - _buildStart;
    process.stderr.write(`▶ 빌드 완료 (${(buildMs / 1000).toFixed(0)}초)\n`);

    const outSrc = path.resolve(wt, spec.output);
    if (!fs.existsSync(path.join(outSrc, 'index.html'))) {
      throw new Error(`빌드가 비었음 — 산출물에 index.html 이 없음: ${outSrc}`);
    }

    const gone = missingScreens({ spec, mirror, sha: originSha, dist: outSrc });
    if (gone.length) throw new Error(`빌드가 비었음 — ${laneId}@${originSha7} 의 화면 ${gone.length}개가 빠짐 (${gone.slice(0, 3).join(' · ')}) · 저장하지 않음`);

    // 5) 캐시로 복사(원자적 — 임시 폴더 → rename).
    const tmp = cacheDir + '.tmp';
    fs.rmSync(tmp, { recursive: true, force: true });
    fs.mkdirSync(path.dirname(cacheDir), { recursive: true });
    copyDir(outSrc, tmp);
    fs.rmSync(cacheDir, { recursive: true, force: true });
    fs.renameSync(tmp, cacheDir);
    built = true;
    process.stderr.write(`✓ dist 캐시 완료: ${cacheDir}\n`);
  }

  // "stale" = 사용 dist sha ≠ origin sha. 성공 경로에서는 항상 같으므로 false.
  const distSha7 = originSha7;
  return {
    laneId,
    sha7: distSha7,
    origin_sha7: originSha7,
    branch: effectiveBranch,
    stale: distSha7 !== originSha7,
    cached,
    built,
    buildMs,
    dist: cacheDir,
    dist_env: spec.dist_env,
    sha_env: spec.sha_env,
  };
}

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

export function writeSidecar({ port, lanes }) {
  const dir = path.join(HOME, '.hub-runner', 'sim-build');
  fs.mkdirSync(dir, { recursive: true });
  const fp = path.join(dir, `p${port}-fork.json`);
  const byLane = Object.fromEntries(lanes.map((l) => [l.laneId, l]));
  fs.writeFileSync(fp, JSON.stringify({ at: new Date().toISOString(), lanes: byLane }, null, 2) + '\n');
  fs.chmodSync(fp, 0o600);
  return fp;
}

async function main() {
  const { appId, lane: onlyLane, port, forkRef, storepportRef } = parseArgs(process.argv.slice(2));
  if (!appId) {
    process.stderr.write('사용: node scripts/sim-build-fork.mjs <app-id> [--lane pos] [--port 8095] [--fork-ref <ref>] [--storeport-ref <ref>]\n');
    process.exit(2);
  }
  const cfg = loadConfig(appId);
  const sources = cfg.build_sources ?? null;
  if (!sources || Object.keys(sources).length === 0) {
    process.stderr.write(`▶ ${appId}: build_sources 선언 없음 — 아무것도 안 함 (A4)\n`);
    return;
  }
  const laneIds = onlyLane ? [onlyLane] : Object.keys(sources);
  const results = [];
  let anyFailed = false;
  for (const laneId of laneIds) {
    const spec = sources[laneId];
    if (!spec) throw new Error(`build_sources.${laneId} 없음`);
    // pos 레인은 --fork-ref, cd 레인은 --storeport-ref 로 ref 덮기.
    const refOverride = laneId === 'pos' ? (forkRef ?? null) : laneId === 'cd' ? (storepportRef ?? null) : null;
    try {
      const r = await buildLane({ appId, laneId, spec, port, refOverride });
      results.push(r);
    } catch (e) {
      anyFailed = true;
      const errMsg = (e.message || String(e)).split('\n')[0];
      process.stderr.write(`✗ 빌드 실패 (${laneId}): ${errMsg}\n`);
      // 실패 사이드카용 sha — 미러에서 best-effort 조회.
      let attemptedSha7 = 'unknown';
      try {
        const mirror = ensureMirror(spec);
        attemptedSha7 = sh(`git -C ${mirror} rev-parse ${spec.ref}`).slice(0, 7);
      } catch { /* ignore */ }
      results.push({
        laneId,
        sha7: attemptedSha7,
        origin_sha7: attemptedSha7,
        branch: null,
        stale: true,
        error: errMsg,
        cached: false,
        built: false,
        buildMs: 0,
        dist: null,
        dist_env: spec.dist_env,
        sha_env: spec.sha_env,
      });
    }
  }
  const sidecar = writeSidecar({ port, lanes: results });
  process.stderr.write(`▶ build sidecar: ${sidecar}\n`);
  // stdout — eval 로 환경에 주입 (성공 레인만). branch 도 함께 export.
  const exports = [];
  for (const r of results) {
    if (!r.error && r.dist_env) exports.push(`${r.dist_env}=${JSON.stringify(r.dist)}`);
    if (!r.error && r.sha_env)  exports.push(`${r.sha_env}=${JSON.stringify(r.sha7)}`);
    if (!r.error && r.branch) {
      if (r.laneId === 'pos') exports.push(`SIM_POS_BRANCH=${JSON.stringify(r.branch)}`);
      if (r.laneId === 'cd')  exports.push(`SIM_CD_BRANCH=${JSON.stringify(r.branch)}`);
    }
  }
  if (exports.length > 0) process.stdout.write('export ' + exports.join(' ') + '\n');
  if (anyFailed) process.exit(1);
}

const isDirect = import.meta.url === `file://${process.argv[1]}` ||
  import.meta.url.endsWith(path.basename(process.argv[1] ?? ''));
if (isDirect) {
  main().catch((e) => { process.stderr.write('✗ ' + (e.message || String(e)) + '\n'); process.exit(1); });
}
