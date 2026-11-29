#!/usr/bin/env node
// scripts/claim.mjs · 라운드 claim CLI (방법론 ⑦ 감시 신호 · M2-1105-N)
//
// Usage:
//   node scripts/claim.mjs <ID> <started|blocked|done> [note...]
//   node scripts/claim.mjs <ID> blocked --blocked-by <who> "<note>"  (M1-1105-S)
//   node scripts/claim.mjs M2-1105-N started "accent guard + maestro"
//   node scripts/claim.mjs M2-1105-N blocked "waiting on M1 testID"
//   node scripts/claim.mjs M2-1105-N done
//
// 작동:
//   1. status/claims/<ID>.json 작성/갱신 (덮어쓰기)
//   2. hubs.json rebuild (허브별 current_round + state 반영)
//   3. git add + commit + push (fast-path · 거절 시 fetch+reset+reapply 최대 3회)
//
// hub 는 ID 접두사 (대소문자 무시) 로 유추: "M2-..." → "m2", "R0-..." → "r0".
// 접두사 패턴 (`^([a-z])(\d+)-`) 매칭 실패 시 에러 종료.
//
// M2-1129-H: pull --rebase 대신 fetch+reset --hard+reapply 복구 (최대 3회).
//   rebase 중단 상태를 남기지 않고 untracked 파일 보존.
//   최종 실패 시 events/runner-claim-push-failed-*.md + ~/.hub-runner/claim-push-failed.json 경보.

import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(HERE, '..');
const CLAIMS_DIR = join(REPO_ROOT, 'status', 'claims');
const RUNNER_HOME = join(homedir(), '.hub-runner');

// M1-1105-T · `issued` 추가 — blocked claim 을 큐에 되돌려 러너가 재픽하게.
const VALID_STATES = new Set(['issued', 'started', 'blocked', 'done']);

const CLAIM_PUSH_MAX_RETRIES = 3;
const CLAIM_PUSH_RETRY_DELAY_MS = 2000;

function usage(code = 2) {
  console.error('Usage: node scripts/claim.mjs <ID> <issued|started|blocked|done> [--blocked-by <who>] [note...]');
  process.exit(code);
}

const [, , rawId, rawState, ...rest] = process.argv;
if (!rawId || !rawState) usage();
const id = rawId.trim();
const state = rawState.trim().toLowerCase();
if (!VALID_STATES.has(state)) {
  console.error(`invalid state "${state}" · must be one of: ${[...VALID_STATES].join(', ')}`);
  process.exit(2);
}
// M1-1105-S · 선택적 --blocked-by <who> (blocked state 에서만 payload 에 포함).
let blockedBy = null;
const noteParts = [];
for (let i = 0; i < rest.length; i++) {
  if (rest[i] === '--blocked-by' && i + 1 < rest.length) {
    blockedBy = rest[i + 1];
    i++;
    continue;
  }
  noteParts.push(rest[i]);
}
const m = id.match(/^([a-z])(\d+)-/i);
if (!m) {
  console.error(`invalid ID "${id}" · expected prefix pattern like "M2-1105-N"`);
  process.exit(2);
}
const hub = `${m[1].toLowerCase()}${m[2]}`;
const note = noteParts.join(' ').trim() || null;
const at = new Date().toISOString();

mkdirSync(CLAIMS_DIR, { recursive: true });
const file = join(CLAIMS_DIR, `${id}.json`);
const payload = { id, hub, state, at, note };
if (state === 'blocked' && blockedBy) payload.blocked_by = blockedBy;
writeFileSync(file, JSON.stringify(payload, null, 2) + '\n', 'utf8');
console.error(`[claim] wrote ${file} · ${JSON.stringify(payload)}`);

// hubs.json rebuild (claims 반영)
try {
  execFileSync(process.execPath, [join(HERE, 'build-hubs.mjs')], { stdio: 'inherit', cwd: REPO_ROOT });
} catch (e) {
  console.error(`[claim] build-hubs 경고: ${e.message} (계속 진행)`);
}

// git add · commit · push
function git(args) {
  return execFileSync('git', args, { cwd: REPO_ROOT, stdio: 'pipe' }).toString().trim();
}

// 스코프 밖 변경 경고 (건드리지 않음)
try {
  const st = execFileSync('git', ['status', '--porcelain'], { cwd: REPO_ROOT, stdio: ['ignore', 'pipe', 'pipe'] }).toString();
  const scope = ['status/claims/', 'status/runners/', 'status/hubs.json'];
  const foreign = st.split('\n').filter((l) => l.length > 2).map((l) => l.slice(3).trim()).filter((p) => p && !scope.some((pre) => p.startsWith(pre)));
  if (foreign.length) console.error(`[claim] 경고: 스코프 밖 변경 ${foreign.length}건 (건드리지 않음): ${foreign.slice(0, 3).join(', ')}`);
} catch { /* noop */ }
try { git(['add', `status/claims/${id}.json`, 'status/hubs.json']); } catch { /* noop */ }

const commitMsg = `claim(${hub}): ${id} ${state}${note ? ` · ${note.slice(0, 60)}` : ''}`;
let committed = false;
try {
  git(['commit', '-m', commitMsg]);
  committed = true;
  console.error(`[claim] committed`);
} catch (e) {
  const err = e.stderr?.toString() || e.message;
  if (/nothing to commit/i.test(err)) {
    console.error('[claim] nothing to commit (claim identical to prior)');
  } else {
    console.error(`[claim] commit skipped: ${err.trim().split('\n').slice(0, 3).join(' ')}`);
  }
}

// M2-1129-H: 경보 — events/ 파일(러너가 다음 tick 에 push) + ~/.hub-runner 로컬 상태.
function writeClaimPushAlert(errMsg) {
  const tsTag = new Date().toISOString().replace(/[:.]/g, '').slice(0, 15) + 'Z';
  // 1. ~/.hub-runner/claim-push-failed.json (ci-watch 로컬 상태 경로)
  try {
    mkdirSync(RUNNER_HOME, { recursive: true });
    writeFileSync(
      join(RUNNER_HOME, 'claim-push-failed.json'),
      JSON.stringify({ id, hub, state, at: new Date().toISOString(), err: errMsg }, null, 2) + '\n',
      'utf8',
    );
    console.error(`[claim] 경보: ~/.hub-runner/claim-push-failed.json 기록`);
  } catch { /* noop */ }
  // 2. events/runner-claim-push-failed-<ts>.md (러너 events/ 경로 · 다음 tick 커밋+push)
  try {
    mkdirSync(join(REPO_ROOT, 'events'), { recursive: true });
    writeFileSync(
      join(REPO_ROOT, 'events', `runner-claim-push-failed-${tsTag}.md`),
      `# claim push 실패\n\nat: ${new Date().toISOString()}\nid: ${id}\nhub: ${hub}\nstate: ${state}\nerr: ${errMsg}\n`,
      'utf8',
    );
    console.error(`[claim] 경보: events/runner-claim-push-failed-${tsTag}.md 기록`);
  } catch { /* noop */ }
}

// M2-1129-H: fetch+reset --hard+reapply 복구 (최대 CLAIM_PUSH_MAX_RETRIES회).
// pull --rebase 를 쓰지 않으므로 rebase 중단 상태를 남기지 않는다.
// untracked 파일(다른 프로세스가 쓰는 status/ci · evidence/ 등)은 --hard reset 으로도 보존된다.
function recoverAndRecommit() {
  // 진행 중 rebase/merge 정리
  try { git(['rebase', '--abort']); } catch { /* noop */ }
  try { git(['merge', '--abort']); } catch { /* noop */ }
  // origin/main 최신 가져오기
  git(['fetch', 'origin', 'main']);
  // 로컬 커밋 버리기 (tracked 파일만 초기화 · untracked 보존)
  git(['reset', '--hard', 'origin/main']);
  // claim 파일 재작성 (--hard 로 삭제된 경우 복원)
  writeFileSync(file, JSON.stringify(payload, null, 2) + '\n', 'utf8');
  // hubs.json 재빌드
  try {
    execFileSync(process.execPath, [join(HERE, 'build-hubs.mjs')], { stdio: 'inherit', cwd: REPO_ROOT });
  } catch { /* noop · hubs.json 없어도 claim push 는 가능 */ }
  // 재stage + 재commit
  try { git(['add', `status/claims/${id}.json`, 'status/hubs.json']); } catch { /* noop */ }
  git(['commit', '-m', commitMsg]);
}

function syncSleep(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

if (committed) {
  let pushed = false;
  for (let attempt = 1; attempt <= CLAIM_PUSH_MAX_RETRIES; attempt++) {
    try {
      git(['push', 'origin', 'HEAD:main']);
      console.error(attempt === 1 ? '[claim] pushed' : `[claim] pushed (attempt ${attempt})`);
      pushed = true;
      break;
    } catch (pe) {
      const pushErr = pe.stderr?.toString() || pe.message;
      if (!/rejected|non-fast-forward/i.test(pushErr)) {
        console.error(`[claim] push 실패: ${pushErr.trim().split('\n').slice(0, 3).join(' ')}`);
        process.exit(1);
      }
      if (attempt >= CLAIM_PUSH_MAX_RETRIES) break;
      console.error(`[claim] push 거절 (attempt ${attempt}/${CLAIM_PUSH_MAX_RETRIES}) · fetch+reset+reapply`);
      try {
        recoverAndRecommit();
        console.error(`[claim] 재커밋 완료 (attempt ${attempt})`);
        syncSleep(CLAIM_PUSH_RETRY_DELAY_MS);
      } catch (re) {
        const reMsg = (re.stderr?.toString() || re.message).trim().split('\n').slice(0, 3).join(' ');
        console.error(`[claim] 복구 실패 (attempt ${attempt}): ${reMsg}`);
        writeClaimPushAlert(reMsg);
        process.exit(1);
      }
    }
  }
  if (!pushed) {
    const alertMsg = `${CLAIM_PUSH_MAX_RETRIES}회 재시도 후 push 실패`;
    console.error(`[claim] ${alertMsg}`);
    writeClaimPushAlert(alertMsg);
    process.exit(1);
  }
}
