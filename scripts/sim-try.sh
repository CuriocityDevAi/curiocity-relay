#!/usr/bin/env bash
# scripts/sim-try.sh — M3-1201-N · M3-1203-N · 헌장 D4
# Kyu 가 설계심(진짜 storeport 버전)을 한 명령으로 띄우는 스크립트.
#
# 사용법:
#   bash scripts/sim-try.sh [relay-브랜치] [--sp-port N] [--sim-port N]
#   relay-브랜치 기본값: main
#
# 하는 일:
#   1. ~/projects/curiocity-relay 는 fetch 만 — ~/projects/sim-try 워크트리 생성/갱신
#   2. (M3-1203-N) sim-build-fork.mjs — fork origin/master fetch → 설계심 전용
#      worktree(~/.hub-runner/sim-build/fork) 최신화 → 그 sha 로 만든 dist 가
#      없으면 web export → 있으면 skip. 매니페스트 build_sources 블록만 읽는다.
#   3. 설계심 조립 (node sim/core/build/assemble.mjs apps/meros-pos-cd)
#   4. storeport 기동 (scripts/sim-boot-storeport.sh --port <sp> --ref origin/main)
#      READY 까지 대기
#   5. 설계심 서버 기동 (node sim/core/build/serve.mjs, 포트 <sim>)
#   6. 브라우저 안내 출력
#   Ctrl-C 한 번으로 storeport · DB · 서버 전부 정리
#
# 선행 조건:
#   - ~/projects/curiocity-relay  : relay 저장소 (러너 폴더)
#   - ~/projects/storeport        : storeport main 체크아웃
#   - Postgres 로컬 가동 (5432)
#   - node v18+ · pnpm
#
# 금지: 8081 · 8082 포트 · 운영 DB · ~/projects/curiocity-relay 브랜치 전환

set -uo pipefail

BRANCH="main"
# M1-1207-A: 인자 없으면 환경변수(SIM_SP_PORT / SIM_PORT) 를 기본값으로.
# 러너가 허브 실행 시 허브별 포트를 주입 · Kyu 직접 실행 시 미설정 → fallback 8094/8095.
STOREPORT_PORT="${SIM_SP_PORT:-8094}"
SIM_PORT="${SIM_PORT:-8095}"
FORK_REF=""
STOREPORT_REF=""
while [[ $# -gt 0 ]]; do
  case "$1" in
    --sp-port)       STOREPORT_PORT="$2"; shift 2 ;;
    --sim-port)      SIM_PORT="$2"; shift 2 ;;
    --fork-ref)      FORK_REF="$2"; shift 2 ;;
    --storeport-ref) STOREPORT_REF="$2"; shift 2 ;;
    -*)              echo "✗ 알 수 없는 옵션: $1" >&2; exit 1 ;;
    *)               BRANCH="$1"; shift ;;
  esac
done
RELAY_MAIN="${HOME}/projects/curiocity-relay"
SIM_TRY="${HOME}/projects/sim-try"

echo "▶ sim-try.sh 시작 (브랜치: ${BRANCH})"
echo "  storeport-port=${STOREPORT_PORT} · sim-port=${SIM_PORT}"

# ─── 선행 조건 확인 ────────────────────────────────────────────────────────────
if [[ ! -d "${RELAY_MAIN}/.git" ]]; then
  echo "✗ relay 저장소 없음: ${RELAY_MAIN}" >&2
  exit 1
fi
if [[ ! -d "${HOME}/projects/storeport/.git" ]]; then
  echo "✗ storeport 저장소 없음: ${HOME}/projects/storeport" >&2
  echo "  git clone <storeport-repo> ~/projects/storeport" >&2
  exit 1
fi
if ! pg_isready -h localhost -p 5432 -U postgres -q 2>/dev/null; then
  echo "✗ Postgres 가동 안 됨 (localhost:5432)" >&2
  echo "  docker run -d -p 5432:5432 -e POSTGRES_PASSWORD=postgres postgres:16-alpine" >&2
  exit 1
fi

# ─── 포트 충돌 확인 ────────────────────────────────────────────────────────────
# -sTCP:LISTEN 으로 실제로 듣고 있는 프로세스만 검사한다.
# CLOSED/TIME_WAIT/CLOSE_WAIT 등 끊긴 연결은 무시해도 안전.
# M3-1201-P: storeport 포트(8093) 도 같이 검사. 이전 run 의 medusa 좀비가
# 8093 을 잡고 있으면 신규 run 의 medusa 가 EADDRINUSE 로 즉시 그레이스풀
# 셧다운에 들어가지만, health poll 은 좀비에 가서 401 을 받고 통과하는 바람에
# admin login 이 끊긴 DB pool 로 가서 실패한다 (Kyu 23:20 재현 원인).
for p in "${STOREPORT_PORT}" "${SIM_PORT}"; do
  if lsof -ti ":${p}" -sTCP:LISTEN >/dev/null 2>&1; then
    echo ""
    echo "✗ 포트 ${p} 를 이미 점유 중인 프로세스(LISTEN) — 종료 후 다시 시도하세요:"
    lsof -i ":${p}" -sTCP:LISTEN 2>/dev/null | head -5
    echo ""
    echo "   정리: lsof -ti :${p} -sTCP:LISTEN | xargs -r kill -9"
    exit 1
  fi
done

# ─── 워크트리 생성 or 갱신 ─────────────────────────────────────────────────────
echo ""
echo "▶ relay fetch origin/${BRANCH}"
git -C "${RELAY_MAIN}" fetch --quiet origin "${BRANCH}" 2>&1 || true

if [[ -f "${SIM_TRY}/.git" ]]; then
  echo "▶ 워크트리 갱신: ${SIM_TRY} → origin/${BRANCH}"
  git -C "${SIM_TRY}" fetch --quiet origin "${BRANCH}" 2>&1 || true
  git -C "${SIM_TRY}" checkout --detach "origin/${BRANCH}" 2>&1
else
  echo "▶ 워크트리 신규 생성: ${SIM_TRY}"
  git -C "${RELAY_MAIN}" worktree add --detach "${SIM_TRY}" "origin/${BRANCH}" 2>&1
fi

echo "  HEAD = $(git -C "${SIM_TRY}" rev-parse --short=7 HEAD 2>/dev/null)"

# ─── (M3-1203-N) 앱 빌드 소스 최신화 — fork · storeport ref 오버라이드 지원 ──
# --fork-ref / --storeport-ref 가 있으면 해당 ref 로 빌드. 없으면 기존 master/main.
# 캐시 키 = 실제 sha(브랜치명 아님). 히트/미스·첫 빌드 시간은 sim-build-fork.mjs stderr.
echo ""
echo "▶ 앱 빌드 소스 최신화 (sim-build-fork.mjs)"
_BUILD_ARGS=""
[[ -n "${FORK_REF}" ]]      && _BUILD_ARGS="${_BUILD_ARGS} --fork-ref ${FORK_REF}"
[[ -n "${STOREPORT_REF}" ]] && _BUILD_ARGS="${_BUILD_ARGS} --storeport-ref ${STOREPORT_REF}"
BUILD_EXPORTS="$(node "${SIM_TRY}/scripts/sim-build-fork.mjs" meros-pos-cd --port "${SIM_PORT}" ${_BUILD_ARGS})"
if [[ -n "${BUILD_EXPORTS}" ]]; then
  eval "${BUILD_EXPORTS}"
  echo "  SIM_POS_SHA=${SIM_POS_SHA:-?} · SIM_POS_DIST=${SIM_POS_DIST:-?}"
fi
# REQ-3: 시작 출력 머리 — 설계심 헤더 칩에 나타나는 sha 와 일치해야 함.
_FORK_SHA="${SIM_POS_SHA:-?}"
_FORK_BRANCH="${SIM_POS_BRANCH:-${FORK_REF:-master}}"
_SP_SHA="${SIM_CD_SHA:-?}"
_SP_BRANCH="${SIM_CD_BRANCH:-${STOREPORT_REF:-main}}"
echo ""
echo "  POS fork@${_FORK_SHA} (${_FORK_BRANCH})"
echo "  server storeport@${_SP_SHA} (${_SP_BRANCH})"

# ─── 설계심 조립 ───────────────────────────────────────────────────────────────
echo ""
echo "▶ 설계심 조립 (assemble.mjs, out=meros-pos-cd-p${SIM_PORT})"
SIM_PORT="${SIM_PORT}" node "${SIM_TRY}/sim/core/build/assemble.mjs" apps/meros-pos-cd
echo "▶ 조립 완료"

# ─── PID·로그 초기화 ───────────────────────────────────────────────────────────
BOOT_PID=""
SERVE_PID=""
TAIL_PID=""
TUNNEL_PID=""
TUNNEL_STARTED=0
BOOT_LOG=$(mktemp /tmp/sim-try-boot-XXXXXX)

# ─── M1-1207-J · sim-procs 기록 파일 ─────────────────────────────────────────
# 러너(hub-runner-v8.11.4+) 가 허브 프롬프트 종료 때 이 파일을 읽어 자기 허브
# 기록만 정리한다. HUB_RUNNER_HUB 가 없으면(Kyu 직접 실행) 파일을 쓰지 않는다.
SIM_PROCS_HUB="${HUB_RUNNER_HUB:-}"
SIM_PROCS_DIR="${HUB_RUNNER_SIM_PROCS_DIR:-${HOME}/.hub-runner/sim-procs}"
SIM_PROCS_FILE=""
if [[ -n "$SIM_PROCS_HUB" ]]; then
  mkdir -p "$SIM_PROCS_DIR" 2>/dev/null || true
  SIM_PROCS_FILE="${SIM_PROCS_DIR}/${SIM_PROCS_HUB}-${STOREPORT_PORT}.json"
fi

_write_sim_procs() {
  [[ -z "$SIM_PROCS_FILE" ]] && return 0
  local now_ts
  now_ts=$(date -u +%Y-%m-%dT%H:%M:%SZ 2>/dev/null || echo "")
  cat > "$SIM_PROCS_FILE" <<EOF
{
  "hub": "${SIM_PROCS_HUB}",
  "sp_port": "${STOREPORT_PORT}",
  "sim_port": "${SIM_PORT}",
  "started_at": "${now_ts}",
  "source": "sim-try.sh",
  "pids": {
    "boot": ${BOOT_PID:-0},
    "serve": ${SERVE_PID:-0},
    "tunnel": ${TUNNEL_PID:-0}
  }
}
EOF
  chmod 600 "$SIM_PROCS_FILE" 2>/dev/null || true
}

# ─── cleanup trap ──────────────────────────────────────────────────────────────
_CLEANED=0
_cleanup() {
  [[ "${_CLEANED}" == "1" ]] && return
  _CLEANED=1

  echo ""
  echo "▶ 정리 중…"

  # 로그 tail 종료
  if [[ -n "${TAIL_PID}" ]] && kill -0 "${TAIL_PID}" 2>/dev/null; then
    kill "${TAIL_PID}" 2>/dev/null || true
    wait "${TAIL_PID}" 2>/dev/null || true
  fi

  # 설계심 서버 종료
  if [[ -n "${SERVE_PID}" ]] && kill -0 "${SERVE_PID}" 2>/dev/null; then
    kill "${SERVE_PID}" 2>/dev/null || true
    wait "${SERVE_PID}" 2>/dev/null || true
  fi

  # 웹훅 터널 종료
  if (( TUNNEL_STARTED == 1 )); then
    "${SIM_TRY}/scripts/sim-tunnel.sh" --stop 2>/dev/null || true
  fi

  # storeport 종료: SIGTERM 으로 sim-boot-storeport.sh 의 자체 cleanup trap 을 발동.
  # 백그라운드(&) 기동 시 비대화형 셸은 자식의 SIGINT 를 SIG_IGN 으로 고정하므로
  # kill -INT 는 자식 trap 을 발동하지 못한다. SIGTERM 은 무시되지 않으므로 안전.
  # cleanup trap 이 medusa kill · DB drop · worktree 제거 · lock 파일 삭제를 순서대로 함.
  # DB drop 까지 최대 45초 허용. 그 후에도 살아있으면 SIGKILL.
  if [[ -n "${BOOT_PID}" ]] && kill -0 "${BOOT_PID}" 2>/dev/null; then
    kill -TERM "${BOOT_PID}" 2>/dev/null || true
    echo "▶ storeport 정리 대기 (최대 45초)…"
    local_i=0
    while kill -0 "${BOOT_PID}" 2>/dev/null && (( local_i < 45 )); do
      sleep 1
      (( local_i++ )) || true
    done
    if kill -0 "${BOOT_PID}" 2>/dev/null; then
      kill -KILL "${BOOT_PID}" 2>/dev/null || true
      wait "${BOOT_PID}" 2>/dev/null || true
    fi
  fi

  # 잔여 lock 파일 강제 정리 (storeport cleanup 이 완료 못한 경우 대비 안전망)
  LOCK_DIR="${TMPDIR:-/tmp}/sim-boot-storeport.locks"
  rm -f "${LOCK_DIR}/p${STOREPORT_PORT}.pid" 2>/dev/null || true

  rm -f "${BOOT_LOG}" 2>/dev/null || true
  # M1-1207-J: sim-procs 기록 파일 삭제 (sim-try 가 자신의 cleanup trap 으로 정상 종료).
  [[ -n "$SIM_PROCS_FILE" && -f "$SIM_PROCS_FILE" ]] && rm -f "$SIM_PROCS_FILE" 2>/dev/null || true
  echo "▶ 정리 완료"
}
trap _cleanup EXIT INT TERM

# ─── storeport 기동 ────────────────────────────────────────────────────────────
# sim-boot.sh(P-3) 미경유 직접 호출 경로: 어댑터가 필요한 SIM_APP_ID 기본값을 여기서 넘긴다.
export SIM_APP_ID="${SIM_APP_ID:-meros-pos-cd}"
_SP_REF_NORM="${STOREPORT_REF:-main}"
_SP_REF_NORM="${_SP_REF_NORM#origin/}"   # "origin/" prefix 중복 방지
echo ""
echo "▶ storeport 기동 (포트 ${STOREPORT_PORT} · ref=origin/${_SP_REF_NORM})"
echo "  (최초 실행 시 migrate+seed+develop 완료까지 2~5분 소요)"
HUB_RUNNER_HUB="${SIM_PROCS_HUB}" HUB_RUNNER_SIM_PROCS_DIR="${SIM_PROCS_DIR}" \
"${SIM_TRY}/scripts/sim-boot-storeport.sh" \
  --port "${STOREPORT_PORT}" \
  --ref "origin/${_SP_REF_NORM}" \
  > "${BOOT_LOG}" 2>&1 &
BOOT_PID=$!
# M1-1207-J: BOOT_PID 확정 → 기록 갱신.
_write_sim_procs

# 로그를 실시간으로 화면에 표시
tail -f -n 0 "${BOOT_LOG}" &
TAIL_PID=$!

# READY 대기 (최대 180초)
READY_OK=0
for i in $(seq 1 180); do
  if ! kill -0 "${BOOT_PID}" 2>/dev/null; then
    echo "" >&2
    echo "✗ storeport 비정상 종료" >&2
    kill "${TAIL_PID}" 2>/dev/null || true
    wait "${TAIL_PID}" 2>/dev/null || true
    TAIL_PID=""
    echo "--- 마지막 20줄 ---" >&2
    tail -20 "${BOOT_LOG}" >&2 || true
    exit 1
  fi
  if grep -q "^READY ${STOREPORT_PORT} " "${BOOT_LOG}" 2>/dev/null; then
    READY_OK=1
    break
  fi
  sleep 1
done

# tail 종료 (READY 감지 or 타임아웃 후)
kill "${TAIL_PID}" 2>/dev/null || true
wait "${TAIL_PID}" 2>/dev/null || true
TAIL_PID=""

if (( READY_OK == 0 )); then
  echo "✗ storeport READY 대기 시간 초과 (180초)" >&2
  tail -20 "${BOOT_LOG}" >&2 || true
  exit 1
fi

echo ""
echo "▶ storeport READY (포트 ${STOREPORT_PORT})"

# ─── 웹훅 터널 기동 ────────────────────────────────────────────────────────────
_tunnel_out=$("${SIM_TRY}/scripts/sim-tunnel.sh" --port "${STOREPORT_PORT}" --background 2>&1)
_tunnel_rc=$?
if (( _tunnel_rc == 0 )); then
  echo "웹훅 통로: sim-hook.meros.id → localhost:${STOREPORT_PORT} ✓"
  TUNNEL_STARTED=1
  # M1-1207-J: sim-tunnel pid 파일(/tmp/sim-tunnel-<port>.pid) 에서 pid 가져와 기록.
  _TUNNEL_PID_FILE="/tmp/sim-tunnel-${STOREPORT_PORT}.pid"
  if [[ -f "$_TUNNEL_PID_FILE" ]]; then
    TUNNEL_PID=$(cat "$_TUNNEL_PID_FILE" 2>/dev/null | tr -cd '0-9' | head -c 10 || echo "")
  fi
  _write_sim_procs
elif (( _tunnel_rc == 1 )); then
  echo "✗ cloudflared 없음 — brew install cloudflared (QRIS 완료 알림이 안 올 수 있음)"
elif (( _tunnel_rc == 2 )); then
  echo "✗ sim-hook 터널 미설정 — bash scripts/sim-tunnel.sh 1회 실행 필요 (QRIS 완료 알림이 안 올 수 있음)"
else
  echo "✗ 터널 기동 실패(rc=${_tunnel_rc}) — QRIS 완료 알림이 안 올 수 있음"
fi

# ─── 설계심 서버 기동 ──────────────────────────────────────────────────────────
echo "▶ 설계심 서버 기동 (포트 ${SIM_PORT})"
SIM_STOREPORT_PORT="${STOREPORT_PORT}" SIM_PORT="${SIM_PORT}" \
  node "${SIM_TRY}/sim/core/build/serve.mjs" &
SERVE_PID=$!
# M1-1207-J: SERVE_PID 확정 → 기록 갱신.
_write_sim_procs

# 서버 응답 대기 (최대 10초)
SIM_OK=0
for i in $(seq 1 10); do
  code=$(curl -s -o /dev/null -w "%{http_code}" "http://127.0.0.1:${SIM_PORT}/" 2>/dev/null || echo 000)
  if [[ "$code" != "000" ]]; then
    SIM_OK=1
    break
  fi
  sleep 1
done

if (( SIM_OK == 0 )); then
  echo "✗ 설계심 서버가 응답하지 않음 (10초 타임아웃)" >&2
  exit 1
fi

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  브라우저에서 http://127.0.0.1:${SIM_PORT}/ 여세요"
echo ""
echo "  POS (판매 화면) : http://127.0.0.1:${SIM_PORT}/pos/"
echo "  CD  (손님 화면) : http://127.0.0.1:${SIM_PORT}/cd/"
echo ""
echo "  종료 : Ctrl-C"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# ─── 대기 ──────────────────────────────────────────────────────────────────────
wait "${SERVE_PID}" 2>/dev/null || true
