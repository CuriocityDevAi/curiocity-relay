#!/usr/bin/env bash
# sim/apps/sample-toy/e2e/run.sh — R-α5a · M0-1201-P
# 견본 앱 세 구성(ca · la · ca+la)을 각각 sim-boot.sh 로 띄워 Playwright 어설션.
#
# 사용:
#   bash sim/apps/sample-toy/e2e/run.sh            # 세 구성 모두
#   bash sim/apps/sample-toy/e2e/run.sh ca         # 특정 구성만
#
# 스샷: ~/curiocity-live/sample-toy-e2e/<ts>-<lanes>/*.png

set -uo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../../../.." && pwd)"
APP_PORT="${APP_PORT:-8099}"
SHELL_PORT="${SHELL_PORT:-8096}"

CONFIGS=("ca" "la" "ca,la")
if [[ $# -gt 0 ]]; then
  CONFIGS=("$@")
fi

# npm install (없으면 한 번만)
if [[ ! -d "$SCRIPT_DIR/node_modules" ]]; then
  echo "[run.sh] npm install (sample-toy e2e)…"
  (cd "$SCRIPT_DIR" && npm install --no-save 2>&1 | tail -5)
fi

if [[ ! -d "$SCRIPT_DIR/node_modules/@playwright" ]]; then
  echo "✗ playwright 설치 실패 — 로그 확인 필요" >&2
  exit 1
fi

# chromium 설치 (최초 1회)
(cd "$SCRIPT_DIR" && npx playwright install chromium 2>&1 | tail -3)

OVERALL_OK=1
RESULT_SUMMARY=""

for CFG in "${CONFIGS[@]}"; do
  echo ""
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
  echo "  구성: $CFG"
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

  # 포트 정리.
  pkill -f "sim-sample-bulb/server.mjs" 2>/dev/null || true
  pkill -f "sim/core/build/serve.mjs" 2>/dev/null || true
  sleep 1

  # sim-boot 띄우기.
  BOOT_LOG="/tmp/sample-toy-boot-${CFG//,/_}.log"
  bash "$REPO_ROOT/scripts/sim-boot.sh" sample-toy \
    --lanes "$CFG" \
    --port "$APP_PORT" \
    --shell-port "$SHELL_PORT" \
    > "$BOOT_LOG" 2>&1 &
  BOOT_PID=$!

  # 셸 응답 대기 — 200 응답 + /sim-config.json 이 들어와야 OK (단순 TCP OPEN 은 False positive).
  SHELL_OK=0
  for i in $(seq 1 30); do
    code=$(curl -s -o /dev/null -w "%{http_code}" "http://127.0.0.1:${SHELL_PORT}/sim-config.json" 2>/dev/null || echo 000)
    if [[ "$code" == "200" ]]; then SHELL_OK=1; break; fi
    sleep 1
  done
  # 추가 안정화 (Playwright 브라우저 기동 전에 서버 응답 보장).
  sleep 1

  if [[ "$SHELL_OK" == "0" ]]; then
    echo "✗ 셸 응답 없음 ($CFG)"
    tail -20 "$BOOT_LOG"
    OVERALL_OK=0
    RESULT_SUMMARY="${RESULT_SUMMARY}${CFG}=✗(boot) "
    kill -TERM $BOOT_PID 2>/dev/null || true
    continue
  fi

  # Playwright 실행.
  (cd "$SCRIPT_DIR" && SIM_LANES="$CFG" SAMPLE_PORT="$APP_PORT" SHELL_PORT="$SHELL_PORT" \
    npx playwright test --config=playwright.config.mjs 2>&1 | tail -30)
  TEST_EXIT=${PIPESTATUS[0]}

  # 정리.
  kill -TERM $BOOT_PID 2>/dev/null || true
  sleep 2
  pkill -f "sim-sample-bulb/server.mjs" 2>/dev/null || true
  pkill -f "sim/core/build/serve.mjs" 2>/dev/null || true

  if [[ "$TEST_EXIT" == "0" ]]; then
    echo "✓ 구성 $CFG : 통과"
    RESULT_SUMMARY="${RESULT_SUMMARY}${CFG}=✓ "
  else
    echo "✗ 구성 $CFG : 실패 (exit=$TEST_EXIT)"
    OVERALL_OK=0
    RESULT_SUMMARY="${RESULT_SUMMARY}${CFG}=✗(test) "
  fi
done

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  요약: $RESULT_SUMMARY"
echo "  스샷: ~/curiocity-live/sample-toy-e2e/"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

if [[ "$OVERALL_OK" != "1" ]]; then exit 1; fi
exit 0
