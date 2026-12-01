#!/usr/bin/env bash
# sim-naming-check.sh — H1 ① · A4 헌장 검사
# sim/core/** 에 앱 이름·API 경로·업무 용어 금지.
# 용어 목록은 sim/apps/*/manifest.yaml|sim.config.json 과 sim/apps/*/names/*.json 에서 동적 생성.
# 하드코딩 금지.
#
# 사용법: sim-naming-check.sh [--mode report|enforce]
#   report  (기본) 위반 목록+개수 출력 · exit 0
#   enforce  위반 시 exit 1

set -uo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
MODE="report"
while [[ $# -gt 0 ]]; do
  case "$1" in --mode) MODE="$2"; shift 2;; *) shift;; esac
done

TERMS_FILE="$(mktemp)"
HITS_FILE="$(mktemp)"
trap 'rm -f "$TERMS_FILE" "$HITS_FILE"' EXIT

# --- 1. 어댑터 목록에서 용어 동적 수집 ---
SIM_APPS="$REPO_ROOT/sim/apps"

for adapter_dir in "$SIM_APPS"/*/; do
  [ -d "$adapter_dir" ] || continue
  adapter_id="$(basename "$adapter_dir")"

  # 1a. 어댑터 디렉토리 이름
  echo "$adapter_id" >> "$TERMS_FILE"

  # 1b. manifest.yaml
  if [ -f "$adapter_dir/manifest.yaml" ]; then
    grep -m1 "^id:" "$adapter_dir/manifest.yaml" \
      | sed 's/^id:[[:space:]]*//' | tr -d '"'"'" \
      >> "$TERMS_FILE" 2>/dev/null || true
    grep -E "(url|forward_to):[[:space:]]*['\"]?https?://" "$adapter_dir/manifest.yaml" \
      | grep -oE '(/[a-zA-Z0-9_-]+){2,}' \
      | sed 's|^/||' >> "$TERMS_FILE" 2>/dev/null || true
  fi

  # 1c. sim.config.json (구 포맷)
  if [ -f "$adapter_dir/sim.config.json" ]; then
    node - "$adapter_dir/sim.config.json" <<'NODE_EOF' >> "$TERMS_FILE" 2>/dev/null || true
const fs = require('fs');
const d = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const out = [];
if (d.id) out.push(d.id);
if (d.title) {
  d.title.split(/[^a-zA-Z0-9-_]+/)
    .filter(t => t.length >= 4 && /^[a-zA-Z]/.test(t))
    .forEach(t => out.push(t.toLowerCase()));
}
(d.apps || []).forEach(a => {
  if (a.id && a.id.length >= 2) out.push(a.id);
  if (a.mountPath) {
    a.mountPath.split('/').filter(s => s.length >= 4).forEach(s => out.push(s.toLowerCase()));
  }
});
out.forEach(t => console.log(t));
NODE_EOF
  fi

  # 1d. names/*.json
  for names_file in "$adapter_dir/names/"*.json; do
    [ -f "$names_file" ] || continue
    node - "$names_file" <<'NODE_EOF' >> "$TERMS_FILE" 2>/dev/null || true
const fs = require('fs');
const d = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const v = d.app || (d._meta && d._meta.app) || '';
if (v && /^[a-z]/.test(v) && v.length >= 4) console.log(v);
NODE_EOF
  done
done

# --- 2. 용어 목록 정제 (중복 제거 · 2자 이하 제거) ---
TERMS=$(sort -u "$TERMS_FILE" | awk 'length($0)>=3' | tr '\n' '|' | sed 's/|$//')

if [ -z "$TERMS" ]; then
  echo "[sim-naming-check] 어댑터 없음 또는 용어 추출 실패"
  exit 0
fi

# --- 3. sim/core/** 검색 (node_modules 제외) ---
while IFS= read -r file; do
  grep -nE "\b($TERMS)\b" "$file" 2>/dev/null | sed "s|^|  ${file##"$REPO_ROOT"/}:|" >> "$HITS_FILE" || true
done < <(find "$REPO_ROOT/sim/core" \
  \( -name "*.js" -o -name "*.mjs" -o -name "*.html" -o -name "*.ts" \) \
  ! -path "*/node_modules/*" 2>/dev/null)

VIOLATIONS=$(wc -l < "$HITS_FILE" | tr -d ' ')

# --- 4. 결과 출력 ---
echo "[sim-naming-check] ① A4 위반: $VIOLATIONS 건"
echo "  용어 패턴: $(echo "$TERMS" | tr '|' ' ')"
if [ "$VIOLATIONS" -gt 0 ]; then
  cat "$HITS_FILE"
fi

if [ "$MODE" = "enforce" ] && [ "$VIOLATIONS" -gt 0 ]; then
  exit 1
fi
exit 0
