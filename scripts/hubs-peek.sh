#!/bin/bash
# scripts/hubs-peek.sh · `hub all` 본체 = Air 허브 5세션 상태 한 줄 요약 (M1-1211-B ③ · 결정 B)
#   예: hubs 5/5 · m0 idle · m1 ⠐ M1-1211-B(claude) · m2 idle · m3 idle · r0 ✓ R0-1211-A
#   (👁 = 누군가 attach 중). 칸 화면은 hub <hub> 로.  5초마다 갱신은 이 파일을 직접: hubs-peek.sh -w (hub all 에는 없음)
AIR_HOST="${AIR_HOST:-air}"
CMD='/opt/homebrew/bin/node ~/.hub-runner/bin/hubs-tmux.mjs status 2>/dev/null || /opt/homebrew/bin/tmux ls 2>&1 | grep "^hub-" || echo "hub-* 세션 없음"'
run() { if [ "$(hostname -s)" = "AIR-M1" ] || [ "$AIR_HOST" = "local" ]; then bash -c "$CMD"; else ssh -o ConnectTimeout=10 "$AIR_HOST" "$CMD"; fi; }
if [ "${1:-}" = "-w" ]; then while true; do printf '\r\033[K%s  %s' "$(date +%H:%M:%S)" "$(run | tr -d '\n')"; sleep 5; done; fi
run
