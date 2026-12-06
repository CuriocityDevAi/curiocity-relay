#!/usr/bin/env bash
# sim-adapter-check.sh — H1 ② · A5 헌장 검사
# sim/apps/*/ 에 manifest·flow·names 외 실행 코드 금지.
# 허용 파일: manifest.yaml · sim.config.json · flow/**/*.{yaml,yml} · names/**/*.json · **/*.md
# 예외: manifest 에 allow_inline_code: true 가 있는 어댑터 (견본 앱 등).
#
# 사용법: sim-adapter-check.sh [--mode report|enforce]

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
  adapter_id="$(basename "$adapter_dir")"

  # 예외 플래그 확인: manifest.yaml 에 allow_inline_code: true
  ALLOW_INLINE=false
  if [ -f "$adapter_dir/manifest.yaml" ]; then
    if grep -q "allow_inline_code:[[:space:]]*true" "$adapter_dir/manifest.yaml" 2>/dev/null; then
      ALLOW_INLINE=true
    fi
  fi
  if [ "$ALLOW_INLINE" = "true" ]; then
    continue
  fi

  # 허용하지 않는 파일 탐색
  # 허용: *.yaml · *.yml · *.json · *.md · .gitkeep (빈 디렉토리 플레이스홀더 · 표준 git 관습).
  # 허용: changes/<CH-id>/screens/**/*.html (v-lite R3 §[REQ 3·4] — 사람이 두는 시안 HTML).
  while IFS= read -r file; do
    rel="${file##"$REPO_ROOT"/}"
    echo "  $rel" >> "$HITS_FILE"
  done < <(find "$adapter_dir" -type f \
    ! -name "*.yaml" \
    ! -name "*.yml" \
    ! -name "*.json" \
    ! -name "*.md" \
    ! -name ".gitkeep" \
    ! -path "*/node_modules/*" \
    ! -path "*/changes/*/screens/*" \
    2>/dev/null)
done

VIOLATIONS=$(wc -l < "$HITS_FILE" | tr -d ' ')

echo "[sim-adapter-check] ② A5 위반: $VIOLATIONS 건 (매니페스트·명세 외 실행 코드)"
if [ "$VIOLATIONS" -gt 0 ]; then
  cat "$HITS_FILE"
fi

if [ "$MODE" = "enforce" ] && [ "$VIOLATIONS" -gt 0 ]; then
  exit 1
fi
exit 0
