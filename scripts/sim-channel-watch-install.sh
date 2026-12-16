#!/bin/bash
# M1-1216-C: 설계심 채널 감시 장치 launchd 항목 설치 (Air).
#   기본 = plist 를 ~/Library/LaunchAgents 에 놓고 plutil 검사까지만 (load 안 함).
#   --load   = bootout 후 bootstrap (실제 시작 · 첫 실행은 지금까지 들어온 것을 '본 것'으로만 표시하고 일감 0건)
#   --remove = bootout 후 plist 삭제 (상태 폴더 ~/.hub-runner/sim-watch 는 남김) · plist 가 없으니 재부팅 뒤에도 다시 안 켜짐
#              (-w 없는 `launchctl unload` 는 plist 가 남아 재로그인 때 다시 켜지므로 끄는 법으로 쓰지 않는다 · R0-1217-A B2)
#   전제: ~/.peer-watch-relay 가 이 스크립트가 들어간 main 으로 갱신돼 있어야 함 (peer-watch 가 5분마다 reset).
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
LABEL=com.curiocity.sim-channel-watch
PLIST="$HOME/Library/LaunchAgents/$LABEL.plist"
if [ "${1:-}" = "--remove" ]; then
  launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
  rm -f "$PLIST"
  [ -e "$PLIST" ] && { echo "plist 를 못 지움: $PLIST"; exit 1; }
  echo "제거함: $LABEL · plist 삭제 · 재부팅 뒤에도 안 켜짐 (다시 켜려면 --load)"; exit 0
fi
mkdir -p "$HOME/.hub-runner/sim-watch" "$HOME/Library/LaunchAgents"
sed "s#__HOME__#$HOME#g" "$HERE/launchd/$LABEL.plist" > "$PLIST"
plutil -lint "$PLIST"
if [ "${1:-}" = "--load" ]; then
  [ -f "$HOME/.peer-watch-relay/scripts/sim-channel-watch.mjs" ] || { echo "~/.peer-watch-relay 가 아직 이 스크립트를 못 받음 — peer-watch 가 한 번 돈 뒤 다시"; exit 1; }
  launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
  launchctl bootstrap "gui/$(id -u)" "$PLIST"
  echo "loaded: $LABEL · 로그 ~/.hub-runner/sim-watch.log · 상태 ds watch status"
else
  echo "설치만 함(load 안 함): $PLIST — 시작하려면 --load"
fi
