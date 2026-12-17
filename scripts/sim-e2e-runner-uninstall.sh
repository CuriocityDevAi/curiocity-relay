#!/bin/bash
# scripts/sim-e2e-runner-uninstall.sh · sim-e2e 전용 러너 지우기 (M3-1217-X · M3-1218-B)
#
# 쉬운 말:
#   scripts/sim-e2e-runner-install.sh 로 깐 러너를 서비스에서 내리고, GitHub 에서 등록을 풀고,
#   ~/actions-runner-relay-sim 폴더를 지운다. 다른 폴더(상시 설계심 · hub-runner)는 건드리지 않는다.
#
# Usage:
#   read -rs RUNNER_TOKEN && export RUNNER_TOKEN      (토큰을 명령줄에 쓰지 않는다 · zsh 기록에 남음)
#   bash scripts/sim-e2e-runner-uninstall.sh
#   unset RUNNER_TOKEN
#   bash scripts/sim-e2e-runner-uninstall.sh --dry-run    (할 일만 출력)
#   bash scripts/sim-e2e-runner-uninstall.sh --help
#
# 지우기 토큰은 등록 토큰과 다르다(…/actions/runners/remove-token · docs/sim-e2e-runner.md 되돌리는 법).
# 토큰이 없으면 서비스 내리기 · 폴더 지우기만 하고, GitHub 쪽 등록은 웹 화면에서 지우라고 알린다.
#
# 종료 코드: 0 성공 · 1 사용법 오류 · 2 안전 가드에 막힘.

set -euo pipefail

RUNNER_DIR="$HOME/actions-runner-relay-sim"
DRY_RUN=0
for a in "$@"; do
  case "$a" in
    --dry-run) DRY_RUN=1 ;;
    -h|--help) sed -n '2,16p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) echo "모르는 인자: $a (--dry-run · --help 만)" >&2; exit 1 ;;
  esac
done

say() { echo "[sim-e2e-uninstall] $*"; }

if [[ ! -d "$RUNNER_DIR" ]]; then
  say "없음: $RUNNER_DIR — 할 일 없음"
  exit 0
fi
if [[ ! -x "$RUNNER_DIR/config.sh" ]]; then
  say "멈춤: $RUNNER_DIR 에 config.sh 가 없음 — 러너 폴더가 아닐 수 있어 지우지 않는다" >&2
  exit 2
fi

has_token=$([[ -n "${RUNNER_TOKEN:-}" ]] && echo 1 || echo 0)
say "폴더: $RUNNER_DIR · 지우기 토큰: $([[ $has_token == 1 ]] && echo '환경 변수에 있음(안 찍음)' || echo '없음')"

if [[ $DRY_RUN -eq 1 ]]; then
  say "할 일: ./svc.sh stop · ./svc.sh uninstall (서비스가 깔려 있으면)"
  if [[ $has_token == 1 ]]; then say "할 일: ./config.sh remove --token \"\$RUNNER_TOKEN\""; else say "할 일: (토큰 없음) GitHub Settings → Actions → Runners 에서 직접 지우라고 알림"; fi
  say "할 일: rm -rf $RUNNER_DIR"
  say "dry-run 끝 · 바뀐 것 없음"
  exit 0
fi

cd "$RUNNER_DIR"
if [[ -f .service ]]; then
  ./svc.sh stop || true
  ./svc.sh uninstall || true
fi
if [[ $has_token == 1 ]]; then
  ./config.sh remove --token "$RUNNER_TOKEN"
  unset RUNNER_TOKEN
else
  say "GitHub 쪽 등록은 남아 있음 — Settings → Actions → Runners 에서 이 러너를 Remove"
fi
cd "$HOME"
rm -rf "$RUNNER_DIR"
say "지움: $RUNNER_DIR"
