#!/usr/bin/env node
// sim/core/build/make-test-proposal.mjs
// M0-1130-AH G4 E2E 전환 테스트용 — 지금 코드 빌드를 복사해 index.html 상단에 눈에 띄는 띠 하나만 추가한 "test-fake-v1" 제안을 만든다.
//
// 사용:
//   node sim/core/build/make-test-proposal.mjs
//
// 전제: node sim/core/build/assemble.mjs apps/meros-pos-cd 이 먼저 실행되어 OUT_DIR/{pos,cd} 가 있어야 한다.

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { execFileSync } from 'child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../../..');
const HOME = process.env.HOME ?? process.env.USERPROFILE ?? '';
const OUT_DIR = process.env.SIM_OUT
  ? path.resolve(process.env.SIM_OUT)
  : path.resolve(HOME, 'curiocity-live/sim-out/meros-pos-cd');

const posSrc = process.env.SIM_POS_DIST ?? path.resolve(HOME, 'curiocity-live/M1-1130-S/dist');
const cdSrc  = process.env.SIM_CD_DIST  ?? path.resolve(HOME, 'curiocity-live/G-S1-1130N/apps/customer-display/dist');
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

const posDst = path.join(tmp, 'pos');
const cdDst  = path.join(tmp, 'cd');
copyDir(posSrc, posDst);
copyDir(cdSrc,  cdDst);
injectBanner(path.join(posDst, 'index.html'), 'POS 가짜 제안');
injectBanner(path.join(cdDst,  'index.html'), 'CD 가짜 제안');

console.log('[make-test-proposal] tmp=' + tmp);

execFileSync(process.execPath, [
  path.join(REPO_ROOT, 'sim/core/build/assemble.mjs'),
  'apps/meros-pos-cd',
  '--proposal', 'test-fake-v1',
  '--name', '테스트 가짜 제안 v1',
  '--note', '지금 코드 빌드 복사본 · 상단 띠 1개 (G4 전환 E2E 용)',
  '--pos-dist', posDst,
  '--cd-dist',  cdDst,
], { stdio: 'inherit' });

fs.rmSync(tmp, { recursive: true, force: true });
console.log('[make-test-proposal] 완료 — OUT_DIR=' + OUT_DIR);
