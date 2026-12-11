#!/bin/bash
# scripts/hubview.sh · MBP `hubview <hub>` = Air 허브 tmux 세션 hub-<hub> 읽기 전용 보기 (M1-1211-B ③ · 결정 B)
#   사용: hubview m0   (m0 m1 m2 m3 r0) — MBP cmux 칸 5개에서 각각 하나씩 띄우는 용도.
#   tmux attach -r : 키 입력이 칸으로 가지 않고 창 크기도 바꾸지 않음(ignore-size). 나가기 = Ctrl-b d
#   AIR_HOST 로 대상 변경 (기본 air). Air 에서 직접 실행하면 로컬 attach.
H="${1:?사용: hubview <m0|m1|m2|m3|r0>}"
case "$H" in m0|m1|m2|m3|r0) ;; *) echo "hub 는 m0 m1 m2 m3 r0 중 하나"; exit 2;; esac
AIR_HOST="${AIR_HOST:-air}"
T=/opt/homebrew/bin/tmux
CMD="$T has-session -t '=hub-$H' 2>/dev/null || { echo 'tmux 세션 hub-$H 없음 — Air: launchctl kickstart gui/\$(id -u)/com.curiocity.hubs-tmux'; exit 1; }; exec $T attach -r -t '=hub-$H'"
if [ "$(hostname -s)" = "AIR-M1" ] || [ "$AIR_HOST" = "local" ]; then exec bash -c "$CMD"; else exec ssh -t "$AIR_HOST" "$CMD"; fi
