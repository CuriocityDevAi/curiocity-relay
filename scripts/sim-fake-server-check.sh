#!/usr/bin/env bash
# sim-fake-server-check.sh — H1 ③ · A1 헌장 검사
# sim/apps/*/server/ 디렉토리가 존재하면 가짜 서버로 판정.
# 단, manifest 의 boot.cmd 가 sim/apps/** 외부를 가리키는 경우 = 진짜 서버 기동기 → 통과.
# 예외: manifest 에 allow_inline_code: true 가 있는 어댑터 (견본 앱 등).
#
# 사용법: sim-fake-server-check.sh [--mode report|enforce]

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

  # server/ 디렉토리가 없으면 패스
  SERVER_DIR="${adapter_dir%/}/server"
  [ -d "$SERVER_DIR" ] || continue

  # 예외 플래그 확인
  ALLOW_INLINE=false
  if [ -f "$adapter_dir/manifest.yaml" ]; then
    if grep -q "allow_inline_code:[[:space:]]*true" "$adapter_dir/manifest.yaml" 2>/dev/null; then
      ALLOW_INLINE=true
    fi
  fi
  if [ "$ALLOW_INLINE" = "true" ]; then
    continue
  fi

  # boot.cmd 가 sim/apps 외부를 가리키는지 확인
  BOOT_CMD=""
  if [ -f "$adapter_dir/manifest.yaml" ]; then
    BOOT_CMD=$(grep -A1 "^boot:" "$adapter_dir/manifest.yaml" \
      | grep "cmd:" | sed 's/.*cmd:[[:space:]]*//' | tr -d '"'"'" || true)
  elif [ -f "$adapter_dir/sim.config.json" ]; then
    BOOT_CMD=$(node - "$adapter_dir/sim.config.json" <<'NODE_EOF' 2>/dev/null || true
const fs = require('fs');
const d = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
if (d.boot && d.boot.cmd) console.log(d.boot.cmd);
NODE_EOF
    )
  fi

  # boot.cmd 가 없거나 sim/apps 내부를 참조하면 위반
  if [ -z "$BOOT_CMD" ] || echo "$BOOT_CMD" | grep -qE "sim/apps/"; then
    # server/ 안 파일 목록과 함께 위반 기록
    while IFS= read -r file; do
      rel="${file##"$REPO_ROOT"/}"
      echo "  $rel" >> "$HITS_FILE"
    done < <(find "$SERVER_DIR" -type f ! -path "*/node_modules/*" 2>/dev/null)
    echo "  → $adapter_id: boot.cmd 가 sim/apps 내부 가리킴 or 없음 (boot.cmd='$BOOT_CMD')" >> "$HITS_FILE"
  fi
done

VIOLATIONS=$(grep -c "^  sim/apps/" "$HITS_FILE" 2>/dev/null || echo 0)

echo "[sim-fake-server-check] ③ A1 위반: $VIOLATIONS 개 파일 (가짜 서버 디렉토리)"
if [ "$VIOLATIONS" -gt 0 ]; then
  cat "$HITS_FILE"
fi

if [ "$MODE" = "enforce" ] && [ "$VIOLATIONS" -gt 0 ]; then
  exit 1
fi
exit 0
