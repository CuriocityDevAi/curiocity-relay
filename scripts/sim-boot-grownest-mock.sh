#!/usr/bin/env bash
# sim-boot-grownest-mock.sh — P-7 · M1-1203-F
# GrowNest 모의 어댑터 (echo READY 후 종료).
# 실제 앱 기동 아님 — 스키마 통과 증명 전용.
# 실 구현 시 이 파일을 Express 5 + pg 기동 로직으로 교체.

set -euo pipefail

PORT=3000
while [[ $# -gt 0 ]]; do
  case "$1" in
    --port) PORT="$2"; shift 2 ;;
    *)      shift ;;
  esac
done

echo "[grownest-mock] dummy adapter — no real server"
echo "READY ${PORT}"
exit 0
