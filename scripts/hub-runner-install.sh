#!/bin/bash
# scripts/hub-runner-install.sh · launchd 단일 plist 설치 (M1-1105-S / X / M1-1124-H)
#
# Usage:
#   bash scripts/hub-runner-install.sh          (no args = --all 로 5 허브 동시 처리)
#
# 산출:
#   ~/Library/LaunchAgents/com.curiocity.hub-runner.plist   (단일 Label)
#   ~/.hub-runner/launchd.{out,err}.log                     (launchd stdio)
#   ~/.hub-runner/bin/hub-runner.mjs                        (심링크 → scripts/<TARGET>)
#   ~/.hub-runner/bin/ci-watch.mjs + ci-watch.sh            (ci-watch 배포본 + 자가 재기동 래퍼)
#
# M1-1124-H (v8 R2): plist ProgramArguments 가 더이상 scripts/<TARGET> 를 직접 가리키지 않고
# `~/.hub-runner/bin/hub-runner.mjs` 심링크를 가리킨다. 러너가 origin/main 변화를 감지하면
# 심링크를 새 target 으로 갱신한 뒤 exit(0) → launchd KeepAlive 가 재기동 → 이후 Kyu 재설치 불필요.
#
# 기존 허브별 plist (com.curiocity.hub-runner.<hub>) 가 남아 있으면 bootout + 삭제.
# runner-config.json 의 cwd 가 실제로 존재하는지 선실측.
# M1-1105-Z · v4 (착지 검증 + --status judge + cmux-password 파일 지원) 스폰 실패 시 v3 로 자동 롤백.

set -euo pipefail

TARGET_RUNNER="${TARGET:-hub-runner-v8.11.mjs}"
FALLBACK_RUNNER="${FALLBACK:-hub-runner-v8.10.mjs}"

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
LABEL="com.curiocity.hub-runner"
PLIST_FILE="$HOME/Library/LaunchAgents/$LABEL.plist"
LOG_DIR="$HOME/.hub-runner"
NODE_BIN="$(command -v node)"
if [[ -z "$NODE_BIN" ]]; then
  echo "node 바이너리 못 찾음 (PATH 확인)" >&2
  exit 1
fi

# M1-1207-L: 설치 위치 가드 — 오늘(2026-12-07 20:44 시경) 러너 바로가기가 M1 작업 폴더의
# fix/runner-sim-cleanup 를 가리키는 사고(허브 모두 1시간 정지 + main-guard 사건 기록 44건
# 폭주) 재발 차단. Kyu 기본 relay 경로가 아니거나 HEAD 가 main 이 아니면 거부한다.
EXPECTED_RELAY_ROOT="$HOME/projects/curiocity-relay"
if [[ "$REPO_ROOT" != "$EXPECTED_RELAY_ROOT" ]]; then
  echo "[install] 거부 · 설치는 Kyu 기본 relay 폴더에서만 실행 가능" >&2
  echo "          현재: $REPO_ROOT" >&2
  echo "          기대: $EXPECTED_RELAY_ROOT" >&2
  echo "          올바른 명령:" >&2
  echo "            bash $EXPECTED_RELAY_ROOT/scripts/hub-runner-install.sh" >&2
  exit 1
fi
HEAD_REF="$(git -C "$REPO_ROOT" symbolic-ref --short HEAD 2>/dev/null || echo "(detached)")"
if [[ "$HEAD_REF" != "main" ]]; then
  echo "[install] 거부 · HEAD 가 main 이 아님 (현재: $HEAD_REF)" >&2
  echo "          올바른 명령:" >&2
  echo "            git -C $EXPECTED_RELAY_ROOT checkout main && git -C $EXPECTED_RELAY_ROOT pull --ff-only && bash $EXPECTED_RELAY_ROOT/scripts/hub-runner-install.sh" >&2
  exit 1
fi
echo "[install] 위치 가드 OK · relay=$REPO_ROOT · HEAD=$HEAD_REF"

mkdir -p "$LOG_DIR"

# 레거시 허브별 plist 정리 (M2-1105-O 시대).
for hub in m0 m1 m2 m3 r0 k0 k1 k2 n0 t0; do
  legacy="$HOME/Library/LaunchAgents/$LABEL.$hub.plist"
  if [[ -f "$legacy" ]]; then
    echo "레거시 plist bootout + 삭제: $legacy"
    launchctl bootout "gui/$(id -u)" "$legacy" 2>/dev/null || true
    rm -f "$legacy"
  fi
done

# runner-config.json 실측 (cwd 하나라도 없으면 경고만).
node - "$REPO_ROOT" <<'NODE'
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
const [,, root] = process.argv;
const cfg = JSON.parse(readFileSync(join(root, 'status/runner-config.json'), 'utf8'));
const missing = [];
for (const [hub, { cwd }] of Object.entries(cfg.hubs || {})) {
  if (!cwd || !existsSync(cwd)) missing.push(`${hub}: ${cwd ?? 'null'}`);
}
if (missing.length) {
  console.error(`[install] 경고 · cwd 부재 ${missing.length} 건:`);
  missing.forEach((m) => console.error(`  - ${m}`));
  console.error('[install] 러너는 해당 허브를 건너뜀 (큐 건드리지 않음).');
} else {
  console.error('[install] runner-config.json 전 허브 cwd 존재 확인');
}
NODE

# v6.4: 폴더 가드 — 러너 repo 경로가 허브 cwd 와 같으면 설치 거부.
"$NODE_BIN" - "$REPO_ROOT" <<'NODE'
import { readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
const [,, root] = process.argv;
const cfg = JSON.parse(readFileSync(join(root, 'status/runner-config.json'), 'utf8'));
const resolvedRoot = resolve(root);
for (const [hub, hcfg] of Object.entries(cfg.hubs || {})) {
  if (hcfg?.cwd && resolve(hcfg.cwd) === resolvedRoot) {
    console.error(`[install] 폴더 가드 거부: 러너 repo(${root}) == 허브 ${hub} cwd(${hcfg.cwd}) · 별도 폴더에 클론 필요`);
    process.exit(1);
  }
}
console.error('[install] 폴더 가드 OK · 러너 repo 경로 허브 cwd 와 충돌 없음');
NODE

# node --check 선실측 (깨진 코드가 launchd 에 들어가지 않도록).
if ! "$NODE_BIN" --check "$REPO_ROOT/scripts/$TARGET_RUNNER" >/dev/null 2>&1; then
  echo "[install] node --check 실패: scripts/$TARGET_RUNNER · abort" >&2
  exit 1
fi
echo "[install] node --check scripts/$TARGET_RUNNER · OK"

# M1-1124-H (v8 R2): 자기 업데이트용 bin 디렉터리 + 심링크 + ci-watch 배포.
#   ProgramArguments 가 심링크를 가리키므로, 러너가 심링크만 교체하면 launchd 재기동 시 새 target 실행.
BIN_DIR="$HOME/.hub-runner/bin"
mkdir -p "$BIN_DIR"
RUNNER_LINK="$BIN_DIR/hub-runner.mjs"
TARGET_ABS="$REPO_ROOT/scripts/$TARGET_RUNNER"
if [[ -L "$RUNNER_LINK" || -e "$RUNNER_LINK" ]]; then
  rm -f "$RUNNER_LINK"
fi
ln -s "$TARGET_ABS" "$RUNNER_LINK"
echo "[install] 심링크 생성 · $RUNNER_LINK → $TARGET_ABS"

CI_WATCH_SRC="$REPO_ROOT/scripts/ci-watch.mjs"
CI_WATCH_DST="$BIN_DIR/ci-watch.mjs"
CI_WATCH_V2_SRC="$REPO_ROOT/scripts/ci-watch-v2.mjs"
CI_WATCH_V2_DST="$BIN_DIR/ci-watch-v2.mjs"
CI_WATCH_SH="$BIN_DIR/ci-watch.sh"
# M1-1124-J: cp → ln -s. ci-watch.mjs 는 ./lib/ci-history.mjs 등 상대 경로 import 를 가지므로
# 복사본을 ~/.hub-runner/bin/ 에 두면 Node 가 lib/ 를 찾지 못해 ERR_MODULE_NOT_FOUND 를 일으킨다.
# 심링크로 배포하면 Node 가 실제 파일(scripts/)을 기준으로 상대 경로를 해석한다.
# hub-runner.mjs 배포(ln -s "$TARGET_ABS" "$RUNNER_LINK")와 동일한 방식.
if [[ -f "$CI_WATCH_SRC" ]]; then
  if [[ -L "$CI_WATCH_DST" || -e "$CI_WATCH_DST" ]]; then
    rm -f "$CI_WATCH_DST"
  fi
  ln -s "$CI_WATCH_SRC" "$CI_WATCH_DST"
  chmod 755 "$CI_WATCH_SRC"
  echo "[install] ci-watch 심링크 · $CI_WATCH_DST → $CI_WATCH_SRC"
fi
# M1-1124-P: ci-watch v2 (9칸 칸반) 심링크. ci-watch.sh --v2 로 분기.
if [[ -f "$CI_WATCH_V2_SRC" ]]; then
  if [[ -L "$CI_WATCH_V2_DST" || -e "$CI_WATCH_V2_DST" ]]; then
    rm -f "$CI_WATCH_V2_DST"
  fi
  ln -s "$CI_WATCH_V2_SRC" "$CI_WATCH_V2_DST"
  chmod 755 "$CI_WATCH_V2_SRC"
  echo "[install] ci-watch-v2 심링크 · $CI_WATCH_V2_DST → $CI_WATCH_V2_SRC"
fi
cat > "$CI_WATCH_SH" <<'SHEOF'
#!/bin/bash
# ci-watch.sh · M1-1124-K · ci-watch 자가 재기동 래퍼
# M1-1124-P: --v2 플래그 분기 (기본은 v1.4 유지).
# 끄기: Ctrl+C  또는  ci-watch.sh stop (다른 터미널)
set -u

SELF_DIR="$(cd "$(dirname "$0")" && pwd)"
CI_WATCH="$SELF_DIR/ci-watch.mjs"
# M1-1124-P: --v2 는 ci-watch-v2.mjs 를 띄운다. 인자 리스트에서는 소비 (ci-watch-v2 에 중복 전달 방지).
_CI_WATCH_ARGS=()
for a in "$@"; do
  if [[ "$a" = "--v2" ]]; then
    CI_WATCH="$SELF_DIR/ci-watch-v2.mjs"
    continue
  fi
  _CI_WATCH_ARGS+=("$a")
done
set -- "${_CI_WATCH_ARGS[@]+${_CI_WATCH_ARGS[@]}}"
PID_FILE="$HOME/.hub-runner/ci-watch.pid"
CRASH_WINDOW=60
CRASH_LIMIT=5

if [[ $# -ge 1 && "$1" = "stop" ]]; then
  if [[ ! -f "$PID_FILE" ]]; then
    echo "[ci-watch.sh] pid 파일 없음 · 실행 중이 아닐 수 있음"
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
  rm -f "$PID_FILE"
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

  node "$CI_WATCH" "$@" &
  _CHILD_PID=$!
  wait "$_CHILD_PID"
  exit_code=$?
  _CHILD_PID=""

  [[ "$_STOPPING" -eq 1 ]] && break

  if [[ "$exit_code" -eq 0 ]]; then
    echo "[ci-watch.sh] exit(0) · 즉시 재기동" >&2
    continue
  fi

  now=$(date +%s)
  if (( now - crash_window_start > CRASH_WINDOW )); then
    crash_window_start=$now
    crash_count=1
  else
    crash_count=$(( crash_count + 1 ))
  fi

  if (( crash_count >= CRASH_LIMIT )); then
    echo "[ci-watch.sh] $CRASH_WINDOW s 내 비정상 종료 $CRASH_LIMIT 회 — 루프 중단. 고친 뒤 다시 실행하세요." >&2
    rm -f "$PID_FILE"
    exit 1
  fi

  echo "[ci-watch.sh] 비정상 종료(exit=$exit_code) · 2 초 뒤 재기동" >&2
  sleep 2 & wait $!
done

rm -f "$PID_FILE"
SHEOF
chmod 755 "$CI_WATCH_SH"
echo "[install] ci-watch 래퍼 · $CI_WATCH_SH"

PATH_LINE="/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin"

# M1-1105-BA(d): Mac 잠금 시 bg 모드에서 setInterval(5s) 이 23분 지연된 사건(handoff-20261112-early) 고침.
#   원인: launchd 가 이 프로세스를 Background Service 로 취급 → App Nap · timer coalescing · I/O throttling 적용.
#         잠금(= 포커스 없음) 시 커널이 수 분 단위로 타이머를 묶어서 깨움.
#   고침: ProcessType=Interactive — launchd 가 사용자 상호작용 수준으로 격상 → App Nap 면제 + timer coalescing 완화.
#         LowPriorityIO=false — 디스크 I/O 우선도 유지 (세션 lock 중에도 claim 파일 즉시 쓰기).
#         LegacyTimers=true  — darwinNotify 기반 coalescing 대신 과거 방식 유지 (더 정밀한 wake).
#   (대안: caffeinate -i 서브프로세스 유지 — plist 선언이 더 단순·신뢰성↑ 이라 미채택.)
#
# M1-1105-BD (장치 사건 11-12 13:12): write_plist heredoc 이 `<<PLIST` (unquoted) 라서 위 주석을
# 그대로 넣었을 때 백틱 `caffeinate -i` 가 명령 치환으로 실행 → 설치가 `node --check OK` 뒤 멈추고
# caffeinate 가 무한 돌음 (Kyu 가 pkill 로 수동 복구). 재발 방지: plist 안 주석을 위 쉘 주석으로 이동,
# heredoc 에는 변수 치환만 필요한 뼈대만 유지. 테스트(test/hub-runner-install.test.mjs) 로 재발 감시.
write_plist() {
  local runner="$1"
  # M1-1124-H: ProgramArguments 는 심링크(`~/.hub-runner/bin/hub-runner.mjs`) 를 가리킨다.
  # 러너 자기 업데이트가 심링크만 갱신하면 launchd 재기동 시 새 버전이 로드된다.
  # fallback 경로에서도 심링크를 바꿔 끼운다.
  if [[ -L "$RUNNER_LINK" || -e "$RUNNER_LINK" ]]; then rm -f "$RUNNER_LINK"; fi
  ln -s "$REPO_ROOT/scripts/$runner" "$RUNNER_LINK"
  cat > "$PLIST_FILE" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>$LABEL</string>
  <key>ProgramArguments</key>
  <array>
    <string>$NODE_BIN</string>
    <string>$RUNNER_LINK</string>
    <string>--all</string>
  </array>
  <key>WorkingDirectory</key>
  <string>$REPO_ROOT</string>
  <key>RunAtLoad</key>
  <true/>
  <key>KeepAlive</key>
  <true/>
  <key>ThrottleInterval</key>
  <integer>30</integer>
  <key>ProcessType</key>
  <string>Interactive</string>
  <key>LowPriorityIO</key>
  <false/>
  <key>LegacyTimers</key>
  <true/>
  <key>StandardOutPath</key>
  <string>$LOG_DIR/launchd.out.log</string>
  <key>StandardErrorPath</key>
  <string>$LOG_DIR/launchd.err.log</string>
  <key>EnvironmentVariables</key>
  <dict>
    <key>PATH</key>
    <string>$PATH_LINE</string>
    <key>HOME</key>
    <string>$HOME</string>
  </dict>
</dict>
</plist>
PLIST
  echo "[install] plist 작성 · ProgramArguments=$RUNNER_LINK → scripts/$runner"
}

load_plist() {
  if launchctl list 2>/dev/null | awk '{print $3}' | grep -qx "$LABEL"; then
    launchctl bootout "gui/$(id -u)" "$PLIST_FILE" 2>/dev/null || true
    sleep 1
  fi
  # bootout 후 옛 PID lock 정리 — 사망 PID lock 이 남으면 새 러너 첫 10분이 아무것도 안 함.
  local lock_file="$HOME/.hub-runner/all.lock"
  if [[ -f "$lock_file" ]]; then
    local old_pid
    old_pid="$(cat "$lock_file" 2>/dev/null || echo "")"
    if [[ -n "$old_pid" ]] && ! kill -0 "$old_pid" 2>/dev/null; then
      echo "[install] stale lock 삭제 · pid=$old_pid 사망"
      rm -f "$lock_file"
    fi
  fi
  launchctl bootstrap "gui/$(id -u)" "$PLIST_FILE"
}

verify_loaded() {
  # phase 1: 10 초 안에 PID > 0 확인.
  local tries=0
  local pid=""
  while (( tries < 10 )); do
    local line
    line="$(launchctl list 2>/dev/null | awk -v L="$LABEL" '$3 == L {print $0; exit}')"
    if [[ -n "$line" ]]; then
      pid="$(echo "$line" | awk '{print $1}')"
      if [[ "$pid" != "-" && "$pid" -gt 0 ]]; then
        break
      fi
    fi
    sleep 1
    tries=$(( tries + 1 ))
  done
  if [[ -z "$pid" || "$pid" == "-" || "$pid" -le 0 ]]; then
    echo "[install] verify 실패 · launchctl list 10 초 안에 pid>0 못 봄" >&2
    return 1
  fi

  # phase 2: 10 초 안에 로그에 새 버전 시작 줄("시작 · v") 확인.
  local LOG_FILE="$LOG_DIR/launchd.err.log"
  local ver_tries=0
  while (( ver_tries < 10 )); do
    if [[ -f "$LOG_FILE" ]] && grep -q "시작 · v" "$LOG_FILE" 2>/dev/null; then
      echo "[install] verify OK · pid=$pid · 버전 시작 줄 로그 확인"
      return 0
    fi
    sleep 1
    ver_tries=$(( ver_tries + 1 ))
  done
  echo "[install] verify 경고 · pid=$pid 이지만 10 초 내 시작 줄 미확인 · 로그: $LOG_FILE" >&2
  echo "[install] 이전 버전으로 복구하려면: TARGET=$FALLBACK_RUNNER bash scripts/hub-runner-install.sh" >&2
  return 1
}

write_plist "$TARGET_RUNNER"
load_plist

if verify_loaded; then
  echo "load 완료: $LABEL (runner=$TARGET_RUNNER)"
else
  echo "[install] v2 verify 실패 · v1 ($FALLBACK_RUNNER) 로 롤백 시도" >&2
  write_plist "$FALLBACK_RUNNER"
  load_plist
  if verify_loaded; then
    echo "[install] 롤백 완료 · runner=$FALLBACK_RUNNER" >&2
    exit 2
  else
    echo "[install] 롤백도 실패 · 수동 개입 필요" >&2
    exit 3
  fi
fi

echo
echo "상태 확인: launchctl list | grep $LABEL"
echo "로그:      tail -f $LOG_DIR/launchd.err.log"
echo "제거:      bash scripts/hub-runner-uninstall.sh"
