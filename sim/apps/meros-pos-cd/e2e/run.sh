#!/usr/bin/env bash
# sim/apps/meros-pos-cd/e2e/run.sh — R-α5b · M0-1201-Q
# MEROS 세 구성 (pos · cd · pos,cd) 을 각각 sim-boot.sh 로 띄워 Playwright 어설션.
#
# 사용:
#   bash sim/apps/meros-pos-cd/e2e/run.sh            # 세 구성 모두
#   bash sim/apps/meros-pos-cd/e2e/run.sh pos        # 특정 구성만 (pos | cd | pos,cd)
#
# 전제:
#   - Postgres 로컬 가동 (5432) — scripts/sim-boot-storeport.sh 전제.
#   - ~/projects/storeport 체크아웃 존재.
#   - node v18+ · pnpm.
#
# 스샷: ~/curiocity-live/meros-pos-cd-e2e/<ts>-<lanes>/*.png
# 로그: /tmp/meros-pos-cd-boot-<cfg>.log

set -uo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../../../.." && pwd)"
APP_PORT="${APP_PORT:-8099}"
SHELL_PORT="${SHELL_PORT:-8096}"
REF="${REF:-origin/main}"

CONFIGS=("pos" "cd" "pos,cd")
if [[ $# -gt 0 ]]; then
  CONFIGS=("$@")
fi

# npm install (없으면 한 번만)
if [[ ! -d "$SCRIPT_DIR/node_modules" ]]; then
  echo "[run.sh] npm install (meros-pos-cd lanes e2e)…"
  (cd "$SCRIPT_DIR" && npm install --no-save 2>&1 | tail -5)
fi

if [[ ! -d "$SCRIPT_DIR/node_modules/@playwright" ]]; then
  echo "✗ playwright 설치 실패 — 로그 확인 필요" >&2
  exit 1
fi

# chromium 설치 (최초 1회).
(cd "$SCRIPT_DIR" && npx playwright install chromium 2>&1 | tail -3)

OVERALL_OK=1
RESULT_SUMMARY=""

for CFG in "${CONFIGS[@]}"; do
  echo ""
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
  echo "  구성: $CFG"
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

  # 이전 run 의 좀비 정리.
  for p in "$APP_PORT" "$SHELL_PORT"; do
    pids=$(lsof -ti ":${p}" -sTCP:LISTEN 2>/dev/null || true)
    [[ -n "$pids" ]] && echo "$pids" | xargs -r kill -9 2>/dev/null || true
  done
  sleep 1

  # sim-boot 띄우기.
  BOOT_LOG="/tmp/meros-pos-cd-boot-${CFG//,/_}.log"
  : > "$BOOT_LOG"
  bash "$REPO_ROOT/scripts/sim-boot.sh" meros-pos-cd \
    --lanes "$CFG" \
    --port "$APP_PORT" \
    --shell-port "$SHELL_PORT" \
    --ref "$REF" \
    > "$BOOT_LOG" 2>&1 &
  BOOT_PID=$!

  # 셸 응답 대기 — /sim-config.json 200. 최대 240 초 (storeport 최초 마이그·시드 포함).
  SHELL_OK=0
  for i in $(seq 1 240); do
    if ! kill -0 "$BOOT_PID" 2>/dev/null; then
      echo "✗ sim-boot 비정상 종료 ($CFG)"
      tail -30 "$BOOT_LOG"
      break
    fi
    code=$(curl -s -o /dev/null -w "%{http_code}" "http://127.0.0.1:${SHELL_PORT}/sim-config.json" 2>/dev/null || echo 000)
    if [[ "$code" == "200" ]]; then SHELL_OK=1; break; fi
    sleep 1
  done

  if [[ "$SHELL_OK" == "0" ]]; then
    echo "✗ 셸 응답 없음 ($CFG) — tail --"
    tail -30 "$BOOT_LOG"
    OVERALL_OK=0
    RESULT_SUMMARY="${RESULT_SUMMARY}${CFG}=✗(boot) "
    kill -TERM $BOOT_PID 2>/dev/null || true
    wait $BOOT_PID 2>/dev/null || true
    continue
  fi
  sleep 2

  # Playwright 실행.
  (cd "$SCRIPT_DIR" && SIM_LANES="$CFG" APP_PORT="$APP_PORT" SHELL_PORT="$SHELL_PORT" \
    npx playwright test --config=playwright.config.mjs 2>&1 | tail -40)
  TEST_EXIT=${PIPESTATUS[0]}

  # 정리.
  kill -TERM $BOOT_PID 2>/dev/null || true
  wait $BOOT_PID 2>/dev/null || true
  for p in "$APP_PORT" "$SHELL_PORT"; do
    pids=$(lsof -ti ":${p}" -sTCP:LISTEN 2>/dev/null || true)
    [[ -n "$pids" ]] && echo "$pids" | xargs -r kill -9 2>/dev/null || true
  done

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
echo "  스샷: ~/curiocity-live/meros-pos-cd-e2e/"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

if [[ "$OVERALL_OK" != "1" ]]; then exit 1; fi
exit 0
