#!/bin/bash
# scripts/hubview-live.sh · MBP `hubview-live <hub>` = Air 허브 tmux 세션 hub-<hub> 에 끼어들기(입력 가능) (M1-1211-B ③)
#   주의: 여기서 친 키는 그 허브의 클로드코드로 바로 들어간다. 러너가 투입 중이면 건드리지 말 것.
#   나가기(세션 유지) = Ctrl-b d
H="${1:?사용: hubview-live <m0|m1|m2|m3|r0>}"
case "$H" in m0|m1|m2|m3|r0) ;; *) echo "hub 는 m0 m1 m2 m3 r0 중 하나"; exit 2;; esac
AIR_HOST="${AIR_HOST:-air}"
T=/opt/homebrew/bin/tmux
CMD="$T has-session -t '=hub-$H' 2>/dev/null || { echo 'tmux 세션 hub-$H 없음'; exit 1; }; TERM=xterm-256color exec $T attach -t '=hub-$H'"
if [ "$(hostname -s)" = "AIR-M1" ] || [ "$AIR_HOST" = "local" ]; then exec bash -c "$CMD"; else exec ssh -t "$AIR_HOST" "$CMD"; fi
