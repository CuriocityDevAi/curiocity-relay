#!/usr/bin/env bash
# scripts/sim-boot.sh — R-α5a · M0-1201-P · M1-1203-C
# 앱 무관 기동기 (헌장 D4): 매니페스트 1장으로 어떤 앱이든 띄우고 끈다.
#
# 사용법:
#   sim-boot.sh <app-id> [--lanes a,b] [--ref <ref>] [--port N] [--shell-port N] [--no-shell]
#
# 옵션:
#   <app-id>            sim/apps/<app-id>/manifest.yaml 로 해석
#   --lanes a,b         선택 레인. 미지정 = 매니페스트 lanes[].optional:false 전부 (전부 optional 이면 전체)
#   --ref  <ref>        매니페스트 placeholder ${ref} 로 전달 (storeport 처럼 git ref 필요한 앱용)
#   --port N            앱 서비스 포트 placeholder ${port} (기본 8099)
#   --shell-port N      설계심 셸(sim/core/build/serve.mjs) 포트 (기본 8096 — Kyu 쓰는 8095 는 비건드림)
#   --no-shell          셸 안 띄우기 (디버그 — 백엔드만 기동)
#
# 동작:
#   1) 매니페스트 boot.cmd 를 placeholder 치환 후 백그라운드 실행 → stdout 에 ready_signal 나올 때까지 대기 (cold_time_sec)
#   2) 선택된 레인만 셸이 그리도록 SIM_LANES env 로 전달 → serve.mjs 기동
#   3) teardown.on 목록 신호에 cleanup trap 등록 → teardown.cmd(있으면) + 프로세스 그룹 종료
#   4) data_source.select.rule → SIM_DATA_SELECT_RULE · app_fixtures → SIM_APP_FIXTURES 로 어댑터에 전달
#   5) 기동 시간 · 레인 구성 · 성공 여부를 ~/curiocity-live/metrics/sim-boot.log 에 1줄 기록 (G4)
#
# 금지 (상위 프롬프트 제약):
#   - sim/apps/meros-pos-cd/** · scripts/sim-boot-storeport.sh 는 건드리지 않는다.
#   - 운영 DB · 운영 xendit 금지 · 8081/8082 포트 금지.

set -uo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
HOME_DIR="${HOME:-$(cd ~ && pwd)}"

APP_ID=""
LANES_ARG=""
REF_ARG=""
PORT="8099"
SHELL_PORT="8096"
NO_SHELL=0

usage() {
  sed -n '3,25p' "$0"
  exit 1
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --lanes)       LANES_ARG="$2"; shift 2 ;;
    --ref)         REF_ARG="$2"; shift 2 ;;
    --port)        PORT="$2"; shift 2 ;;
    --shell-port)  SHELL_PORT="$2"; shift 2 ;;
    --no-shell)    NO_SHELL=1; shift ;;
    -h|--help)     usage ;;
    -*)            echo "✗ 알 수 없는 옵션: $1" >&2; usage ;;
    *)             if [[ -z "$APP_ID" ]]; then APP_ID="$1"; shift; else echo "✗ 추가 인자: $1" >&2; usage; fi ;;
  esac
done

if [[ -z "$APP_ID" ]]; then
  echo "✗ <app-id> 가 필요합니다" >&2
  usage
fi

APP_DIR="$REPO_ROOT/sim/apps/$APP_ID"
if [[ ! -d "$APP_DIR" ]]; then
  echo "✗ 앱 디렉토리 없음: $APP_DIR" >&2
  exit 1
fi
if [[ ! -f "$APP_DIR/manifest.yaml" ]]; then
  echo "✗ manifest.yaml 없음: $APP_DIR/manifest.yaml" >&2
  exit 1
fi

MANIFEST_TOOL="node $REPO_ROOT/sim/core/loop/manifest.mjs $APP_ID --port $PORT"
[[ -n "$REF_ARG" ]] && MANIFEST_TOOL="$MANIFEST_TOOL --ref $REF_ARG"

# 매니페스트 필드 추출.
BOOT_CMD="$($MANIFEST_TOOL --field boot.cmd)"
READY_SIGNAL="$($MANIFEST_TOOL --field boot.ready_signal 2>/dev/null || true)"
COLD_TIME_SEC="$($MANIFEST_TOOL --field boot.cold_time_sec 2>/dev/null || echo 60)"
TEARDOWN_CMD="$($MANIFEST_TOOL --field teardown.cmd 2>/dev/null || true)"
TEARDOWN_ON="$($MANIFEST_TOOL --field teardown.on 2>/dev/null || true)"
DATA_SELECT_RULE="$($MANIFEST_TOOL --field data_source.select.rule 2>/dev/null || true)"
APP_FIXTURES_JSON="$($MANIFEST_TOOL --field app_fixtures 2>/dev/null || true)"

# teardown.on JSON 배열 → bash 신호 이름 (bash 3.2 호환).
_on_to_sigs() {
  node -e "
(function(){
  var raw = process.argv[1];
  if (!raw || !raw.trim()) { process.stdout.write('INT TERM EXIT'); return; }
  try {
    var arr = JSON.parse(raw);
    if (!Array.isArray(arr) || arr.length === 0) { process.stdout.write('INT TERM EXIT'); return; }
    var m = {SIGINT:'INT',SIGTERM:'TERM',SIGHUP:'HUP',SIGUSR1:'USR1',SIGUSR2:'USR2',SIGQUIT:'QUIT',EXIT:'EXIT'};
    var out = [];
    arr.forEach(function(s){
      var key = String(s).toUpperCase();
      if (m[key]) { out.push(m[key]); }
      else { process.stderr.write('sim-boot: 알 수 없는 teardown.on 신호 무시: ' + s + '\n'); }
    });
    process.stdout.write(out.length ? out.join(' ') : 'INT TERM EXIT');
  } catch(e) { process.stdout.write('INT TERM EXIT'); }
})()
  " "$1" || echo "INT TERM EXIT"
}
TRAP_SIGS="$(_on_to_sigs "$TEARDOWN_ON")"

# 레인 해석: --lanes 인수 그대로 전달, Node 가 기본값(optional:false 모두 → 전부 optional 이면 전체)을 산출.
# bash 3.2: 빈 배열에 ${arr[@]} 직접 참조 시 set -u 오류 → ${arr+"${arr[@]}"} 패턴 사용.
RESOLVE_ARGS=()
if [[ -n "$LANES_ARG" ]]; then
  RESOLVE_ARGS=(--lanes "$LANES_ARG")
fi
RESOLVED_JSON="$(node "$REPO_ROOT/sim/core/loop/manifest.mjs" "$APP_ID" --resolve --port "$PORT" ${REF_ARG:+--ref "$REF_ARG"} ${RESOLVE_ARGS+"${RESOLVE_ARGS[@]}"})"
SELECTED_CSV="$(node -e "const d=JSON.parse(process.argv[1]); process.stdout.write(d.selected.join(','))" "$RESOLVED_JSON")"
OFF_CSV="$(node -e "const d=JSON.parse(process.argv[1]); process.stdout.write(d.off.join(','))" "$RESOLVED_JSON")"
ALL_CSV="$(node -e "const d=JSON.parse(process.argv[1]); process.stdout.write(d.all.join(','))" "$RESOLVED_JSON")"

echo "▶ sim-boot.sh <$APP_ID>"
echo "  레인(all)    = $ALL_CSV"
echo "  레인(선택)   = $SELECTED_CSV"
echo "  레인(꺼짐)   = ${OFF_CSV:-(없음)}"
echo "  앱 포트      = $PORT"
echo "  셸 포트      = $SHELL_PORT"
echo "  boot.cmd     = $BOOT_CMD"
echo "  ready_signal = ${READY_SIGNAL:-(없음)}"

if [[ -z "$BOOT_CMD" ]]; then
  echo "✗ boot.cmd 가 비었습니다" >&2
  exit 1
fi

# 로그 디렉토리.
LOG_DIR="$HOME_DIR/curiocity-live/sim-logs/$APP_ID"
mkdir -p "$LOG_DIR"
METRIC_DIR="$HOME_DIR/curiocity-live/metrics"
mkdir -p "$METRIC_DIR"
METRIC_FILE="$METRIC_DIR/sim-boot.log"

BOOT_LOG="$LOG_DIR/boot-$(date +%Y%m%d-%H%M%S).log"
TAIL_PID=""
BOOT_PID=""
SHELL_PID=""
START_EPOCH="$(date +%s)"

# 포트 충돌 체크.
if lsof -ti ":${PORT}" -sTCP:LISTEN >/dev/null 2>&1; then
  echo "✗ 앱 포트 ${PORT} 를 이미 점유 중 — 정리하세요: lsof -ti :${PORT} -sTCP:LISTEN | xargs -r kill -9" >&2
  exit 1
fi
if [[ "$NO_SHELL" == "0" ]] && lsof -ti ":${SHELL_PORT}" -sTCP:LISTEN >/dev/null 2>&1; then
  echo "✗ 셸 포트 ${SHELL_PORT} 를 이미 점유 중 — 정리하세요: lsof -ti :${SHELL_PORT} -sTCP:LISTEN | xargs -r kill -9" >&2
  exit 1
fi

# 정리 trap (teardown.on 신호 목록으로 등록).
_CLEANED=0
_cleanup() {
  [[ "$_CLEANED" == "1" ]] && return
  _CLEANED=1
  echo ""
  echo "▶ 정리 중…"
  if [[ -n "$TAIL_PID" ]] && kill -0 "$TAIL_PID" 2>/dev/null; then
    kill "$TAIL_PID" 2>/dev/null || true
  fi
  if [[ -n "$SHELL_PID" ]] && kill -0 "$SHELL_PID" 2>/dev/null; then
    kill "$SHELL_PID" 2>/dev/null || true
    wait "$SHELL_PID" 2>/dev/null || true
  fi
  if [[ -n "$BOOT_PID" ]] && kill -0 "$BOOT_PID" 2>/dev/null; then
    # 매니페스트가 teardown.cmd 를 지정했으면 먼저 실행.
    if [[ -n "$TEARDOWN_CMD" ]]; then
      bash -lc "$TEARDOWN_CMD" >>"$BOOT_LOG" 2>&1 || true
    fi
    kill -TERM "$BOOT_PID" 2>/dev/null || true
    for _ in $(seq 1 15); do
      kill -0 "$BOOT_PID" 2>/dev/null || break
      sleep 1
    done
    if kill -0 "$BOOT_PID" 2>/dev/null; then
      kill -KILL "$BOOT_PID" 2>/dev/null || true
      wait "$BOOT_PID" 2>/dev/null || true
    fi
  fi
  # 자기가 띄운 프로세스 그룹만 정리 — pkill -P $$ 는 trap 재귀 유발 가능하므로 생략.
  # BOOT_PID 와 SHELL_PID 를 이미 정리했으므로 추가 자식이 있어도 조용히 남겨둔다.
  echo "▶ 정리 완료"
  # trap 재진입 방지 (teardown.on 신호 목록 해제).
  # shellcheck disable=SC2064,SC2086
  trap - $TRAP_SIGS
  exit 0
}
# shellcheck disable=SC2064,SC2086
trap _cleanup $TRAP_SIGS

# ── 1) boot.cmd ─────────────────────────────────────────────────────────────
# data_source.select.rule · app_fixtures → 어댑터 환경변수로 전달.
export SIM_DATA_SELECT_RULE="${DATA_SELECT_RULE}"
export SIM_APP_FIXTURES="${APP_FIXTURES_JSON}"
echo ""
echo "▶ 앱 기동 (log → $BOOT_LOG)"
bash -lc "$BOOT_CMD" >"$BOOT_LOG" 2>&1 &
BOOT_PID=$!

# stdout 실시간 표시.
tail -f -n 0 "$BOOT_LOG" &
TAIL_PID=$!

# ready_signal 대기.
READY_OK=0
if [[ -z "$READY_SIGNAL" ]]; then
  # 신호 선언 없으면 1초 대기 후 ok 처리.
  sleep 1
  READY_OK=1
else
  # placeholder 치환은 manifest tool 이 이미 했으므로 그대로 grep.
  PATTERN="$READY_SIGNAL"
  for i in $(seq 1 "$COLD_TIME_SEC"); do
    if ! kill -0 "$BOOT_PID" 2>/dev/null; then
      echo "" >&2
      echo "✗ 앱 프로세스가 비정상 종료 — tail:" >&2
      tail -20 "$BOOT_LOG" >&2 || true
      exit 1
    fi
    if grep -qF "$PATTERN" "$BOOT_LOG" 2>/dev/null; then
      READY_OK=1
      break
    fi
    sleep 1
  done
fi

# tail 종료.
kill "$TAIL_PID" 2>/dev/null || true
wait "$TAIL_PID" 2>/dev/null || true
TAIL_PID=""

BOOT_ELAPSED=$(( $(date +%s) - START_EPOCH ))

if [[ "$READY_OK" == "0" ]]; then
  echo "✗ ready_signal '$READY_SIGNAL' 대기 시간 초과 (${COLD_TIME_SEC}s)" >&2
  tail -20 "$BOOT_LOG" >&2 || true
  echo "{\"at\":\"$(date -Iseconds)\",\"app\":\"$APP_ID\",\"ok\":false,\"cold_s\":$BOOT_ELAPSED,\"lanes\":\"$SELECTED_CSV\",\"off\":\"$OFF_CSV\",\"reason\":\"ready_signal_timeout\"}" >> "$METRIC_FILE"
  exit 1
fi

echo ""
echo "▶ 앱 READY (${BOOT_ELAPSED}초 경과)"

# ── 2) seed.cmd (선언돼 있으면) ─────────────────────────────────────────────
SEED_CMD="$($MANIFEST_TOOL --field seed.cmd 2>/dev/null || true)"
if [[ -n "$SEED_CMD" ]]; then
  echo "▶ seed: $SEED_CMD"
  bash -lc "$SEED_CMD" || echo "⚠ seed 실패 (계속 진행)"
fi

# ── 3) 설계심 셸 ────────────────────────────────────────────────────────────
if [[ "$NO_SHELL" == "0" ]]; then
  # M3-1203-N · 앱 빌드 소스 최신화 — 매니페스트 build_sources 선언이 있을 때만.
  # dist 캐시가 그 sha 로 있으면 즉시 skip (로그만 남김).
  echo "▶ 앱 빌드 소스 최신화 (sim-build-fork.mjs · port=$SHELL_PORT)"
  BUILD_TMP="/tmp/sim-build-$$.out"
  node "$REPO_ROOT/scripts/sim-build-fork.mjs" "$APP_ID" --port "$SHELL_PORT" 1>"$BUILD_TMP" 2>>"$BOOT_LOG"
  BUILD_EXIT=$?
  if [[ "$BUILD_EXIT" != "0" ]]; then
    echo "⚠ 빌드 실패(exit $BUILD_EXIT) — 옛 dist 사용, 실패 사이드카 기록됨" | tee -a "$BOOT_LOG"
  fi
  if [[ -s "$BUILD_TMP" ]]; then
    # shellcheck disable=SC1090
    source "$BUILD_TMP"
  fi
  rm -f "$BUILD_TMP"

  # assemble.mjs 로 outDir 를 (없으면) 만든다. 자리만 잡아두고 shell/index.html 이 있으면 통과.
  OUT_DIR="$HOME_DIR/curiocity-live/sim-out/${APP_ID}-p${SHELL_PORT}"
  if [[ ! -f "$OUT_DIR/shell/index.html" ]]; then
    echo "▶ 조립 (assemble.mjs $APP_ID, out=${APP_ID}-p${SHELL_PORT})"
    SIM_PORT="$SHELL_PORT" node "$REPO_ROOT/sim/core/build/assemble.mjs" "apps/$APP_ID" || echo "⚠ assemble 실패 (계속)"
  fi
  echo "▶ 셸 기동 (포트 $SHELL_PORT · 선택 레인 '$SELECTED_CSV')"
  SIM_PORT="$SHELL_PORT" SIM_APP="$APP_ID" SIM_LANES="$SELECTED_CSV" \
    node "$REPO_ROOT/sim/core/build/serve.mjs" >>"$BOOT_LOG" 2>&1 &
  SHELL_PID=$!
  # 응답 대기.
  SHELL_OK=0
  for i in $(seq 1 15); do
    code=$(curl -s -o /dev/null -w "%{http_code}" "http://127.0.0.1:${SHELL_PORT}/" 2>/dev/null || echo 000)
    if [[ "$code" != "000" ]]; then SHELL_OK=1; break; fi
    sleep 1
  done
  if [[ "$SHELL_OK" == "0" ]]; then
    echo "✗ 셸이 응답하지 않음 (${SHELL_PORT})" >&2
    tail -20 "$BOOT_LOG" >&2 || true
    echo "{\"at\":\"$(date -Iseconds)\",\"app\":\"$APP_ID\",\"ok\":false,\"cold_s\":$BOOT_ELAPSED,\"lanes\":\"$SELECTED_CSV\",\"off\":\"$OFF_CSV\",\"reason\":\"shell_start_fail\"}" >> "$METRIC_FILE"
    exit 1
  fi
  echo "▶ 셸 READY → http://127.0.0.1:${SHELL_PORT}/"
fi

# 메트릭 기록 (G4).
echo "{\"at\":\"$(date -Iseconds)\",\"app\":\"$APP_ID\",\"ok\":true,\"cold_s\":$BOOT_ELAPSED,\"lanes\":\"$SELECTED_CSV\",\"off\":\"$OFF_CSV\",\"shell_port\":$SHELL_PORT,\"app_port\":$PORT}" >> "$METRIC_FILE"

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  $APP_ID  ·  구성: $SELECTED_CSV  ·  꺼짐: ${OFF_CSV:-(없음)}"
if [[ "$NO_SHELL" == "0" ]]; then
  echo "  셸  → http://127.0.0.1:${SHELL_PORT}/"
fi
echo "  앱  → http://127.0.0.1:${PORT}/"
echo "  로그 → $BOOT_LOG"
echo "  Ctrl-C 로 종료"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# 셸 또는 앱 종료 대기.
if [[ "$NO_SHELL" == "0" ]] && [[ -n "$SHELL_PID" ]]; then
  wait "$SHELL_PID" 2>/dev/null || true
else
  wait "$BOOT_PID" 2>/dev/null || true
fi
