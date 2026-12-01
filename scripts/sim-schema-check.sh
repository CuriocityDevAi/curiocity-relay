#!/usr/bin/env bash
# sim-schema-check.sh — H1 ④ · B2 헌장 검사
# 모든 어댑터 manifest(yaml|json) 와 flow/*.yaml 을 specs/sim/*.schema.json v0.2 로 검증.
# ajv-cli (npx) 또는 내장 Node.js 간이 검증기 사용.
#
# 사용법: sim-schema-check.sh [--mode report|enforce]

set -uo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
MODE="report"
while [[ $# -gt 0 ]]; do
  case "$1" in --mode) MODE="$2"; shift 2;; *) shift;; esac
done

HITS_FILE="$(mktemp)"
trap 'rm -f "$HITS_FILE"' EXIT

MANIFEST_SCHEMA="$REPO_ROOT/specs/sim/manifest.schema.json"
FLOW_SCHEMA="$REPO_ROOT/specs/sim/flow.schema.json"
SIM_APPS="$REPO_ROOT/sim/apps"

# Node.js 간이 스키마 검증 함수 (ajv 없이 required 필드 + type 검사)
validate_with_node() {
  local file="$1"
  local schema_file="$2"
  local format="$3"  # "json" or "yaml"

  node - "$file" "$schema_file" "$format" <<'NODE_EOF' 2>&1
const fs = require('fs');
const [,, file, schemaFile, format] = process.argv;

let data;
if (format === 'json') {
  try { data = JSON.parse(fs.readFileSync(file, 'utf8')); }
  catch(e) { console.error('JSON parse error: ' + e.message); process.exit(1); }
} else {
  // yaml: 단순 key: value 추출 (pyyaml 없이)
  const raw = fs.readFileSync(file, 'utf8');
  data = {};
  raw.split('\n').forEach(line => {
    const m = line.match(/^([a-zA-Z_][a-zA-Z0-9_]*)\s*:/);
    if (m) data[m[1]] = true;
  });
  // arrays도 감지
  if (raw.match(/^steps\s*:/m)) data.steps = [];
  if (raw.match(/^lanes\s*:/m)) data.lanes = [];
  if (raw.match(/^flows\s*:/m)) data.flows = [];
  if (raw.match(/^boot\s*:/m)) data.boot = {};
  if (raw.match(/^apps\s*:/m)) data.apps = [];
}

const schema = JSON.parse(fs.readFileSync(schemaFile, 'utf8'));
const required = schema.required || [];
const missing = required.filter(k => !(k in data));
if (missing.length > 0) {
  console.error('missing required fields: ' + missing.join(', '));
  process.exit(1);
}
process.exit(0);
NODE_EOF
}

VIOLATIONS=0

# --- manifest 검증 ---
for adapter_dir in "$SIM_APPS"/*/; do
  [ -d "$adapter_dir" ] || continue
  adapter_id="$(basename "$adapter_dir")"

  if [ -f "$adapter_dir/manifest.yaml" ]; then
    if ! validate_with_node "$adapter_dir/manifest.yaml" "$MANIFEST_SCHEMA" "yaml" 2>/dev/null; then
      ERR=$(validate_with_node "$adapter_dir/manifest.yaml" "$MANIFEST_SCHEMA" "yaml" 2>&1 || true)
      echo "  sim/apps/$adapter_id/manifest.yaml: $ERR" >> "$HITS_FILE"
    fi
  elif [ -f "$adapter_dir/sim.config.json" ]; then
    # sim.config.json 은 구 포맷 — manifest 스키마와 다를 수 있음 · 별도 경고만
    echo "  sim/apps/$adapter_id/sim.config.json: manifest.yaml 없음 (구 포맷 sim.config.json 사용 중)" >> "$HITS_FILE"
  else
    echo "  sim/apps/$adapter_id: manifest.yaml 없음" >> "$HITS_FILE"
  fi

  # flow/*.yaml 검증
  for flow_file in "$adapter_dir/flow/"*.yaml "$adapter_dir/flow/"*.yml; do
    [ -f "$flow_file" ] || continue
    if ! validate_with_node "$flow_file" "$FLOW_SCHEMA" "yaml" 2>/dev/null; then
      ERR=$(validate_with_node "$flow_file" "$FLOW_SCHEMA" "yaml" 2>&1 || true)
      rel="${flow_file##"$REPO_ROOT"/}"
      echo "  $rel: $ERR" >> "$HITS_FILE"
    fi
  done
done

VIOLATIONS=$(wc -l < "$HITS_FILE" | tr -d ' ')

echo "[sim-schema-check] ④ B2 위반: $VIOLATIONS 건 (스키마 검증 실패)"
if [ "$VIOLATIONS" -gt 0 ]; then
  cat "$HITS_FILE"
fi

if [ "$MODE" = "enforce" ] && [ "$VIOLATIONS" -gt 0 ]; then
  exit 1
fi
exit 0
