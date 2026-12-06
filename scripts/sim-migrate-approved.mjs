#!/usr/bin/env node
// scripts/sim-migrate-approved.mjs
// M0-1207-C: 기존 로컬 승인 기록을 채널 저장소 paths/ 로 1회성 이전.
//
// 소스:
//   1. sim/verify/approved/*.spec.mjs  (생성된 Playwright 대본)
//   2. ~/curiocity-live/sim-inbox/<pathId>/trace.jsonl  (scrubbed trace)
//   3. ~/curiocity-live/sim-inbox/approvals/*.json  (approval 메타)
//
// 사용법:
//   node scripts/sim-migrate-approved.mjs            # dry-run (기본)
//   node scripts/sim-migrate-approved.mjs --apply    # 실제 채널 저장
//   node scripts/sim-migrate-approved.mjs --verbose  # dry-run + 상세 출력
//
// 허브(M0)는 dry-run 만 — apply 는 Kyu/오케가 아침에 실행.

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');
const HOME = process.env.HOME ?? process.env.USERPROFILE ?? '';

const APPROVED_SPEC_DIR = path.join(REPO_ROOT, 'sim', 'verify', 'approved');
const INBOX_DIR = process.env.SIM_INBOX
  ? path.resolve(process.env.SIM_INBOX)
  : path.join(HOME, 'curiocity-live', 'sim-inbox');

function parseArgs(argv) {
  return {
    apply: argv.includes('--apply'),
    verbose: argv.includes('--verbose') || argv.includes('-v'),
  };
}

function safeReadJson(fp) {
  if (!fp || !fs.existsSync(fp)) return null;
  try { return JSON.parse(fs.readFileSync(fp, 'utf8')); } catch { return null; }
}

function readJsonl(fp) {
  if (!fp || !fs.existsSync(fp)) return [];
  return fs.readFileSync(fp, 'utf8').split(/\r?\n/).filter(Boolean).map(l => {
    try { return JSON.parse(l); } catch { return null; }
  }).filter(Boolean);
}

// spec 파일 이름에서 pathId 추론
function pathIdFromSpecFile(filename) {
  return filename.replace(/\.spec\.mjs$/, '');
}

// 메타 파일에서 approval 항목 찾기
function findApprovalMeta(pathId) {
  const approvalsDir = path.join(INBOX_DIR, 'approvals');
  if (!fs.existsSync(approvalsDir)) return null;
  const candidates = fs.readdirSync(approvalsDir).filter(f => f.endsWith('.json')).sort();
  for (const f of candidates.reverse()) { // 최신 우선
    const data = safeReadJson(path.join(approvalsDir, f));
    if (data && data.pathId === pathId) return data;
  }
  return null;
}

function inferPathName(steps, fallback) {
  if (!Array.isArray(steps) || steps.length === 0) return fallback || 'unknown';
  const first = steps[0]?.screen || '';
  const last = steps[steps.length - 1]?.screen || '';
  if (!first && !last) return fallback || 'unknown';
  if (first === last) return first || fallback || 'unknown';
  return `${first} → ${last}`;
}

async function main() {
  const { apply, verbose } = parseArgs(process.argv.slice(2));

  if (!fs.existsSync(APPROVED_SPEC_DIR)) {
    console.log('[migrate] sim/verify/approved/ 없음 — 이전할 파일 없음');
    return;
  }

  const specFiles = fs.readdirSync(APPROVED_SPEC_DIR).filter(f => f.endsWith('.spec.mjs')).sort();
  if (specFiles.length === 0) {
    console.log('[migrate] approved spec 없음 — 이전할 파일 없음');
    return;
  }

  console.log(`[migrate] mode=${apply ? 'APPLY' : 'dry-run'} · spec ${specFiles.length}개`);
  if (!apply) console.log('[migrate] --apply 없이 실행 중 (dry-run)');

  let dryCount = 0;
  let applyCount = 0;
  let skipCount = 0;

  // apply 시에만 channel 모듈 임포트 (dry-run 은 git 불필요)
  let savePath = null;
  if (apply) {
    process.env.SIM_CHANNEL = process.env.SIM_CHANNEL ?? 'on';
    ({ savePath } = await import('../sim/core/store/channel.mjs'));
  }

  for (const specFile of specFiles) {
    const pathId = pathIdFromSpecFile(specFile);
    const specContent = fs.readFileSync(path.join(APPROVED_SPEC_DIR, specFile), 'utf8');

    // trace 찾기
    const traceFile = path.join(INBOX_DIR, pathId, 'trace.jsonl');
    const traceSteps = readJsonl(traceFile);

    // approval meta 찾기
    const meta = findApprovalMeta(pathId);
    const approvedAt = meta?.at ?? meta?.approved_at ?? new Date(0).toISOString();

    const pathJson = {
      id: pathId,
      name: inferPathName(traceSteps, pathId),
      status: 'approved',
      approved_at: approvedAt,
      version: { fork: null, storeport: null, relay: null }, // 이전 데이터에는 sha 없음
      step_count: traceSteps.length,
      migrated: true,
    };

    const approvalEntry = {
      at: approvedAt,
      kind: 'migrated',
      code: { fork: null, storeport: null, relay: null },
    };

    if (verbose || !apply) {
      console.log(`  [${apply ? 'APPLY' : 'dry'}] ${pathId}`);
      console.log(`    spec: ${path.join(APPROVED_SPEC_DIR, specFile)}`);
      console.log(`    trace: ${traceSteps.length}건 (${fs.existsSync(traceFile) ? traceFile : '없음'})`);
      console.log(`    approved_at: ${approvedAt}`);
    }

    if (!apply) {
      dryCount++;
      continue;
    }

    try {
      const result = await savePath({ pathId, pathJson, traceSteps, specContent, approvalEntry });
      if (result.pushed) {
        applyCount++;
        console.log(`  ✓ ${pathId} → channel paths/ 저장 완료`);
      } else {
        skipCount++;
        console.warn(`  ✗ ${pathId} push 실패: ${result.error ?? result.note ?? '(unknown)'}`);
      }
    } catch (e) {
      skipCount++;
      console.error(`  ✗ ${pathId} 오류: ${e?.message || e}`);
    }
  }

  if (!apply) {
    console.log(`\n[migrate] dry-run 완료 — ${dryCount}건 대상 (--apply 로 실행하면 채널 저장)`);
  } else {
    console.log(`\n[migrate] apply 완료 — 성공 ${applyCount}건 · 실패/건너뜀 ${skipCount}건`);
  }
}

main().catch(e => {
  console.error('[migrate] 오류:', e);
  process.exit(1);
});
