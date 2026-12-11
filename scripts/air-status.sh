#!/bin/bash
# scripts/air-status.sh · MBP `airstat` 원본 (M1-1211-B ③: 옛 "cmux 허브 칸" 섹션 → tmux 세션/칸)
#   원래 MBP ~/bin/air-status.sh 로만 있던 것을 repo 로 올림. 설치: cp scripts/air-status.sh ~/bin/ (MBP)
AIR_HOST="${AIR_HOST:-air}"
remote() { if [ "$(hostname -s)" = "AIR-M1" ] || [ "$AIR_HOST" = "local" ]; then bash -c "$1"; else ssh "$AIR_HOST" "$1"; fi; }
echo "=== Air 상태 · $(date '+%m-%d %H:%M:%S') ==="
remote '
export PATH=/opt/homebrew/bin:$PATH
echo "--- 기본"; uptime; pmset -g batt | tail -1; pmset -g | grep -E "disablesleep|SleepDisabled" | head -1
echo "--- 러너"
pgrep -fl "hub-runner.mjs" | head -2 || echo "러너 프로세스 없음"
grep -h "시작 · v" ~/.hub-runner/launchd.err.log | tail -1 | cut -c1-140
echo "self-update 마지막: $(grep -h "self-update" ~/.hub-runner/launchd.err.log | tail -1 | cut -c1-160)"
echo "--- status-wt"
if git -C ~/.hub-runner/status-wt rev-parse --is-inside-work-tree >/dev/null 2>&1 && [ -e ~/.hub-runner/status-wt/.git ]; then
  echo "worktree OK · $(git -C ~/.hub-runner/status-wt log -1 --format="%h %cr")"
else echo "!! status-wt 가 worktree 아님"; fi
ls -d ~/.hub-runner/status-wt.quarantine-* 2>/dev/null | tail -3
echo "--- tmux 허브 세션 (hub-m0 … hub-r0)"
n=$(tmux ls -F "#{session_name}" 2>/dev/null | grep -c "^hub-")
echo "hub-* 세션 ${n}개 $( [ "$n" = 5 ] && echo OK || echo "!! 5개 아님 · launchctl kickstart gui/$(id -u)/com.curiocity.hubs-tmux")"
for h in m0 m1 m2 m3 r0; do
  if tmux has-session -t "=hub-$h" 2>/dev/null; then
    tmux list-panes -s -t "=hub-$h" -F "  hub-$h #{pane_id} #{pane_current_command} · #{pane_title}$( [ "$(tmux display -p -t "=hub-$h:" "#{session_attached}")" != 0 ] && echo " (attach 중)")" | head -1
  else echo "  hub-$h !! 없음"; fi
done
launchctl print gui/$(id -u)/com.curiocity.hubs-tmux 2>/dev/null | grep -m1 "last exit code" | sed "s/^\s*/hubs-tmux agent: /"
'
