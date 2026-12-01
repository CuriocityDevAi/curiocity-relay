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
// M0-1201-N — 코드형 토큰(PAY-* 처럼 대문자+대시) 및 사용자 라벨도 TERMS 로.
// 매니페스트가 선언한 cell_labels/paths 의 키·값이 코어에 유출되면 A4 위반.
const labels = (d.cell_labels && typeof d.cell_labels === 'object') ? d.cell_labels : {};
for (const k of Object.keys(labels)) {
  // 키: PAY-* 같은 코드형 식별자 (A-Z, 0-9, dash, 길이 3+).
  if (/^[A-Z][A-Z0-9-]{2,}$/.test(k)) out.push(k);
  const v = labels[k];
  // 값: 사용자 라벨 (한국어 등) — 길이 2+.
  if (typeof v === 'string' && v.trim().length >= 2) out.push(v.trim());
}
(d.paths || []).forEach(p => {
  if (p && typeof p.title === 'string' && p.title.trim().length >= 2) out.push(p.title.trim());
  if (p && typeof p.id === 'string' && /^[A-Z][A-Z0-9-]{1,}$/.test(p.id)) out.push(p.id);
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
// M0-1201-N — row.ko(사용자 라벨) · row.spec(PAY-* 코드형 토큰) 도 TERMS.
for (const table of Object.values(d)) {
  if (!table || typeof table !== 'object') continue;
  for (const row of Object.values(table)) {
    if (!row || typeof row !== 'object') continue;
    if (typeof row.ko === 'string' && row.ko.trim().length >= 2) console.log(row.ko.trim());
    if (typeof row.spec === 'string') {
      for (const cell of row.spec.split(',').map(s => s.trim()).filter(Boolean)) {
        if (/^[A-Z][A-Z0-9-]{2,}$/.test(cell)) console.log(cell);
      }
    }
  }
}
NODE_EOF
  done
done

# --- 2. 용어 목록 정제 (중복 제거 · 2자 이하 제거) ---
# ASCII · 비-ASCII(CJK 라벨) 두 갈래. ASCII 는 \b 경계 패턴, 비-ASCII 는 fixed-string.
ASCII_TERMS_FILE="$(mktemp)"
UNICODE_TERMS_FILE="$(mktemp)"
trap 'rm -f "$TERMS_FILE" "$HITS_FILE" "$ASCII_TERMS_FILE" "$UNICODE_TERMS_FILE"' EXIT

sort -u "$TERMS_FILE" | awk 'length($0)>=3' | while IFS= read -r line; do
  # 비-ASCII 문자가 하나라도 있으면 UNICODE, 아니면 ASCII.
  if LC_ALL=C grep -q '[^[:print:][:space:]]' <<< "$line"; then
    echo "$line" >> "$UNICODE_TERMS_FILE"
  else
    echo "$line" >> "$ASCII_TERMS_FILE"
  fi
done

ASCII_TERMS=$(tr '\n' '|' < "$ASCII_TERMS_FILE" | sed 's/|$//')

if [ -z "$ASCII_TERMS" ] && [ ! -s "$UNICODE_TERMS_FILE" ]; then
  echo "[sim-naming-check] 어댑터 없음 또는 용어 추출 실패"
  exit 0
fi

# --- 3. sim/core/** 검색 (node_modules 제외) ---
while IFS= read -r file; do
  # 3a. ASCII 용어: \b(..|..)\b
  if [ -n "$ASCII_TERMS" ]; then
    grep -nE "\b($ASCII_TERMS)\b" "$file" 2>/dev/null | sed "s|^|  ${file##"$REPO_ROOT"/}:|" >> "$HITS_FILE" || true
  fi
  # 3b. 비-ASCII 용어: 고정 문자열 매칭 (grep -F). 한 줄에 하나.
  if [ -s "$UNICODE_TERMS_FILE" ]; then
    grep -nF -f "$UNICODE_TERMS_FILE" "$file" 2>/dev/null | sed "s|^|  ${file##"$REPO_ROOT"/}:|" >> "$HITS_FILE" || true
  fi
done < <(find "$REPO_ROOT/sim/core" \
  \( -name "*.js" -o -name "*.mjs" -o -name "*.html" -o -name "*.ts" \) \
  ! -path "*/node_modules/*" 2>/dev/null)

VIOLATIONS=$(wc -l < "$HITS_FILE" | tr -d ' ')

# --- 4. 결과 출력 ---
echo "[sim-naming-check] ① A4 위반: $VIOLATIONS 건"
UNICODE_COUNT=$(wc -l < "$UNICODE_TERMS_FILE" 2>/dev/null | tr -d ' ' || echo 0)
echo "  ASCII 용어: $(echo "$ASCII_TERMS" | tr '|' ' ')"
if [ "$UNICODE_COUNT" -gt 0 ]; then
  echo "  비-ASCII 용어 수: $UNICODE_COUNT (라벨·CJK — 고정 문자열 매칭)"
fi
if [ "$VIOLATIONS" -gt 0 ]; then
  cat "$HITS_FILE"
fi

if [ "$MODE" = "enforce" ] && [ "$VIOLATIONS" -gt 0 ]; then
  exit 1
fi
exit 0
