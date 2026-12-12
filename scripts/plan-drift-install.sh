#!/bin/bash
# M1-1212-H: plan-drift launchd agent 설치 (Air).
#   기본 = plist 를 ~/Library/LaunchAgents 에 놓고 plutil 검사까지만 (load 안 함).
#   --load = bootout 후 bootstrap (실제 시작). 머지 뒤 Kyu 가 Air 에서 1번:  bash scripts/plan-drift-install.sh --load
#   전제: ~/.peer-watch-relay (peer-watch 설치 때 만든 clone) 가 이 스크립트가 들어간 main 으로 갱신돼 있어야 함 (peer-watch 가 5분마다 reset).
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
LABEL=com.curiocity.plan-drift
PLIST="$HOME/Library/LaunchAgents/$LABEL.plist"
mkdir -p "$HOME/.hub-runner" "$HOME/Library/LaunchAgents"
sed "s#__HOME__#$HOME#g" "$HERE/launchd/$LABEL.plist" > "$PLIST"
plutil -lint "$PLIST"
if [ "${1:-}" = "--load" ]; then
  [ -f "$HOME/.peer-watch-relay/scripts/plan-drift.mjs" ] || { echo "~/.peer-watch-relay 가 아직 이 스크립트를 못 받음 — peer-watch 가 한 번 돈 뒤 다시"; exit 1; }
  launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
  launchctl bootstrap "gui/$(id -u)" "$PLIST"
  echo "loaded: $LABEL · 로그 ~/.hub-runner/plan-drift.log"
else
  echo "설치만 함(load 안 함): $PLIST — 시작하려면 --load"
fi
