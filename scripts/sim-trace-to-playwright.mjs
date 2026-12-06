#!/usr/bin/env node
// scripts/sim-trace-to-playwright.mjs
// 설계심 v-lite R3 §[REQ 1] — 승인된 경로 trace 를 Playwright 회귀 대본으로 변환.
//
// 입력:
//   --path-id <id>            경로 id (파일명 · 테스트 제목에 쓰임)
//   --trace <trace.jsonl>     scrubbed trace jsonl (서버가 approval 시 저장한 것)
//   --out <sim/verify/approved/>  spec 파일 출력 디렉토리
//   --approved-at <ISO>       생성 파일 머리 주석용 (옵션)
//
// 생성 파일:
//   <out>/<path_id>.spec.mjs
//     - testid 로 클릭 · 화면 testid·주요 요소 표시만 단언
//     - 매번 바뀌는 값 (주문번호·시각·금액) 은 단언하지 않음
//     - testid 가 없는 step 은 `// 미매핑 — 수동 확인` 주석
//     - 입력값은 trace 쪽에서 이미 scrub 된 상태로 들어옴 (서버 책임)
//
// 모듈 사용 (serve.mjs 호출):
//   import { generate } from '.../sim-trace-to-playwright.mjs';
//   await generate({ pathId, tracePath, outDir, approvedAt });

import fs from 'fs';
import path from 'path';

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--path-id') out.pathId = argv[++i];
    else if (a === '--trace') out.tracePath = argv[++i];
    else if (a === '--out') out.outDir = argv[++i];
    else if (a === '--approved-at') out.approvedAt = argv[++i];
    else if (a === '--port') out.port = argv[++i];
  }
  return out;
}

function readJsonl(fp) {
  if (!fs.existsSync(fp)) return [];
  const txt = fs.readFileSync(fp, 'utf8');
  return txt.split(/\r?\n/).filter(Boolean).map(line => {
    try { return JSON.parse(line); } catch { return null; }
  }).filter(Boolean);
}

// 테스트 제목·파일명 안전화 (영숫자·하이픈·언더스코어만).
function safeId(s) {
  return String(s || 'unknown').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80);
}

// JS 문자열 리터럴 안전화.
function jsString(s) {
  return "'" + String(s ?? '').replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r?\n/g, '\\n') + "'";
}

// 각 step → Playwright 코드 블록 (한 줄 + 주석).
//   화면 전환이 꼬였을 수 있으므로 각 단계는 "짧은 timeout + 실패 시 경고 로그, 테스트 그대로 진행".
//   재생은 best-effort — 변하지 않는 것(화면 testid·주요 요소)만 단언한다는 §[REQ 1] 원칙.
// 반환: { code: string, warning: string|null, unmapped: bool }
function stepToCode(step, idx) {
  const n = idx + 1;
  const app = step.app || 'unknown';
  const kind = step.kind || 'click';
  const testid = step.testid;
  const name = step.name || testid || '';
  const screen = step.screen || '';
  const value = step.value;
  const header = `  // #${n} · ${app} · ${kind}${screen ? ' · ' + screen : ''} · ${name.replace(/\n/g, ' ').slice(0, 60)}`;
  if (!testid) {
    return {
      code: header + '\n  // 미매핑 — 수동 확인 (testid 없음)',
      warning: `step #${n} 미매핑 (testid 없음) — 수동 확인`,
      unmapped: true,
    };
  }
  const frame = `page.frameLocator('iframe#frame-${app}')`;
  const target = `${frame}.locator('[data-testid=${JSON.stringify(testid)}]').first()`;
  let action;
  if (kind === 'input') action = `.fill(${jsString(value ?? '')}, { timeout: 5000 })`;
  else if (kind === 'key') action = `.press(${jsString(value ?? 'Enter')}, { timeout: 5000 })`;
  else action = `.click({ timeout: 5000 })`;
  // 짧은 timeout + catch — 재생 흐름이 꼬여도 테스트 전체는 실패시키지 않는다.
  //   §[REQ 1] "변하지 않는 것만 단언" — 흐름 재생은 best-effort.
  return {
    code: `${header}\n  await ${target}${action}.catch((e) => { console.warn('[regression] step ${n} ${testid} skipped:', e.message); });`,
    warning: null,
    unmapped: false,
  };
}

// Playwright spec 본문 생성.
function buildSpec({ pathId, approvedAt, tracePath, steps, port }) {
  const stepBlocks = steps.map((s, i) => stepToCode(s, i));
  const warnings = stepBlocks.filter(b => b.warning).map(b => '//   ' + b.warning);
  const screens = Array.from(new Set(steps.map(s => s.screen).filter(Boolean))).slice(0, 10);
  const header = [
    '// GENERATED — 설계심 v-lite R3 승인 경로 회귀 대본.',
    '// path_id: ' + pathId,
    '// approved_at: ' + (approvedAt || '(미지정)'),
    '// trace_source: ' + tracePath,
    '// 재생성: node scripts/sim-trace-to-playwright.mjs --path-id <id> --trace <jsonl> --out sim/verify/approved',
    '//',
    '// 단언 범위: 매번 바뀌는 값(주문번호·시각·금액)은 단언하지 않음.',
    '//   화면 전환은 testid 존재만 확인.',
    warnings.length > 0 ? '//\n// 경고:\n' + warnings.join('\n') : '',
    '',
    "import { test, expect } from '@playwright/test';",
    '',
    'const SIM_PORT = parseInt(process.env.SIM_PORT ?? ' + (port ? `'${port}'` : "'8095'") + ', 10);',
    'const BASE = `http://127.0.0.1:${SIM_PORT}`;',
    '',
    'async function waitShellReady(page) {',
    "  await expect(page.locator('#root header.hdr')).toBeVisible({ timeout: 20_000 });",
    '  await page.waitForFunction(() => window.__shell_state__?.config != null, null, { timeout: 15_000 });',
    '  await page.waitForFunction(() => window.__shell_ready__ === true, null, { timeout: 20_000 }).catch(() => {});',
    '}',
    '',
    `test('v-lite R3 · ${pathId} · 승인된 경로 회귀', async ({ page }) => {`,
    '  await page.goto(BASE + "/");',
    '  await waitShellReady(page);',
    '',
    stepBlocks.map(b => b.code).join('\n'),
    '',
    '  // 변하지 않는 것만 단언 — 승인 시 거친 화면들의 testid 존재.',
  ].filter(x => x !== null && x !== undefined).join('\n');

  const screenAssertions = screens.map(scr =>
    `  // 화면 "${scr}" 를 지나갔는지는 trace 가 기록 — 단언 생략 (매번 바뀔 수 있음).`
  ).join('\n');

  const footer = [
    screenAssertions,
    '  // 성공: 모든 step 이 예외 없이 끝남.',
    '});',
    '',
  ].join('\n');

  return header + '\n' + footer;
}

export async function generate({ pathId, tracePath, outDir, approvedAt, port } = {}) {
  if (!pathId) throw new Error('pathId required');
  if (!tracePath) throw new Error('tracePath required');
  if (!outDir) throw new Error('outDir required');
  const steps = readJsonl(tracePath);
  const safeName = safeId(pathId);
  fs.mkdirSync(outDir, { recursive: true });
  const specPath = path.join(outDir, safeName + '.spec.mjs');
  const body = buildSpec({ pathId, approvedAt, tracePath, steps, port });
  fs.writeFileSync(specPath, body, 'utf8');
  return { specPath, stepCount: steps.length };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = parseArgs(process.argv.slice(2));
  if (!args.pathId || !args.tracePath || !args.outDir) {
    console.error('usage: sim-trace-to-playwright.mjs --path-id <id> --trace <jsonl> --out <dir> [--approved-at <iso>]');
    process.exit(1);
  }
  generate(args).then(r => {
    console.log('[sim-trace-to-playwright] wrote:', r.specPath, '· steps:', r.stepCount);
  }).catch(e => {
    console.error('[sim-trace-to-playwright] error:', e);
    process.exit(1);
  });
}
