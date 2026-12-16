#!/bin/bash
# M1-1217-C: 원장 자동 동기화(ledger-sync) launchd agent 설치 · 켜기 · 끄기 · 상태 (Air).
#   bash scripts/ledger-sync-install.sh            plist 를 ~/Library/LaunchAgents 에 놓고 plutil 검사까지만 (load 안 함)
#   bash scripts/ledger-sync-install.sh --load     bootout 후 bootstrap (실제 시작) — 머지 뒤 오케가 Air 에서 1번
#   bash scripts/ledger-sync-install.sh --remove   launchd 에서 내리고 plist 삭제
#   ds sync on|off|status                          (scripts/ds.sh 가 이 파일의 on/off/status 로 넘긴다)
#     off = OFF 파일(~/.hub-runner/ledger-sync/OFF) — 다음 회차부터 아무것도 안 함 · 재부팅 뒤에도 꺼진 채
#     on  = OFF 파일 지움 (launchd 에 안 올라가 있으면 --load 하라고 알려 줌)
# 전제: ~/.peer-watch-relay (peer-watch 설치 때 만든 clone) 가 이 스크립트가 들어간 main 으로 갱신돼 있어야 함.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
LABEL=com.curiocity.ledger-sync
PLIST="$HOME/Library/LaunchAgents/$LABEL.plist"
STATE="${LEDGER_SYNC_STATE:-$HOME/.hub-runner/ledger-sync}"
LOG="$HOME/.hub-runner/ledger-sync.log"
loaded() { launchctl print "gui/$(id -u)/$LABEL" >/dev/null 2>&1; }

case "${1:-}" in
  off)
    mkdir -p "$STATE"; echo "ds sync off $(date -u +%FT%TZ)" > "$STATE/OFF"
    echo "원장 자동 동기화 꺼짐 — 다음 회차부터 아무것도 안 함 (켜려면 ds sync on)" ;;
  on)
    rm -f "$STATE/OFF"
    if loaded; then echo "원장 자동 동기화 켜짐 — 10분마다 끝난 항목을 닫음"
    else echo "OFF 파일은 지웠지만 launchd 에 안 올라가 있음 — bash $HERE/ledger-sync-install.sh --load"; fi ;;
  status)
    if [ -f "$STATE/OFF" ]; then echo "꺼짐 ($(cat "$STATE/OFF")) · 켜려면 ds sync on"
    elif loaded; then echo "켜짐 · 10분마다"
    else echo "설치 안 됨(launchd 에 없음) · bash $HERE/ledger-sync-install.sh --load"; fi
    [ -f "$STATE/last.json" ] && node -e 'const j=require(process.argv[1]);console.log(`마지막 회차 ${j.at} · ${j.result}${j.closed?.length?` · 닫음 ${j.closed.map(c=>c.id).join(" ")}`:""}${j.error?` · ${j.error}`:""}`)' "$STATE/last.json" || true
    [ -f "$LOG" ] && { echo "로그 끝 3줄:"; tail -3 "$LOG"; } || true ;;
  --remove)
    launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
    rm -f "$PLIST"; echo "내림: $LABEL (plist 삭제)" ;;
  ""|--load)
    mkdir -p "$HOME/.hub-runner" "$HOME/Library/LaunchAgents"
    sed "s#__HOME__#$HOME#g" "$HERE/launchd/$LABEL.plist" > "$PLIST"
    plutil -lint "$PLIST"
    if [ "${1:-}" = "--load" ]; then
      [ -f "$HOME/.peer-watch-relay/scripts/ledger-sync.mjs" ] || { echo "~/.peer-watch-relay 가 아직 이 스크립트를 못 받음 — peer-watch 가 한 번 돈 뒤 다시"; exit 1; }
      gh auth status >/dev/null 2>&1 || echo "⚠ gh 인증이 없음 — PR 조건은 '확인 불가'로 남고 닫히지 않음 (gh auth login)"
      launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
      launchctl bootstrap "gui/$(id -u)" "$PLIST"
      echo "loaded: $LABEL · 로그 $LOG · 끄기 ds sync off"
    else
      echo "설치만 함(load 안 함): $PLIST — 시작하려면 --load"
    fi ;;
  *) sed -n '2,9p' "$0"; exit 2 ;;
esac
