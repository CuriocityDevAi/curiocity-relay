#!/bin/bash
# scripts/hubview-live.sh · `hub live <hub>` 본체 = Air 허브 tmux 세션 hub-<hub> 에 끼어들기(입력 가능) (M1-1211-B ③ · M1-1213-AJ)
#   주의: 여기서 친 키는 그 허브의 클로드코드로 바로 들어간다. 러너가 투입 중이면 건드리지 말 것.
#   나가기(세션 유지) = Ctrl-b d.  AIR_HOST 로 대상 변경 (기본 air). Air 에서 실행하면 로컬 attach.
H="${1:-}"
case "$H" in m0|m1|m2|m3|r0) ;; *) echo "쓰는 법: hub live <허브> — 쓸 수 있는 허브: m0 m1 m2 m3 r0"; exit 2;; esac
AIR_HOST="${AIR_HOST:-air}"
T=/opt/homebrew/bin/tmux
MSG='끼어드는 중 — 치는 글자가 허브에 들어갑니다 · 나가기 Ctrl-b 다음 d'
echo "$MSG"
# tmux 가 화면을 덮으므로 같은 줄을 허브 화면 아래에도 5초 띄운다(키를 치면 사라지고 그 키는 허브에 들어감). -u = ssh 창에 LANG 이 없어도 한글 유지
CMD="export TERM=xterm-256color; $T has-session -t '=hub-$H' 2>/dev/null || { echo 'tmux 세션 hub-$H 없음'; exit 1; }; exec $T -u attach -t '=hub-$H' \\; display-message -d 5000 '$MSG'"
if [ "$(hostname -s)" = "AIR-M1" ] || [ "$AIR_HOST" = "local" ]; then exec bash -c "$CMD"; else exec ssh -o ConnectTimeout=10 -t "$AIR_HOST" "$CMD"; fi
