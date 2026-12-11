#!/bin/bash
# M1-1211-E: Air → iMac 감시 launchd agent 설치 (Air 에서 실행).
#   - ~/.peer-watch-relay 에 relay 얕은 clone (러너 폴더와 별개 · gh credential helper)
#   - ~/Library/LaunchAgents/com.curiocity.peer-watch.plist 설치 후 bootstrap (RunAtLoad → 즉시 1회)
#   사용: bash scripts/peer-watch-install.sh            설치/갱신
#         bash scripts/peer-watch-install.sh --status   상태
#         bash scripts/peer-watch-install.sh --uninstall
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
LABEL=com.curiocity.peer-watch
PLIST="$HOME/Library/LaunchAgents/$LABEL.plist"
CLONE="$HOME/.peer-watch-relay"
LOG="$HOME/.hub-runner/peer-watch.log"
case "${1:-}" in
  --uninstall)
    launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
    rm -f "$PLIST"; echo "peer-watch 제거됨 (clone $CLONE 은 남김)"; exit 0 ;;
  --status)
    launchctl print "gui/$(id -u)/$LABEL" 2>/dev/null | grep -E "state =|last exit code|run interval" || echo "미설치"
    tail -6 "$LOG" 2>/dev/null || true
    # 토픽 값은 출력 금지 — 첫 줄에 내용이 있는지만 본다
    if head -n1 "$HOME/.peer-watch/ntfy-topic" 2>/dev/null | grep -q '[^[:space:]]'; then echo "ntfy: 설정됨"; else echo "ntfy: 없음"; fi
    exit 0 ;;
esac
command -v gh >/dev/null && gh auth status >/dev/null 2>&1 || { echo "gh 로그인 필요: gh auth login"; exit 1; }
if [ ! -d "$CLONE/.git" ]; then
  git clone -q --depth=1 https://github.com/CuriocityDevAi/curiocity-relay.git "$CLONE"
fi
git -C "$CLONE" config credential.helper "!$(command -v gh) auth git-credential"
git -C "$CLONE" fetch -q --depth=1 origin main && git -C "$CLONE" reset -q --hard origin/main
[ -f "$CLONE/scripts/peer-watch.mjs" ] || { echo "main 에 scripts/peer-watch.mjs 없음 — PR 머지 후 다시 실행"; exit 1; }
/opt/homebrew/bin/node "$CLONE/scripts/peer-watch.mjs" --selftest
mkdir -p "$HOME/.hub-runner" "$HOME/Library/LaunchAgents"
sed "s#__HOME__#$HOME#g" "$HERE/launchd/$LABEL.plist" > "$PLIST"
plutil -lint "$PLIST"
launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
launchctl bootstrap "gui/$(id -u)" "$PLIST"
sleep 8
tail -3 "$LOG"
echo "설치 완료 · 5분마다 iMac heartbeat 확인 · 로그 $LOG"
