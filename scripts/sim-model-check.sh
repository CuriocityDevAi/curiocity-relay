#!/usr/bin/env bash
# sim-model-check.sh — H1 ⑤ · B1 헌장 검사
# sim/apps/*/model/machine.{js,mjs,ts} 가 AUTO-GENERATED 표지 없이 존재하면 위반.
# 헌장 B1: 흐름 정본 = flow/*.yaml · machine.js 는 자동 생성 산물이어야 함.
# 자동 생성 표지: 파일 첫 10줄 안에 "AUTO-GENERATED" 문자열 포함.
#
# 사용법: sim-model-check.sh [--mode report|enforce]

set -uo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
MODE="report"
while [[ $# -gt 0 ]]; do
  case "$1" in --mode) MODE="$2"; shift 2;; *) shift;; esac
done

HITS_FILE="$(mktemp)"
trap 'rm -f "$HITS_FILE"' EXIT

SIM_APPS="$REPO_ROOT/sim/apps"

for adapter_dir in "$SIM_APPS"/*/; do
  [ -d "$adapter_dir" ] || continue
  MODEL_DIR="${adapter_dir%/}/model"
  [ -d "$MODEL_DIR" ] || continue

  for machine_file in \
    "$MODEL_DIR/machine.js" \
    "$MODEL_DIR/machine.mjs" \
    "$MODEL_DIR/machine.ts"; do
    [ -f "$machine_file" ] || continue
    # 첫 10줄에 AUTO-GENERATED 없으면 위반
    if ! head -10 "$machine_file" | grep -q "AUTO-GENERATED"; then
      rel="${machine_file##"$REPO_ROOT"/}"
      LINES=$(wc -l < "$machine_file" | tr -d ' ')
      echo "  $rel (${LINES}줄 · 수기 작성 의심 — AUTO-GENERATED 표지 없음)" >> "$HITS_FILE"
    fi
  done
done

VIOLATIONS=$(wc -l < "$HITS_FILE" | tr -d ' ')

echo "[sim-model-check] ⑤ B1 위반: $VIOLATIONS 건 (수기 상태 기계 파일)"
if [ "$VIOLATIONS" -gt 0 ]; then
  cat "$HITS_FILE"
fi

if [ "$MODE" = "enforce" ] && [ "$VIOLATIONS" -gt 0 ]; then
  exit 1
fi
exit 0
