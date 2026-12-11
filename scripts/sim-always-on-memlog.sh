#!/usr/bin/env bash
# scripts/sim-always-on-memlog.sh — M2-1211-F · 계획 S0 mem-log (launchd 5분 주기).
# 1줄 ndjson → ~/.hub-runner/mem-log/YYYYMMDD.ndjson
#   {at, free_pct, used_gb, swap_used_mb, top:[{rss_mb,pid,cmd}×8], warn?}
# used_gb = (active + wired + compressed) 페이지 × pagesize. 13GB 초과 시 warn + warn.log 1줄.
# 외부 의존 없음(bash · awk · vm_stat · sysctl · ps). 러너 status-wt/mem-log.ndjson 과는 별개(상위 RSS 포함).
set -uo pipefail
DIR="${MEMLOG_DIR:-$HOME/.hub-runner/mem-log}"
WARN_GB="${MEMLOG_WARN_GB:-13}"
mkdir -p "$DIR"
AT=$(date -u +%FT%TZ)
FREE=$(memory_pressure 2>/dev/null | awk -F': ' '/free percentage/{gsub("%","",$2);print $2}' | head -1)
SWAP=$(sysctl -n vm.swapusage 2>/dev/null | awk '{for(i=1;i<=NF;i++) if($i=="used"){v=$(i+2); sub("M","",v); print v}}')
USED=$(vm_stat 2>/dev/null | awk '
  /page size of/ { for(i=1;i<=NF;i++) if($i=="of") ps=$(i+1) }
  /Pages active/ { gsub("\\.","",$3); a=$3 }
  /Pages wired down/ { gsub("\\.","",$4); w=$4 }
  /occupied by compressor/ { gsub("\\.","",$5); c=$5 }
  END { if(ps=="") ps=16384; printf "%.2f", (a+w+c)*ps/1073741824 }')
TOP=$(ps -axo rss=,pid=,comm= 2>/dev/null | sort -rn | head -8 | awk '
  { rss=$1; pid=$2; $1=""; $2=""; sub(/^  */,""); n=split($0,p,"/"); cmd=p[n]; gsub(/["\\]/,"",cmd);
    printf "%s{\"rss_mb\":%d,\"pid\":%s,\"cmd\":\"%s\"}", (NR>1?",":""), rss/1024, pid, cmd }')
WARN=""
if awk -v u="${USED:-0}" -v t="$WARN_GB" 'BEGIN{exit !(u>t)}'; then
  WARN=",\"warn\":\"used ${USED}GB > ${WARN_GB}GB\""
  echo "$AT used ${USED}GB > ${WARN_GB}GB · free ${FREE:-?}% · swap ${SWAP:-?}M" >> "$DIR/warn.log"
fi
echo "{\"at\":\"$AT\",\"free_pct\":${FREE:-null},\"used_gb\":${USED:-null},\"swap_used_mb\":${SWAP:-null},\"top\":[${TOP}]${WARN}}" >> "$DIR/$(date +%Y%m%d).ndjson"
