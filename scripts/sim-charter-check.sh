#!/usr/bin/env bash
# sim-charter-check.sh — H1 헌장 자동 검사 묶음 (5개)
# 각 검사를 실행하고 결과를 한 표로 출력.
# 출력 마지막 줄 형식 (기계 파싱용):
#   CHARTER_VIOLATIONS: n1 n2 n3 n4 n5 TOTAL:N MODE:report|enforce
#
# 사용법: sim-charter-check.sh [--mode report|enforce]

set -uo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
MODE="report"
while [[ $# -gt 0 ]]; do
  case "$1" in --mode) MODE="$2"; shift 2;; *) shift;; esac
done

extract_count() {
  # 출력에서 "위반: N 건" 또는 "위반: N 개" 패턴에서 숫자 추출
  grep -oE '[0-9]+[[:space:]]+(건|개[[:space:]]+파일|개)' | head -1 | grep -oE '^[0-9]+'
}

echo "======================================="
echo " 설계심 헌장 자동 검사 (H1 · 5종)"
echo " 모드: $MODE"
echo "======================================="
echo ""

V1=0; V2=0; V3=0; V4=0; V5=0
OUT1=""; OUT2=""; OUT3=""; OUT4=""; OUT5=""

OUT1=$(bash "$SCRIPT_DIR/sim-naming-check.sh" --mode report 2>&1)
V1=$(echo "$OUT1" | extract_count || echo 0)
V1=${V1:-0}

OUT2=$(bash "$SCRIPT_DIR/sim-adapter-check.sh" --mode report 2>&1)
V2=$(echo "$OUT2" | extract_count || echo 0)
V2=${V2:-0}

OUT3=$(bash "$SCRIPT_DIR/sim-fake-server-check.sh" --mode report 2>&1)
V3=$(echo "$OUT3" | grep -oE 'A1 위반: [0-9]+' | grep -oE '[0-9]+$' || echo 0)
V3=${V3:-0}

OUT4=$(bash "$SCRIPT_DIR/sim-schema-check.sh" --mode report 2>&1)
V4=$(echo "$OUT4" | extract_count || echo 0)
V4=${V4:-0}

OUT5=$(bash "$SCRIPT_DIR/sim-model-check.sh" --mode report 2>&1)
V5=$(echo "$OUT5" | extract_count || echo 0)
V5=${V5:-0}

# 세부 출력
echo "$OUT1"
echo ""
echo "$OUT2"
echo ""
echo "$OUT3"
echo ""
echo "$OUT4"
echo ""
echo "$OUT5"
echo ""

# 집계 표
TOTAL=$((V1 + V2 + V3 + V4 + V5))
printf "%-3s %-40s %8s %8s\n" "#" "검사 (헌장 조항)" "위반 수" "상태"
printf "%s\n" "------------------------------------------------------------"
for row in \
  "① sim-naming-check    (A4):$V1" \
  "② sim-adapter-check   (A5):$V2" \
  "③ sim-fake-server-check(A1):$V3" \
  "④ sim-schema-check    (B2):$V4" \
  "⑤ sim-model-check     (B1):$V5"; do
  num="${row%%[[:space:]]*}"
  rest="${row#* }"
  name="${rest%%:*}"
  count="${rest##*:}"
  if [ "$count" -eq 0 ] 2>/dev/null; then
    status="PASS"
  else
    status="FAIL"
  fi
  printf "%-3s %-40s %8s %8s\n" "$num" "$name" "$count" "$status"
done
printf "%s\n" "------------------------------------------------------------"
printf "%-44s %8s\n" "합계" "$TOTAL"
echo ""

# 기계 파싱용 한 줄 요약
echo "CHARTER_VIOLATIONS: $V1 $V2 $V3 $V4 $V5 TOTAL:$TOTAL MODE:$MODE"

if [ "$MODE" = "enforce" ] && [ "$TOTAL" -gt 0 ]; then
  echo "[sim-charter-check] FAIL (enforce 모드 · 총 $TOTAL 위반)"
  exit 1
fi
exit 0
