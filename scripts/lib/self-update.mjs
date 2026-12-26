// scripts/lib/self-update.mjs · M1-1124-K · v8 R3 (제안 D) 러너 자기 업데이트.
//
// 동작 요지:
//   ① loop() 가 주기적으로 checkPendingUpdate() 호출 → origin/main 파일 vs 실행 중 바이트 비교.
//   ② 다르면 모든 허브가 idle 인 순간 preflight (node --check + 핵심 selftest 3종).
//   ③ preflight 통과 → updateSymlink() 로 ~/.hub-runner/bin/hub-runner.mjs 를 새 target 으로 교체 →
//      writePending(prev, next) → process.exit(0). launchd KeepAlive 가 새 버전으로 재기동.
//   ④ preflight 실패 → writeBlockedEvent() 로 relay events/runner-selfupdate-blocked-<ts>.md 기록 → 유지.
//   ⑤ 새 버전 재기동 후 3분 내 heartbeat 못 쓰면 다음 boot 가 pending.boot_count>=1 확인 → 롤백.

import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  readlinkSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { homedir, userInfo } from 'node:os';
import { basename, dirname, join, posix, resolve, sep } from 'node:path';

export const SELF_UPDATE_HOME_SUBDIR = 'self-update';
export const PENDING_FILE = 'pending.json';
export const BIN_SUBDIR = 'bin';
export const RUNNER_SYMLINK = 'hub-runner.mjs';
export const CI_WATCH_DEPLOY = 'ci-watch.mjs';
export const CI_WATCH_WRAPPER = 'ci-watch.sh';
export const BOOT_HEALTH_WINDOW_MS = 3 * 60 * 1000;
export const BOOT_FAILURE_THRESHOLD = 1;
export const BLOCKED_FILE = 'selfupdate-blocked.json';

export function sha256(buf) {
  return createHash('sha256').update(buf).digest('hex');
}

export function sha256File(path) {
  try {
    return sha256(readFileSync(path));
  } catch {
    return null;
  }
}

export function parseInstallTarget(installShContent) {
  const m = /TARGET_RUNNER="\$\{TARGET:-([^}"]+)\}"/.exec(installShContent || '');
  return m ? m[1] : null;
}

export function readFromGitRef({ repoRoot, ref, path }) {
  try {
    const out = execFileSync('git', ['show', `${ref}:${path}`], {
      cwd: repoRoot,
      stdio: ['ignore', 'pipe', 'pipe'],
      maxBuffer: 16 * 1024 * 1024,
    });
    return out;
  } catch {
    return null;
  }
}

// M1-1225-A: 러너 본체 + 본체가 정적으로 import 하는 상대 경로 파일(재귀)의 묶음 해시.
//   본체 sha 만 보면 scripts/lib 만 바뀐 머지를 영영 못 받는다. 목록은 import 줄에서 매번 뽑는다(손으로 관리할 목록 없음).
//   주석 속 import 줄이 걸려도 양쪽(시동 때 디스크 · origin)에서 같은 규칙이라 판정은 어긋나지 않는다.
const STATIC_IMPORT_RE = /^\s*(?:import|export)\s(?:[^'"`;]*?\sfrom\s*)?['"](\.{1,2}\/[^'"]+)['"]|^\s*\}\s*from\s*['"](\.{1,2}\/[^'"]+)['"]/gm;

/** readFile(리포 기준 경로) → Buffer|null. 본체를 못 읽으면 null. */
export function computeBundle({ entry, readFile }) {
  const files = new Map();
  const todo = [entry];
  while (todo.length) {
    const path = todo.pop();
    if (files.has(path)) continue;
    const buf = readFile(path);
    if (!buf && path === entry) return null;
    files.set(path, buf ? sha256(buf) : 'missing');
    if (!buf) continue;
    for (const m of buf.toString('utf8').matchAll(STATIC_IMPORT_RE)) {
      todo.push(posix.join(posix.dirname(path), m[1] || m[2]));
    }
  }
  const lines = [...files].map(([p, h]) => `${p} ${h}`).sort();
  return { sha: sha256(lines.join('\n')), files };
}

export function bundleFromDisk({ repoRoot, targetName }) {
  return computeBundle({
    entry: `scripts/${targetName}`,
    readFile: (p) => { try { return readFileSync(join(repoRoot, p)); } catch { return null; } },
  });
}

export function bundleFromGitRef({ repoRoot, ref, targetName }) {
  return computeBundle({ entry: `scripts/${targetName}`, readFile: (path) => readFromGitRef({ repoRoot, ref, path }) });
}

// selfBootBundle(시동 때 bundleFromDisk 결과)을 주면 lib 까지 비교하고 originSha 는 묶음 해시가 된다
//   (막힌 sha 기억이 lib 만 고친 다음 머지까지 막지 않게). 안 주면 옛 방식(본체만).
export function detectUpdate({ repoRoot, selfScriptPath, selfBootSha, selfBootBundle = null, ref = 'origin/main' }) {
  const originInstall = readFromGitRef({ repoRoot, ref, path: 'scripts/hub-runner-install.sh' });
  if (!originInstall) {
    return { changed: false, reason: 'install-sh-read-fail' };
  }
  const originTargetName = parseInstallTarget(originInstall.toString());
  if (!originTargetName) {
    return { changed: false, reason: 'install-target-parse-fail' };
  }
  const originTargetBuf = readFromGitRef({
    repoRoot,
    ref,
    path: `scripts/${originTargetName}`,
  });
  if (!originTargetBuf) {
    return { changed: false, reason: `origin-target-missing:${originTargetName}` };
  }
  const originBodySha = sha256(originTargetBuf);
  const originBundle = selfBootBundle ? bundleFromGitRef({ repoRoot, ref, targetName: originTargetName }) : null;
  const originSha = originBundle ? originBundle.sha : originBodySha;
  const currentName = basename(selfScriptPath);
  const diskPath = join(repoRoot, 'scripts', originTargetName);
  const diskSha = sha256File(diskPath);
  const renamed = currentName !== originTargetName;
  const bytesDiffer = originBodySha !== selfBootSha;
  const libsDiffer = !!originBundle && originBundle.sha !== selfBootBundle.sha;
  if (!renamed && !bytesDiffer && !libsDiffer) {
    return { changed: false, reason: 'up-to-date', originTargetName, originSha, diskSha };
  }
  return {
    changed: true,
    renamed,
    bytesDiffer,
    libsDiffer,
    changedFiles: originBundle
      ? [...new Set([...originBundle.files.keys(), ...selfBootBundle.files.keys()])]
        .filter((p) => originBundle.files.get(p) !== selfBootBundle.files.get(p)).sort()
      : [],
    // 디스크가 아직 origin 과 다르면 다시 떠도 옛 코드다 → 호출자가 safePull 을 기다린다.
    diskReady: !originBundle || bundleFromDisk({ repoRoot, targetName: originTargetName })?.sha === originBundle.sha,
    originTargetName,
    originSha,
    diskSha,
    diskPath,
  };
}

export function runPreflight({ nodeBin, runnerScriptAbs, selftests }) {
  const log = [];
  const checkRes = spawnSync(nodeBin, ['--check', runnerScriptAbs], {
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: 20 * 1000,
  });
  log.push(`node --check ${basename(runnerScriptAbs)} → status=${checkRes.status ?? '?'}${checkRes.error ? ' err=' + checkRes.error.message : ''}`);
  if (checkRes.status !== 0) {
    return { ok: false, log, stage: 'node-check', stderr: checkRes.stderr?.toString() || '' };
  }
  for (const flag of selftests) {
    const res = spawnSync(nodeBin, [runnerScriptAbs, flag], {
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: 60 * 1000,
    });
    const tail = (res.stdout?.toString() || '').split('\n').filter(Boolean).slice(-1)[0] || '';
    // M1-1211-B ②: 실패 시 stdout 이 비면 stderr 첫 줄을 붙인다 ("status=1 (출력 없음)" 진단 불가 해소).
    const errHead = res.status !== 0 ? (res.stderr?.toString() || '').split('\n').filter(Boolean)[0] || '' : '';
    log.push(`selftest ${flag} → status=${res.status ?? '?'} ${tail}${errHead ? ` · stderr: ${errHead.slice(0, 300)}` : ''}`);
    if (res.status !== 0) {
      return {
        ok: false,
        log,
        stage: `selftest:${flag}`,
        stderr: res.stderr?.toString() || '',
      };
    }
  }
  return { ok: true, log };
}

export function selfUpdateHome(runnerHome) {
  return join(runnerHome, SELF_UPDATE_HOME_SUBDIR);
}

export function pendingFile(runnerHome) {
  return join(selfUpdateHome(runnerHome), PENDING_FILE);
}

export function writePending(runnerHome, payload) {
  const dir = selfUpdateHome(runnerHome);
  mkdirSync(dir, { recursive: true });
  writeFileSync(pendingFile(runnerHome), JSON.stringify(payload, null, 2) + '\n', 'utf8');
}

export function readPending(runnerHome) {
  const f = pendingFile(runnerHome);
  if (!existsSync(f)) return null;
  try {
    return JSON.parse(readFileSync(f, 'utf8'));
  } catch {
    return null;
  }
}

export function clearPending(runnerHome) {
  const f = pendingFile(runnerHome);
  try {
    rmSync(f, { force: true });
  } catch {
    /* noop */
  }
}

export function blockedFile(runnerHome) {
  return join(runnerHome, BLOCKED_FILE);
}

export function readBlockedSha(runnerHome) {
  const f = blockedFile(runnerHome);
  if (!existsSync(f)) return null;
  try {
    return JSON.parse(readFileSync(f, 'utf8'));
  } catch {
    return null;
  }
}

export function writeBlockedSha(runnerHome, record) {
  mkdirSync(runnerHome, { recursive: true });
  writeFileSync(blockedFile(runnerHome), JSON.stringify(record, null, 2) + '\n', 'utf8');
}

export function binDir(runnerHome) {
  return join(runnerHome, BIN_SUBDIR);
}

// M1-1211-J: 실제 홈의 ~/.hub-runner 링크는 메인 체크아웃만 가리킬 수 있다.
//   userInfo() 는 HOME 환경변수를 무시 → 테스트가 HOME 을 바꿔도 실제 홈 기준으로 보호.
function isInLinkedWorktree(path) {
  for (let dir = dirname(resolve(path)); ; dir = dirname(dir)) {
    const dotGit = join(dir, '.git');
    if (existsSync(dotGit)) return statSync(dotGit).isFile(); // linked worktree = `.git` 이 파일
    if (dirname(dir) === dir) return false;
  }
}

export function ensureSymlink({ linkPath, targetPath, protectedRoot = join(userInfo().homedir, '.hub-runner') }) {
  if (resolve(linkPath).startsWith(resolve(protectedRoot) + sep) && isInLinkedWorktree(targetPath)) {
    throw new Error(`링크 보호: ${linkPath} 를 git worktree(${targetPath}) 로 바꿀 수 없음`);
  }
  const dir = dirname(linkPath);
  mkdirSync(dir, { recursive: true });
  let current = null;
  try {
    current = readlinkSync(linkPath);
  } catch {
    /* noop */
  }
  if (current === targetPath) return { changed: false, prev: current };
  if (existsSync(linkPath) || current !== null) {
    try {
      rmSync(linkPath, { force: true });
    } catch (e) {
      return { changed: false, prev: current, error: e.message };
    }
  }
  symlinkSync(targetPath, linkPath);
  return { changed: true, prev: current };
}

export function deployCiWatch({ repoRoot, runnerHome }) {
  try {
    const bin = binDir(runnerHome);
    mkdirSync(bin, { recursive: true });
    const src = join(repoRoot, 'scripts', 'ci-watch.mjs');
    const dst = join(bin, CI_WATCH_DEPLOY);
    if (!existsSync(src)) return { ok: false, reason: 'src-missing', src };
    // M1-1124-J: 복사(copy) 대신 심링크 사용 — ci-watch.mjs 는 ./lib/ci-history.mjs 등 상대 경로
    // import 를 가지므로, 복사본을 ~/.hub-runner/bin/ 에 두면 Node 가 해당 경로에서 lib/ 를 찾아
    // ERR_MODULE_NOT_FOUND 를 일으킨다. 심링크로 배포하면 Node 가 실제 파일(scripts/)을 기준으로
    // 상대 경로를 해석하여 lib/ 를 올바르게 찾는다. hub-runner.mjs 배포와 동일한 방식.
    const result = ensureSymlink({ linkPath: dst, targetPath: src });
    if (result.error) return { ok: false, reason: 'rmSync-error', error: result.error, src, dst };
    try {
      execFileSync('chmod', ['755', src]);
    } catch {
      /* noop */
    }
    return { ok: true, changed: result.changed, src, dst, prev: result.prev };
  } catch (e) {
    // M1-1124-L F4: 예외가 러너 전체를 죽이지 않도록 catch — 다음 tick 에서 재시도.
    return { ok: false, reason: 'exception', error: e.message };
  }
}

export const WRAPPER_BODY = `#!/bin/bash
# ci-watch.sh · M1-1124-K · ci-watch 자가 재기동 래퍼  (M1-1126-A: exit(0) 루프 방지)
# 끄기: Ctrl+C  또는  ci-watch.sh stop (다른 터미널)
set -u

SELF_DIR="$(cd "$(dirname "$0")" && pwd)"
CI_WATCH="$SELF_DIR/ci-watch.mjs"
PID_FILE="$HOME/.hub-runner/ci-watch.pid"
CRASH_WINDOW=60
CRASH_LIMIT=5
# M1-1126-A: stderr 를 임시 파일에 tee — exit(0) 루프 중단 메시지에 마지막 3줄 첨부용.
_STDERR_LOG="$(mktemp /tmp/ci-watch-stderr-XXXXXX 2>/dev/null || mktemp)"

if [[ $# -ge 1 && "$1" = "stop" ]]; then
  if [[ ! -f "$PID_FILE" ]]; then
    echo "[ci-watch.sh] pid 파일 없음 · 실행 중이 아닐 수 있음"
    rm -f "$_STDERR_LOG"
    exit 0
  fi
  pid="$(cat "$PID_FILE" 2>/dev/null)"
  if [[ -n "$pid" ]] && kill -0 "$pid" 2>/dev/null; then
    kill -TERM "$pid"
    echo "[ci-watch.sh] stop 신호 전송 · pid=$pid"
  else
    echo "[ci-watch.sh] pid=$pid 프로세스 없음 · 이미 종료됨"
    rm -f "$PID_FILE"
  fi
  rm -f "$_STDERR_LOG"
  exit 0
fi

mkdir -p "$(dirname "$PID_FILE")"
echo $$ > "$PID_FILE"

_CHILD_PID=""
_STOPPING=0
_cleanup() {
  _STOPPING=1
  if [[ -n "$_CHILD_PID" ]] && kill -0 "$_CHILD_PID" 2>/dev/null; then
    kill -TERM "$_CHILD_PID" 2>/dev/null
    wait "$_CHILD_PID" 2>/dev/null
  fi
  rm -f "$PID_FILE" "$_STDERR_LOG"
  exit 0
}
trap _cleanup INT TERM

echo "[ci-watch.sh] 시작 · 끄기: Ctrl+C  |  다른 터미널: ci-watch.sh stop" >&2

crash_count=0
crash_window_start=0

while [[ "$_STOPPING" -eq 0 ]]; do
  if [[ ! -f "$CI_WATCH" ]]; then
    echo "[ci-watch.sh] 배포 파일 없음: $CI_WATCH · 10 초 뒤 재시도" >&2
    sleep 10 & wait $!
    continue
  fi

  # M1-1126-A: stderr 를 terminal 에 표시하면서 로그 파일에도 tee.
  # $! 는 node 의 PID (process substitution 은 $! 에 반영 안 됨).
  node "$CI_WATCH" "$@" 2> >(tee -a "$_STDERR_LOG" >&2) &
  _CHILD_PID=$!
  wait "$_CHILD_PID"
  exit_code=$?
  _CHILD_PID=""

  [[ "$_STOPPING" -eq 1 ]] && break

  # M1-1126-A: exit(0) 도 crash 카운터에 포함 — 자가 업데이트 오탐 무한 루프 방지.
  now=$(date +%s)
  if (( now - crash_window_start > CRASH_WINDOW )); then
    crash_window_start=$now
    crash_count=1
  else
    crash_count=$(( crash_count + 1 ))
  fi

  if (( crash_count >= CRASH_LIMIT )); then
    _last_lines="$(tail -3 "$_STDERR_LOG" 2>/dev/null | tr '\\n' '|')"
    if [[ "$exit_code" -eq 0 ]]; then
      echo "[ci-watch.sh] 자가 업데이트 재기동이 \${CRASH_WINDOW}초에 \${CRASH_LIMIT}회 넘음 · 중단 — \${_last_lines}" >&2
    else
      echo "[ci-watch.sh] \${CRASH_WINDOW}s 내 비정상 종료 \${CRASH_LIMIT}회 — 루프 중단. 고친 뒤 다시 실행하세요." >&2
    fi
    rm -f "$PID_FILE" "$_STDERR_LOG"
    exit 1
  fi

  if [[ "$exit_code" -eq 0 ]]; then
    echo "[ci-watch.sh] exit(0) · 즉시 재기동" >&2
  else
    echo "[ci-watch.sh] 비정상 종료(exit=$exit_code) · 2 초 뒤 재기동" >&2
    sleep 2 & wait $!
  fi
done

rm -f "$PID_FILE" "$_STDERR_LOG"
`;

export function deployCiWatchWrapper({ runnerHome }) {
  const bin = binDir(runnerHome);
  mkdirSync(bin, { recursive: true });
  const dst = join(bin, CI_WATCH_WRAPPER);
  const existing = existsSync(dst) ? readFileSync(dst, 'utf8') : null;
  if (existing === WRAPPER_BODY) return { ok: true, changed: false };
  writeFileSync(dst, WRAPPER_BODY, 'utf8');
  try {
    execFileSync('chmod', ['755', dst]);
  } catch {
    /* noop */
  }
  return { ok: true, changed: true };
}

export function writeBlockedEvent({ relayRoot, runnerVersion, reason, preflightLog, originTargetName, originSha }) {
  const eventsDir = join(relayRoot, 'events');
  mkdirSync(eventsDir, { recursive: true });
  const ts = new Date().toISOString().replace(/[:.]/g, '-');
  const file = join(eventsDir, `runner-selfupdate-blocked-${ts}.md`);
  const body = [
    `# runner-selfupdate-blocked ${ts}`,
    ``,
    `러너: ${runnerVersion}`,
    `사유: ${reason}`,
    `원 target: ${originTargetName || '?'}`,
    `원 sha: ${originSha || '?'}`,
    ``,
    `## preflight 로그`,
    '```',
    ...(preflightLog || []),
    '```',
    '',
  ].join('\n');
  writeFileSync(file, body, 'utf8');
  return file;
}

const BLOCKED_EVENT_RE = /^runner-selfupdate-blocked-(\d{4}-\d{2}-\d{2})T(\d{2})-(\d{2})-(\d{2})-(\d{3})Z\.md$/;

/** events/ 파일 이름들 중 가장 최근 막힘 기록 (이름이 시각순). 없으면 null. */
export function latestBlockedEventName(names) {
  return names.map((n) => basename(n)).filter((n) => BLOCKED_EVENT_RE.test(n)).sort().pop() || null;
}

/** writeBlockedEvent 가 쓴 파일 → { atMs, version, test, sha }. test = 실패한 시험의 쉬운 이름. */
export function parseBlockedEvent(name, text) {
  const t = BLOCKED_EVENT_RE.exec(basename(name));
  if (!t) return null;
  const get = (k) => new RegExp(`^${k}: (.*)$`, 'm').exec(text)?.[1].trim() || null;
  const reason = get('사유') || '';
  const stage = /stage=(\S+)/.exec(reason)?.[1] || '';
  const test = stage.startsWith('selftest:') ? stage.slice('selftest:'.length).replace(/^--selftest-/, '')
    : stage === 'node-check' ? '문법 검사' : reason || '이유 기록 없음';
  return { atMs: Date.parse(`${t[1]}T${t[2]}:${t[3]}:${t[4]}.${t[5]}Z`), version: get('러너'), test, sha: get('원 sha') };
}

// 러너 boot 시 호출. pending.boot_count 를 보고 rollback 필요 판정.
// 반환:
//   { action: 'rollback', prev, next } — 호출자가 symlink 되돌리고 exit 할 것.
//   { action: 'confirm',  prev, next, bootCount } — 성공 부트(1 회째). 호출자가 heartbeat watchdog 띄움.
//   { action: 'none' }                            — pending 없음. 통상 부트.
export function handleBootPending({ runnerHome, currentScriptAbs }) {
  const pending = readPending(runnerHome);
  if (!pending) return { action: 'none' };
  const nextAbs = pending.next_abs || pending.next;
  const prevAbs = pending.prev_abs || pending.prev;
  const bootCount = pending.boot_count ?? 0;
  if (currentScriptAbs !== nextAbs) {
    // 심링크가 next 를 안 가리키고 있음 (또는 다른 경로로 뜸) → 롤백 대상 아님. pending 만 정리.
    return { action: 'none-stale', pending };
  }
  if (bootCount >= BOOT_FAILURE_THRESHOLD) {
    return { action: 'rollback', prev: prevAbs, next: nextAbs, pending };
  }
  const nextPending = { ...pending, boot_count: bootCount + 1, boot_at: new Date().toISOString() };
  writePending(runnerHome, nextPending);
  return { action: 'confirm', prev: prevAbs, next: nextAbs, bootCount: nextPending.boot_count };
}

// pending.json 안의 boot_watchdog_handle 은 저장 안 함 — 호출 측에서 setTimeout 유지.
// 3 분 이내 heartbeat 성공이 확인되면 호출자가 clearPending() + clearTimeout.
export function armBootWatchdog({ runnerHome, onFailure, windowMs = BOOT_HEALTH_WINDOW_MS }) {
  const handle = setTimeout(() => {
    // 3 분 지났는데도 pending 이 살아 있으면 heartbeat 실패로 간주. 호출자에게 알림.
    const p = readPending(runnerHome);
    if (!p) return; // 이미 confirm 처리됨.
    try {
      onFailure(p);
    } catch {
      /* noop */
    }
  }, windowMs);
  handle.unref?.();
  return handle;
}
