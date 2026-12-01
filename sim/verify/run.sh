#!/usr/bin/env bash
# sim/verify/run.sh — Kyu 대본 검증 실행기
# 사용: bash sim/verify/run.sh
# 위치: ~/projects/curiocity-relay (또는 worktree) 루트에서 실행

set -euo pipefail

RELAY_ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
VERIFY_DIR="$RELAY_ROOT/sim/verify"

cd "$RELAY_ROOT"

# ⓪ 셸 소스(sim/core/shell/) → 아웃 디렉토리 동기화 (변경 즉시 반영)
SIM_OUT="${SIM_OUT:-$HOME/curiocity-live/sim-out/meros-pos-cd}"
if [ -d "$SIM_OUT/shell" ]; then
  cp -f "$RELAY_ROOT/sim/core/shell/app.js" "$SIM_OUT/shell/app.js"
  cp -f "$RELAY_ROOT/sim/core/shell/index.html" "$SIM_OUT/shell/index.html"
  echo "[run.sh] 셸 소스 → sim-out 동기화"
fi

# ① serve.mjs 가 8095 에 떠 있지 않으면 띄운다
if ! curl -sf http://127.0.0.1:8095/ >/dev/null 2>&1; then
  echo "[run.sh] serve.mjs 시작 (포트 8095)..."
  node sim/core/build/serve.mjs &
  SRV_PID=$!
  for i in $(seq 1 20); do
    sleep 1
    if curl -sf http://127.0.0.1:8095/ >/dev/null 2>&1; then
      echo "[run.sh] 서버 준비 완료 (${i}s)"
      break
    fi
  done
else
  echo "[run.sh] 서버 이미 8095 에서 실행 중 — 재사용"
  SRV_PID=""
fi

# ② npm install (node_modules 없으면)
if [ ! -d "$VERIFY_DIR/node_modules" ]; then
  echo "[run.sh] npm install..."
  cd "$VERIFY_DIR"
  npm install --no-save 2>&1 | tail -5
  cd "$RELAY_ROOT"
fi

# ③ Playwright 실행
echo "[run.sh] playwright test 시작..."
cd "$VERIFY_DIR"
npx playwright test --config=playwright.config.mjs 2>&1
EXIT_CODE=$?

cd "$RELAY_ROOT"

# ④ 서버 종료 (본 스크립트가 띄운 경우만)
if [ -n "${SRV_PID:-}" ]; then
  echo "[run.sh] 서버 종료 (PID $SRV_PID)"
  kill "$SRV_PID" 2>/dev/null || true
fi

# ⑤ B: summary.md ✓ 수 ≥ 기준선 판정 (기준선 36 · M1-1201-F R0.5 확정)
BASELINE_OK=32
LATEST_VERIFY="$(ls -d "${HOME}/curiocity-live/verify/2026"* 2>/dev/null | sort | tail -1)"
if [ -n "$LATEST_VERIFY" ] && [ -f "$LATEST_VERIFY/summary.md" ]; then
  OK_COUNT="$(grep -c '| ✓ |' "$LATEST_VERIFY/summary.md" 2>/dev/null || echo 0)"
  if [ "$OK_COUNT" -lt "$BASELINE_OK" ]; then
    echo "[run.sh] ✕ B-baseline: summary ✓${OK_COUNT} < 기준선 ✓${BASELINE_OK} — 회귀 의심"
    exit 1
  fi
  echo "[run.sh] ✓ B-baseline: summary ✓${OK_COUNT} ≥ 기준선 ✓${BASELINE_OK}"
else
  echo "[run.sh] B-baseline: summary.md 없음 — 건너뜀"
fi

echo "[run.sh] 완료. 스크린샷·summary.md: ~/curiocity-live/verify/"
exit $EXIT_CODE
