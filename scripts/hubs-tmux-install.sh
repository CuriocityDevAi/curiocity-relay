#!/bin/bash
# M1-1211-B ③: 허브별 tmux 세션(hub-*) 자동 생성 launchd agent 설치 (Air).
#   - tmux 없으면 brew install tmux
#   - scripts/hubs-tmux.mjs → ~/.hub-runner/bin/hubs-tmux.mjs 복사 (러너 본체와 독립 · repo 상태와 무관하게 동작)
#   - ~/Library/LaunchAgents/com.curiocity.hubs-tmux.plist 설치 후 bootstrap (RunAtLoad → 즉시 세션 생성)
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
LABEL=com.curiocity.hubs-tmux
PLIST="$HOME/Library/LaunchAgents/$LABEL.plist"
command -v tmux >/dev/null 2>&1 || /opt/homebrew/bin/brew install tmux
mkdir -p "$HOME/.hub-runner/bin"
cp "$HERE/hubs-tmux.mjs" "$HOME/.hub-runner/bin/hubs-tmux.new.mjs"
chmod +x "$HOME/.hub-runner/bin/hubs-tmux.new.mjs"
/opt/homebrew/bin/node --check "$HOME/.hub-runner/bin/hubs-tmux.new.mjs"
mv "$HOME/.hub-runner/bin/hubs-tmux.new.mjs" "$HOME/.hub-runner/bin/hubs-tmux.mjs"
sed "s#__HOME__#$HOME#g" "$HERE/launchd/$LABEL.plist" > "$PLIST"
plutil -lint "$PLIST"
launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
launchctl bootstrap "gui/$(id -u)" "$PLIST"
sleep 2
"$HOME/.hub-runner/bin/hubs-tmux.mjs" status
