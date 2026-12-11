#!/bin/bash
# M1-1212-A: 텔레그램 조치 세션 자동 복귀 launchd agent 설치 (Air · 머지 후 Kyu 가 1회 실행).
#   tg-session.sh → ~/.hub-runner/bin/ 복사 · plist 설치 · bootstrap (RunAtLoad → 즉시 1회 확인)
#   이미 떠 있는 tg 세션은 건드리지 않는다.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
LABEL=com.curiocity.tg-session
PLIST="$HOME/Library/LaunchAgents/$LABEL.plist"
mkdir -p "$HOME/.hub-runner/bin"
cp "$HERE/tg-session.sh" "$HOME/.hub-runner/bin/tg-session.new.sh"
chmod +x "$HOME/.hub-runner/bin/tg-session.new.sh"
bash -n "$HOME/.hub-runner/bin/tg-session.new.sh"
mv "$HOME/.hub-runner/bin/tg-session.new.sh" "$HOME/.hub-runner/bin/tg-session.sh"
sed "s#__HOME__#$HOME#g" "$HERE/launchd/$LABEL.plist" > "$PLIST"
plutil -lint "$PLIST"
launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
launchctl bootstrap "gui/$(id -u)" "$PLIST"
"$HOME/.hub-runner/bin/tg-session.sh" --enable-only   # 텔레그램 플러그인 = tg 세션에서만 (되돌리기: ~/.hub-runner/bin/tg-session.sh --revert)
sleep 2
"$HOME/.hub-runner/bin/tg-session.sh" --status
