#!/usr/bin/env node
/**
 * sim/core/build/make-test-proposal.mjs
 * E2E 전환 테스트용 — 지금 코드 빌드를 복사해 index.html 상단에 띠 하나만 추가한
 * "test-fake-v1" 제안을 만든다. 레인 구성은 매니페스트에서 읽는다 (A4 유지).
 *
 * 사용:
 *   node sim/core/build/make-test-proposal.mjs <adapter-dir>
 *
 * 전제: node sim/core/build/assemble.mjs <adapter-dir> 가 먼저 돌아서 OUT_DIR/<laneId>/
 * 가 있어야 한다.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { execFileSync } from 'child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../../..');
const HOME = process.env.HOME ?? process.env.USERPROFILE ?? '';

function firstAdapter() {
  const appsRoot = path.resolve(REPO_ROOT, 'sim/apps');
  if (!fs.existsSync(appsRoot)) return null;
  for (const name of fs.readdirSync(appsRoot).sort()) {
    const dir = path.join(appsRoot, name);
    if (fs.statSync(dir).isDirectory() && fs.existsSync(path.join(dir, 'sim.config.json'))) return dir;
  }
  return null;
}

const args = process.argv.slice(2);
const adapterArg = args.find((a) => !a.startsWith('--'));
let adapterDir = null;
if (adapterArg) {
  const candidates = [path.resolve(REPO_ROOT, adapterArg), path.resolve(REPO_ROOT, 'sim', adapterArg)];
  adapterDir = candidates.find((p) => fs.existsSync(p));
} else {
  adapterDir = firstAdapter();
}
if (!adapterDir) {
  console.error('[make-test-proposal] 어댑터 디렉토리 없음');
  process.exit(1);
}
const config = JSON.parse(fs.readFileSync(path.join(adapterDir, 'sim.config.json'), 'utf8'));
const OUT_DIR = process.env.SIM_OUT
  ? path.resolve(process.env.SIM_OUT)
  : path.resolve(HOME, 'curiocity-live/sim-out', config.id);

function expandHome(p) {
  if (!p) return p;
  if (p.startsWith('~')) return path.join(HOME, p.slice(1));
  return p;
}

function resolveLaneDist(app) {
  if (app.dist_env && process.env[app.dist_env]) return path.resolve(process.env[app.dist_env]);
  if (config.dist_env?.[app.id] && process.env[config.dist_env[app.id]]) {
    return path.resolve(process.env[config.dist_env[app.id]]);
  }
  if (config.dist_default?.[app.id]) return path.resolve(expandHome(config.dist_default[app.id]));
  if (app.dist) return path.join(adapterDir, app.dist);
  return null;
}

const tmp = fs.mkdtempSync('/tmp/sim-fake-proposal-');

function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, e.name);
    const d = path.join(dst, e.name);
    if (e.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

function injectBanner(htmlPath, text) {
  const html = fs.readFileSync(htmlPath, 'utf8');
  const marker = `<div data-testid-proposal-marker="test-fake-v1" style="position:fixed;top:0;left:0;right:0;z-index:999999;background:#E2A100;color:#1C1C1A;padding:4px 8px;font-size:11px;font-weight:700;text-align:center;">PROPOSAL test-fake-v1 · ${text}</div>`;
  const next = html.replace('<body>', '<body>' + marker);
  fs.writeFileSync(htmlPath, next);
}

const laneArgs = [];
for (const app of (config.apps ?? [])) {
  const src = resolveLaneDist(app);
  if (!src || !fs.existsSync(src)) {
    console.error(`[make-test-proposal] 레인 ${app.id} dist 없음: ${src}`);
    process.exit(1);
  }
  const dst = path.join(tmp, app.id);
  copyDir(src, dst);
  injectBanner(path.join(dst, 'index.html'), (app.label || app.id) + ' 가짜 제안');
  laneArgs.push(`--lane-dist-${app.id}`, dst);
}

console.log('[make-test-proposal] tmp=' + tmp);

execFileSync(process.execPath, [
  path.join(REPO_ROOT, 'sim/core/build/assemble.mjs'),
  path.relative(REPO_ROOT, adapterDir),
  '--proposal', 'test-fake-v1',
  '--name', '테스트 가짜 제안 v1',
  '--note', '지금 코드 빌드 복사본 · 상단 띠 1개',
  ...laneArgs,
], { stdio: 'inherit' });

fs.rmSync(tmp, { recursive: true, force: true });
console.log('[make-test-proposal] 완료 — OUT_DIR=' + OUT_DIR);
