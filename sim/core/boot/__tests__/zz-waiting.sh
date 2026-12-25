#!/usr/bin/env bash
# 임시(R0-1219-FX) — 살아 있는 ds.sh 를 app_waiting 이 몇 번이나 "없다" 고 보나 (옛것 · 새것)
set -uo pipefail
if [[ "${1:-}" == ds.sh ]]; then sleep 100; exit; fi
bash "$0" ds.sh & pid=$!; sleep 0.3; n=${N:-1500} bad=0; codes=""
for ((i=0;i<n;i++)); do ps -o command= -p "$pid" 2>/dev/null | grep -qE 'ds\.sh|cmds\.sh'; s="${PIPESTATUS[*]}"; [[ "$s" == "0 0" ]] || { bad=$((bad+1)); codes="$s"; }; done
echo "옛것: $n 번 중 $bad 번 틀림 (종료들 $codes)"; bad=0
for ((i=0;i<n;i++)); do [[ "$(ps -o command= -p "$pid" 2>/dev/null)" == *ds.sh* ]] || bad=$((bad+1)); done
echo "새것: $n 번 중 $bad 번 틀림"
command -v strace >/dev/null && strace -f -e trace=write ps -o command= -p "$pid" 2>&1 >/dev/null | grep -a 'write(1' | cut -c1-120
pkill -P "$pid"; kill "$pid"
