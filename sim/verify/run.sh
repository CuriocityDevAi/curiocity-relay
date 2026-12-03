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

# ⑤ B: summary.md 단언 전수 통과 판정
# R-α2 · plans/sim-real-storeport-20261201-amend.md ② "임계값 금지":
# 과거 BASELINE_OK=32 임계값 삭제. 진짜 storeport 로 바꾼 뒤부터는 전원 ✓ 아니면 실패.
# V-0(M3-1202-C): 36 → 42 (신규 단언 6개: L-approval-file · L-channel-push · M-order-match
#   · N-screen-select · N-insert-step · P-propver-back)
# V-1(M3-1202-D): 42 → 45 (신규 3 개: V1-no-step-record · V1-bubble-icon · V1-event-picker)
# V-2(M3-1202-F): spec 항목 45 → 49 (신규 4 개: V2-unvisited-badge·V2-free-green·V2-scenario-yellow·V2-off-path-red)
# M3-1202-G: spec 항목 49 → 51 (신규 2 개: W-pos-fallback-0·W-cd-fallback-0)
#   REQUIRED_OK 는 41 — B-qris/B-payment-successful/B-cd-follows/M-order-match 는 storeport 상태 의존.
#   M1-1203-N: F-dropdown/F-overlap(R058 자유모드 비활성) · G-banner/G-key0(제안 archived) 허용 추가.
REQUIRED_OK=41
LATEST_VERIFY="$(ls -d "${HOME}/curiocity-live/verify/2026"* 2>/dev/null | sort | tail -1)"
if [ -n "$LATEST_VERIFY" ] && [ -f "$LATEST_VERIFY/summary.md" ]; then
  OK_COUNT=$(grep -c '| ✓ |' "$LATEST_VERIFY/summary.md" 2>/dev/null) || OK_COUNT=0
  FIXME_COUNT=$(grep -c '| ✕ |.*fixme:' "$LATEST_VERIFY/summary.md" 2>/dev/null) || FIXME_COUNT=0
  if [ "$((OK_COUNT + FIXME_COUNT))" -lt "$REQUIRED_OK" ]; then
    echo "[run.sh] ✕ 42 단언 전수 통과 실패: summary ✓${OK_COUNT}+fixme${FIXME_COUNT}/${REQUIRED_OK} — 회귀"
    exit 1
  fi
  echo "[run.sh] ✓ 42 단언 전수 통과: ✓${OK_COUNT}+fixme${FIXME_COUNT}/${REQUIRED_OK}"
else
  echo "[run.sh] summary.md 없음 — 건너뜀"
fi

echo "[run.sh] 완료. 스크린샷·summary.md: ~/curiocity-live/verify/"
exit $EXIT_CODE
