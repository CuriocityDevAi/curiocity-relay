#!/bin/bash
# M2-1219-EL: 끝난 폴더 치우기 · 디스크 여유 보기를 켜고 끈다 (Air 에서 실행). 규칙 = docs/worktree-sweep.md
#   인자 없이 부르면 사용법만 보여 주고 아무것도 하지 않는다.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
SWEEP=com.curiocity.worktree-sweep
DISK=com.curiocity.disk-watch
AGENTS="$HOME/Library/LaunchAgents"
SRC="$HOME/.peer-watch-relay/scripts/worktree-sweep.mjs"

has() { grep -q -- "<string>$2</string>" "$AGENTS/$1.plist" 2>/dev/null; }
stop() { launchctl bootout "gui/$(id -u)/$1" 2>/dev/null || true; rm -f "$AGENTS/$1.plist"; }
start() {
  [ -f "$SRC" ] || { echo "~/.peer-watch-relay 가 아직 이 스크립트를 못 받음 — 머지되고 5분 뒤 다시"; exit 1; }
  mkdir -p "$HOME/.hub-runner" "$AGENTS"
  local label="$1" arg; shift
  stop "$label"
  sed "s#__HOME__#$HOME#g" "$HERE/launchd/$label.plist" > "$AGENTS/$label.plist"
  for arg in "$@"; do /usr/libexec/PlistBuddy -c "Add :ProgramArguments: string $arg" "$AGENTS/$label.plist"; done
  plutil -lint "$AGENTS/$label.plist"
  launchctl bootstrap "gui/$(id -u)" "$AGENTS/$label.plist"
}

case "${1:-}" in
  disk)  start "$DISK"; echo "켬: 한 시간마다 디스크 여유 보기 (지우지 않음)" ;;
  count) start "$SWEEP"; echo "켬: 날마다 04:40 세기만 (지우지 않음)" ;;
  apply) start "$SWEEP" --apply --keep-approved --report; echo "켬: 날마다 04:40 끝난 폴더 지우기 (승인 대본은 먼저 보관)" ;;
  off)   stop "$SWEEP"; stop "$DISK"; echo "둘 다 끔" ;;
  status)
    for l in "$SWEEP" "$DISK"; do
      if launchctl print "gui/$(id -u)/$l" >/dev/null 2>&1; then
        what="지우지 않음"
        if has "$l" --apply; then what="지우기"; if has "$l" --keep-approved; then what="지우기 · 승인 대본 보관"; fi; fi
        echo "$l: 켜짐 ($what)"
      else echo "$l: 꺼짐"; fi
      tail -1 "$HOME/.hub-runner/${l#com.curiocity.}.log" 2>/dev/null || true
    done ;;
  *) echo "사용: bash scripts/worktree-sweep-install.sh disk | count | apply | off | status"; exit 1 ;;
esac
