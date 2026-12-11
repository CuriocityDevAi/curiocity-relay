#!/usr/bin/env bash
# scripts/sim-always-on-slot.sh — M2-1211-F · 설계심 상시 슬롯 1벌 기동(포그라운드).
#
# sim-try.sh 와 같은 순서(빌드 → 조립 → storeport → serve)지만:
#   - relay 체크아웃을 인자로 받는다(러너 폴더 · ~/projects/sim-try 를 쓰지 않음)
#   - 조립 출력(SIM_OUT)·관찰 로그(SIM_INBOX)를 상시 전용 경로로 분리
#   - 웹훅 터널은 띄우지 않는다(Air 에 cloudflared 없음 · 계획 §1-7)
#   - SIGTERM 한 번으로 serve · storeport(→ DB drop · worktree 제거) 정리
#
# 사용: sim-always-on-slot.sh --relay <dir> --sp-port N --sim-port N --out <dir> --inbox <dir>
# 성공 시 serve 가 끝날 때까지 블록. 실패 시 비 0 종료.

set -uo pipefail

RELAY="" SP="" SIMP="" OUT="" INBOX=""
while [[ $# -gt 0 ]]; do
  case "$1" in
    --relay) RELAY="$2"; shift 2 ;;
    --sp-port) SP="$2"; shift 2 ;;
    --sim-port) SIMP="$2"; shift 2 ;;
    --out) OUT="$2"; shift 2 ;;
    --inbox) INBOX="$2"; shift 2 ;;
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

BOOT_PID="" SERVE_PID=""
_cleanup() {
  trap - EXIT INT TERM
  echo "[$(ts)] slot 정리 sp=$SP sim=$SIMP"
  [[ -n "$SERVE_PID" ]] && kill "$SERVE_PID" 2>/dev/null
  if [[ -n "$BOOT_PID" ]] && kill -0 "$BOOT_PID" 2>/dev/null; then
    kill -TERM "$BOOT_PID" 2>/dev/null
    for _ in $(seq 1 45); do kill -0 "$BOOT_PID" 2>/dev/null || break; sleep 1; done
    kill -KILL "$BOOT_PID" 2>/dev/null
  fi
  rm -f "${TMPDIR:-/tmp}/sim-boot-storeport.locks/p${SP}.pid" 2>/dev/null
  exit 0
}
trap _cleanup EXIT INT TERM

# 1) 빌드(sha 캐시 히트면 생략)
BUILD_EXPORTS="$(node "$RELAY/scripts/sim-build-fork.mjs" meros-pos-cd --port "$SIMP")" || { echo "✗ 빌드 실패" >&2; exit 4; }
[[ -n "$BUILD_EXPORTS" ]] && eval "$BUILD_EXPORTS"
echo "[$(ts)] 빌드 OK POS fork@${SIM_POS_SHA:-?} CD storeport@${SIM_CD_SHA:-?}"

# 2) 조립
mkdir -p "$(dirname "$OUT")"
SIM_OUT="$OUT" SIM_PORT="$SIMP" node "$RELAY/sim/core/build/assemble.mjs" apps/meros-pos-cd >/dev/null || { echo "✗ 조립 실패" >&2; exit 5; }

# 3) storeport (READY 까지 최대 240초)
BOOT_LOG="$OUT.boot.log"
SIM_APP_ID=meros-pos-cd "$RELAY/scripts/sim-boot-storeport.sh" --port "$SP" --ref origin/main > "$BOOT_LOG" 2>&1 &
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
