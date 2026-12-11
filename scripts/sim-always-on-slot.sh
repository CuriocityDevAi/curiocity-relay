#!/usr/bin/env bash
# scripts/sim-always-on-slot.sh — M2-1211-F · 설계심 상시 슬롯 1벌 기동(포그라운드).
#
# sim-try.sh 와 같은 순서(빌드 → 조립 → storeport → serve)지만:
#   - relay 체크아웃을 인자로 받는다(러너 폴더 · ~/projects/sim-try 를 쓰지 않음)
#   - 조립 출력(SIM_OUT)·관찰 로그(SIM_INBOX)를 상시 전용 경로로 분리
#   - 웹훅 터널은 띄우지 않는다(Air 에 cloudflared 없음 · 계획 §1-7)
#   - SIGTERM 한 번으로 serve · storeport(→ DB drop · worktree 제거) 정리
#   - M2-1211-G B2: --storeport-sha · --fork-sha 로 빌드·storeport 를 정확한 sha 에 고정
#     (복구 시 '마지막 성공' 버전을 그대로 재현 · 없으면 origin/main·master)
#   - M2-1211-G B3: 빌드를 백그라운드 + wait 로 돌려 TERM 을 즉시 받는다($() 대기 중 trap 지연 방지).
#     컨트롤러는 이 슬롯을 자체 프로세스 그룹으로 띄워 정리 후 그룹째 회수한다.
#   - M2-1211-G R1: storeport 부팅은 SIM_BOOT_POOL=always-on (허브 동시 상한 3 과 별도 상한)
#
# 사용: sim-always-on-slot.sh --relay <dir> --sp-port N --sim-port N --out <dir> --inbox <dir>
#                             [--storeport-sha <sha>] [--fork-sha <sha>]
# 성공 시 serve 가 끝날 때까지 블록. 실패 시 비 0 종료.

set -uo pipefail

RELAY="" SP="" SIMP="" OUT="" INBOX="" SP_SHA="" FORK_SHA=""
while [[ $# -gt 0 ]]; do
  case "$1" in
    --relay) RELAY="$2"; shift 2 ;;
    --sp-port) SP="$2"; shift 2 ;;
    --sim-port) SIMP="$2"; shift 2 ;;
    --out) OUT="$2"; shift 2 ;;
    --inbox) INBOX="$2"; shift 2 ;;
    --storeport-sha) SP_SHA="$2"; shift 2 ;;
    --fork-sha) FORK_SHA="$2"; shift 2 ;;
    *) echo "✗ 알 수 없는 인자: $1" >&2; exit 2 ;;
  esac
done
[[ -n "$RELAY" && -n "$SP" && -n "$SIMP" && -n "$OUT" && -n "$INBOX" ]] || { echo "✗ 인자 부족" >&2; exit 2; }
[[ -f "$RELAY/sim/core/build/serve.mjs" ]] || { echo "✗ relay 체크아웃 아님: $RELAY" >&2; exit 2; }

ts() { date -u +%FT%TZ; }
echo "[$(ts)] slot 시작 relay=$(git -C "$RELAY" rev-parse --short=7 HEAD 2>/dev/null) sp=$SP sim=$SIMP"

for p in "$SP" "$SIMP"; do
  if lsof -ti ":$p" -sTCP:LISTEN >/dev/null 2>&1; then echo "✗ 포트 $p 이미 LISTEN" >&2; exit 3; fi
done

BOOT_PID="" SERVE_PID="" BUILD_PID=""
_cleanup() {
  trap - EXIT INT TERM
  echo "[$(ts)] slot 정리 sp=$SP sim=$SIMP"
  if [[ -n "$BUILD_PID" ]] && kill -0 "$BUILD_PID" 2>/dev/null; then
    pkill -TERM -P "$BUILD_PID" 2>/dev/null; kill -TERM "$BUILD_PID" 2>/dev/null
  fi
  [[ -n "$SERVE_PID" ]] && kill "$SERVE_PID" 2>/dev/null
  if [[ -n "$BOOT_PID" ]] && kill -0 "$BOOT_PID" 2>/dev/null; then
    kill -TERM "$BOOT_PID" 2>/dev/null
    for _ in $(seq 1 45); do kill -0 "$BOOT_PID" 2>/dev/null || break; sleep 1; done
    kill -KILL "$BOOT_PID" 2>/dev/null
  fi
  rm -f "${TMPDIR:-/tmp}/sim-boot-storeport.locks/ao-p${SP}.pid" 2>/dev/null
  exit 0
}
trap _cleanup EXIT INT TERM

# 0) sha 고정 — 각 레인 mirror 에 refs/remotes/origin/sim-ao-pin-<sim포트> 를 만들어
#    sim-build-fork 의 --fork-ref/--storeport-ref 로 넘긴다(빌드 코드 무수정 · origin/<ref> 해석).
PIN_REF="sim-ao-pin-$SIMP"
pin_lane() { # lane sha
  local mirror
  mirror=$(node -e '
    const fs=require("fs"),path=require("path");const H=process.env.HOME;
    const ex=p=>p&&p.startsWith("~")?path.join(H,p.slice(1)):p;
    const s=require(process.argv[1]).build_sources?.[process.argv[2]];if(!s)process.exit(1);
    const m=ex(s.local_mirror);process.stdout.write(m&&fs.existsSync(path.join(m,".git"))?m:path.join(ex(s.dist_cache),".mirror.git"));
  ' "$RELAY/sim/apps/meros-pos-cd/sim.config.json" "$1") || return 1
  git -C "$mirror" cat-file -e "$2^{commit}" 2>/dev/null || git -C "$mirror" fetch -q origin "$2" || return 1
  git -C "$mirror" update-ref "refs/remotes/origin/$PIN_REF" "$2" || return 1
  echo "[$(ts)] 고정 $1@${2:0:7} ($mirror)"
}
BUILD_ARGS=()
if [[ -n "$FORK_SHA" ]]; then pin_lane pos "$FORK_SHA" || { echo "✗ fork sha 고정 실패 $FORK_SHA" >&2; exit 4; }; BUILD_ARGS+=(--fork-ref "$PIN_REF"); fi
if [[ -n "$SP_SHA" ]]; then pin_lane cd "$SP_SHA" || { echo "✗ storeport sha 고정 실패 $SP_SHA" >&2; exit 4; }; BUILD_ARGS+=(--storeport-ref "$PIN_REF"); fi

# 1) 빌드(sha 캐시 히트면 생략) — 백그라운드 + wait (TERM 즉시 처리 · B3)
BUILD_OUT="$OUT.build-exports"
mkdir -p "$(dirname "$OUT")"
node "$RELAY/scripts/sim-build-fork.mjs" meros-pos-cd --port "$SIMP" ${BUILD_ARGS[@]+"${BUILD_ARGS[@]}"} > "$BUILD_OUT" &
BUILD_PID=$!
wait "$BUILD_PID" || { echo "✗ 빌드 실패" >&2; exit 4; }
BUILD_PID=""
BUILD_EXPORTS="$(cat "$BUILD_OUT")"
[[ -n "$BUILD_EXPORTS" ]] && eval "$BUILD_EXPORTS"
echo "[$(ts)] 빌드 OK POS fork@${SIM_POS_SHA:-?} CD storeport@${SIM_CD_SHA:-?}"

# 2) 조립
mkdir -p "$(dirname "$OUT")"
SIM_OUT="$OUT" SIM_PORT="$SIMP" node "$RELAY/sim/core/build/assemble.mjs" apps/meros-pos-cd >/dev/null || { echo "✗ 조립 실패" >&2; exit 5; }

# 3) storeport (READY 까지 최대 240초)
BOOT_LOG="$OUT.boot.log"
SIM_BOOT_POOL=always-on SIM_APP_ID=meros-pos-cd "$RELAY/scripts/sim-boot-storeport.sh" --port "$SP" --ref "${SP_SHA:-origin/main}" > "$BOOT_LOG" 2>&1 &
BOOT_PID=$!
for _ in $(seq 1 240); do
  kill -0 "$BOOT_PID" 2>/dev/null || { echo "✗ storeport 비정상 종료" >&2; tail -15 "$BOOT_LOG" >&2; exit 6; }
  grep -q "^READY ${SP} " "$BOOT_LOG" 2>/dev/null && break
  sleep 1
done
grep -q "^READY ${SP} " "$BOOT_LOG" || { echo "✗ storeport READY 시간 초과" >&2; tail -15 "$BOOT_LOG" >&2; exit 6; }
echo "[$(ts)] storeport $(grep "^READY ${SP} " "$BOOT_LOG" | head -1)"

# 4) serve (127.0.0.1 bind 유지 · tailscale serve 가 HTTPS 중계)
mkdir -p "$INBOX"
SIM_OUT="$OUT" SIM_INBOX="$INBOX" SIM_STOREPORT_PORT="$SP" SIM_PORT="$SIMP" \
  node "$RELAY/sim/core/build/serve.mjs" &
SERVE_PID=$!
echo "[$(ts)] serve pid=$SERVE_PID"
wait "$SERVE_PID"
echo "[$(ts)] serve 종료 rc=$?"
