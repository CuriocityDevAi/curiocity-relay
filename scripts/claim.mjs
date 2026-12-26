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
//   3. git add + commit + push (fast-path · 거절 시 rebase 복구 최대 3회)
//
// hub 는 ID 접두사 (대소문자 무시) 로 유추: "M2-..." → "m2", "R0-..." → "r0".
// 접두사 패턴 (`^([a-z])(\d+)-`) 매칭 실패 시 에러 종료.
//
// M2-1129-J: --hard reset 제거 · rebase 기반 복구로 교체.
//   commit 에 hubs.json 미포함 (충돌 뿌리 차단).
//   push 거절 시 stash → rebase origin/main → stash pop.
//   hubs.json 충돌만 자동 해소(rebuild) · 그 외 충돌 → abort + exit 1 (아무것도 삭제 안 됨).
//   최종 실패 시 events/runner-claim-push-failed-*.md + ~/.hub-runner/claim-push-failed.json 경보.

import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadDeviceConfig, isDefaultDevice } from './lib/device-config.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(HERE, '..');
const CLAIMS_DIR = join(REPO_ROOT, 'status', 'claims');
const RUNNER_HOME = join(homedir(), '.hub-runner');

// M1-1105-T · `issued` 추가 — blocked claim 을 큐에 되돌려 러너가 재픽하게.
// M1-1130-G · `ci-wait`/`ci-wait-expired` 추가 — 허브가 끝낸 뒤 러너가 CI 를 지켜봄.
// M3-1130-T · `question` 추가 — 리포트 첫 줄 QUESTION: 감지 시 허브가 질문 상태로 올림.
const VALID_STATES = new Set(['issued', 'started', 'blocked', 'done', 'ci-wait', 'ci-wait-expired', 'question']);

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
// M1-1130-G · 선택적 --ci-wait-json <json> (ci-wait state 에서만 payload.ci_wait 로 머지).
let blockedBy = null;
let ciWaitJson = null;
const noteParts = [];
for (let i = 0; i < rest.length; i++) {
  if (rest[i] === '--blocked-by' && i + 1 < rest.length) {
    blockedBy = rest[i + 1];
    i++;
    continue;
  }
  if (rest[i] === '--ci-wait-json' && i + 1 < rest.length) {
    ciWaitJson = rest[i + 1];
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
// M2-1212-I: 기본 기기(Air)가 아니면 어느 기기가 쓴 claim 인지 남긴다 — 다른 기기의 러너가 복구 대상으로 오인하지 않게.
const dev = loadDeviceConfig();
if (dev.ok && !isDefaultDevice(dev)) payload.device = dev.device;
if (state === 'blocked' && blockedBy) payload.blocked_by = blockedBy;
// M1-1130-G: ci-wait claim 에 targets·since·then 등 보조 상태를 머지.
if ((state === 'ci-wait' || state === 'ci-wait-expired') && ciWaitJson) {
  try {
    payload.ci_wait = JSON.parse(ciWaitJson);
  } catch (e) {
    console.error(`[claim] invalid --ci-wait-json: ${e.message}`);
    process.exit(2);
  }
}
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

// M2-1129-J: claim JSON 만 add — hubs.json 은 commit 에서 제외 (hot-file 충돌 차단).
try { git(['add', `status/claims/${id}.json`]); } catch { /* noop */ }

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

// 경보 — events/ 파일(러너가 다음 tick 에 push) + ~/.hub-runner 로컬 상태.
function writeClaimPushAlert(errMsg) {
  const tsTag = new Date().toISOString().replace(/[:.]/g, '').slice(0, 15) + 'Z';
  // 1. ~/.hub-runner/claim-push-failed.json (ci-watch 로컬 상태 경로)
  try {
    mkdirSync(RUNNER_HOME, { recursive: true });
    writeFileSync(
      join(RUNNER_HOME, 'claim-push-failed.json'),
      // claim_at = 못 올린 claim 의 시각 — 러너가 origin 의 claim 과 비교해 경보를 푼다 (M1-1225-A).
      JSON.stringify({ id, hub, state, at: new Date().toISOString(), claim_at: at, err: errMsg }, null, 2) + '\n',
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

// M2-1129-J: rebase 기반 복구 — ahead 커밋 전부 보존.
// 반환: { ok: true } | { ok: false, reason: string }
// stash → rebase origin/main → stash pop.
// hubs.json 충돌만 자동 해소(rebuild + add) · 그 외 충돌 → rebase --abort + 경보 없이 반환.
function rebaseRecover() {
  try { git(['rebase', '--abort']); } catch { /* noop */ }
  try { git(['merge', '--abort']); } catch { /* noop */ }

  git(['fetch', 'origin', 'main']);

  // staged/unstaged tracked 변경을 stash (untracked 는 제자리 보존).
  // git rebase 는 dirty index 에서 실행 불가 → stash 로 clean 상태 보장.
  let stashed = false;
  try {
    const out = git(['stash', 'push', '-m', 'claim-recover-stash']);
    stashed = !out.includes('No local changes to save');
  } catch { /* noop */ }

  let result;
  try {
    let started = false;
    let steps = 0;
    const MAX_STEPS = 30;

    while (steps <= MAX_STEPS) {
      try {
        if (!started) {
          git(['rebase', 'origin/main']);
          started = true;
        } else {
          execFileSync('git', ['rebase', '--continue'], {
            cwd: REPO_ROOT,
            stdio: ['ignore', 'pipe', 'pipe'],
            env: { ...process.env, GIT_EDITOR: 'true' },
          });
        }
        result = { ok: true };
        break;
      } catch {
        started = true;
        steps++;
        const conflicted = git(['diff', '--name-only', '--diff-filter=U'])
          .split('\n').map((l) => l.trim()).filter(Boolean);
        const nonHubs = conflicted.filter((f) => f !== 'status/hubs.json');

        if (nonHubs.length > 0 || conflicted.length === 0) {
          // hubs.json 외 충돌 또는 알 수 없는 오류 → abort 하고 아무것도 삭제 안 함
          try { git(['rebase', '--abort']); } catch { /* noop */ }
          result = {
            ok: false,
            reason: nonHubs.length > 0
              ? `hubs.json 외 충돌: ${nonHubs.slice(0, 3).join(', ')}`
              : `rebase 오류 (충돌 미확인)`,
          };
          break;
        }

        // hubs.json 만 충돌 → rebuild 후 stage
        try {
          execFileSync(process.execPath, [join(HERE, 'build-hubs.mjs')], { stdio: 'inherit', cwd: REPO_ROOT });
        } catch { /* noop */ }
        try { git(['add', 'status/hubs.json']); } catch { /* noop */ }
      }
    }

    if (!result) {
      try { git(['rebase', '--abort']); } catch { /* noop */ }
      result = { ok: false, reason: `rebase 최대 단계(${MAX_STEPS}) 초과` };
    }
  } finally {
    // rebase 성공·실패 무관하게 stash 복원 (staged ci/*.jsonl · untracked 폴더 보존)
    if (stashed) {
      try { git(['stash', 'pop']); } catch { /* noop */ }
    }
  }

  return result;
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
      console.error(`[claim] push 거절 (attempt ${attempt}/${CLAIM_PUSH_MAX_RETRIES}) · rebase 복구`);
      const rec = rebaseRecover();
      if (!rec.ok) {
        console.error(`[claim] 복구 실패 (attempt ${attempt}): ${rec.reason}`);
        writeClaimPushAlert(rec.reason);
        process.exit(1);
      }
      console.error(`[claim] rebase 완료 (attempt ${attempt})`);
      syncSleep(CLAIM_PUSH_RETRY_DELAY_MS);
    }
  }
  if (!pushed) {
    const alertMsg = `${CLAIM_PUSH_MAX_RETRIES}회 재시도 후 push 실패`;
    console.error(`[claim] ${alertMsg}`);
    writeClaimPushAlert(alertMsg);
    process.exit(1);
  }
}
