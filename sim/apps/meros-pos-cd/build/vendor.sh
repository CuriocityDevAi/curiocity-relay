#!/usr/bin/env bash
# vendor.sh — storeport 순수 함수 13개를 esbuild 로 vendor/sync-logic.js 로 번들
# 사용법: bash build/vendor.sh [storeport_worktree_path]
# storeport_worktree_path 미지정 시 환경변수 STOREPORT_PATH 또는
#   ~/curiocity-live/storeport-wts/hub-m2 를 사용.
# 출력: sim/apps/meros-pos-cd/vendor/sync-logic.js (ESM · minified)
#
# 보존 규약(CONTRACT §9): vendor/ 는 .gitignore 에 등록 — 커밋하지 않는다.

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
OUT_DIR="$SCRIPT_DIR/../vendor"
OUT_FILE="$OUT_DIR/sync-logic.js"

STOREPORT="${1:-${STOREPORT_PATH:-$HOME/curiocity-live/storeport-wts/hub-m2}}"

if [[ ! -d "$STOREPORT" ]]; then
  echo "[vendor.sh] ERROR: storeport 경로를 찾을 수 없습니다: $STOREPORT" >&2
  exit 1
fi

LIFECYCLE="$STOREPORT/apps/commerce-core/src/modules/register_session/lifecycle.ts"
CD_SELECTOR="$STOREPORT/apps/customer-display/src/lib/cd-screen-selector.ts"
DISPLAY_MACHINE="$STOREPORT/apps/customer-display/src/lib/display-machine.ts"

for f in "$LIFECYCLE" "$CD_SELECTOR" "$DISPLAY_MACHINE"; do
  if [[ ! -f "$f" ]]; then
    echo "[vendor.sh] ERROR: 파일 없음: $f" >&2
    exit 1
  fi
done

ESBUILD=$(command -v esbuild 2>/dev/null \
  || echo "$STOREPORT/node_modules/.pnpm/node_modules/.bin/esbuild")
# pnpm flat 경로 순서대로 탐색
if [[ ! -x "$ESBUILD" ]]; then
  ESBUILD="$STOREPORT/node_modules/.bin/esbuild"
fi
if [[ ! -x "$ESBUILD" ]]; then
  echo "[vendor.sh] ERROR: esbuild 를 찾을 수 없습니다. npm install 또는 경로 확인." >&2
  exit 1
fi

# 번들 엔트리 생성 (임시)
ENTRY_TMP="$(mktemp /tmp/sim-vendor-entry-XXXXXX.ts)"
trap 'rm -f "$ENTRY_TMP"' EXIT

cat > "$ENTRY_TMP" <<'ENTRY'
// 순수 함수 13개 번들 엔트리
// lifecycle.ts (10개)
export {
  evaluateLifecycle,
  isPostSettlementStale,
  isPhoneEntryOpen,
  pickBestSnapshot,
  computeLinkOpenUntil,
  derivePaymentPhase,
  deriveTender,
  deriveCustomerFlowActions,
  deriveCustomerFlow,
  serializeSnapshot,
  deriveCdOccupancy,
  CD_POINTS_EARNED_WINDOW_MS,
  CD_SKIPPED_WINDOW_MS,
  CD_STALE_PAID_SETTLED_MS,
} from 'LIFECYCLE_PLACEHOLDER';
// cd-screen-selector.ts
export { selectCdView } from 'CD_SELECTOR_PLACEHOLDER';
// display-machine.ts
export { posScreenToDisplay, nextScreen } from 'DISPLAY_MACHINE_PLACEHOLDER';
ENTRY

# 경로 치환
sed -i.bak "s|LIFECYCLE_PLACEHOLDER|${LIFECYCLE}|g" "$ENTRY_TMP"
sed -i.bak "s|CD_SELECTOR_PLACEHOLDER|${CD_SELECTOR}|g" "$ENTRY_TMP"
sed -i.bak "s|DISPLAY_MACHINE_PLACEHOLDER|${DISPLAY_MACHINE}|g" "$ENTRY_TMP"
rm -f "${ENTRY_TMP}.bak"

mkdir -p "$OUT_DIR"

echo "[vendor.sh] 번들 시작..."
"$ESBUILD" "$ENTRY_TMP" \
  --bundle \
  --platform=browser \
  --format=esm \
  --minify \
  --outfile="$OUT_FILE" \
  --alias:@medusajs/framework/types=./empty.js \
  2>&1 | grep -v "^$" || true

if [[ -f "$OUT_FILE" ]]; then
  SIZE=$(du -sh "$OUT_FILE" | cut -f1)
  echo "[vendor.sh] 완료: $OUT_FILE ($SIZE)"
else
  echo "[vendor.sh] ERROR: 출력 파일 없음" >&2
  exit 1
fi
