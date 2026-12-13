#!/usr/bin/env bash
# scripts/sim-replay.sh — M3-1213-G (L3) · 승인된 길을 사람 없이 새 DB 에서 다시 걷는다.
#
#   bash scripts/sim-replay.sh [--paths <id,...>] [--storeport-sha <sha>] [--fork-sha <sha>] [--strict]
#
#   --paths <id,...>       이 길만 (기본: 승인된 길 전부)
#   --storeport-sha <sha>  --fork-sha <sha>   시험할 코드 (기본: 지금 main · master 를 한 번 조회해 고정)
#   --strict               재생 불가인 길이 있으면 종료 코드 1 (기본: 0 + 경고)
#   --channel <dir>        정답지 폴더 (기본: 채널 저장소를 임시 폴더에 새로 받음). 어느 쪽이든 사본에서 읽기만 한다
#   --out <dir>            결과 · 로그 · 스샷 폴더 (기본: ~/.hub-runner/sim-replay/<시각>)
#   --break <이름>         앱 화면을 일부러 망가뜨리고 걷는다 — 빨강이 나와야 정상 (sim.config.json replay.breaks)
#
# 종료 코드: 0 초록(또는 재생할 길 없음) · 1 빨강 있음 · 2 환경 오류(서버가 안 뜸 · SHA 없음 · 채널 못 읽음) · 130 · 143 취소
set -uo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
[[ "${1:-}" == "-h" || "${1:-}" == "--help" ]] && { sed -n '2,15p' "$0"; exit 0; }
# 어느 저장소가 어느 화면(레인)인지는 여기서만 안다 — 재생기 본체는 앱을 모른다.
args=(--app "${SIM_APP:-meros-pos-cd}")
while [[ $# -gt 0 ]]; do
  case "$1" in
    --storeport-sha) args+=(--sha "cd=${2:-}"); shift; [[ $# -gt 0 ]] && shift ;;
    --fork-sha) args+=(--sha "pos=${2:-}"); shift; [[ $# -gt 0 ]] && shift ;;
    *) args+=("$1"); shift ;;
  esac
done
exec node "$ROOT/sim/core/replay/run.mjs" "${args[@]}"
