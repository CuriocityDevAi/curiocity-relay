#!/bin/bash
# scripts/air-status.sh — `air status` 본체 (M2-1213-AC · 읽기 전용: 아무것도 켜거나 끄거나 쓰지 않는다)
#   air-status.sh            MBP 등에서: 이 파일을 ssh 로 Air 에 흘려보내 실행 (Air 에 설치된 사본이 낡아도 무관)
#   air-status.sh --local    Air 에서 직접      --short = 폰용 (20줄 안 · 문제 먼저)
# 문제가 있는 줄은 맨 위에 모아 한 번 더. 값을 못 읽으면 "확인 못함" 이라고 쓰고 문제로 센다(추측하지 않음).
# 시험용: AIR_STATUS_PATH (가짜 명령 폴더) · AIR_STATUS_HOME
AIR_HOST="${AIR_HOST:-air}"
# 기준값
BATT_MIN=30; MEM_MIN=15; SWAP_MAX_MB=6144; DISK_MIN_GB=20; LOAD_PER_CORE=2; SIGNAL_MAX_MIN=15

collect() {
  export PATH="${AIR_STATUS_PATH:+$AIR_STATUS_PATH:}/opt/homebrew/bin:/opt/homebrew/opt/postgresql@16/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin" LC_ALL=en_US.UTF-8
  local H="${AIR_STATUS_HOME:-$HOME}" R now; R="$H/.hub-runner"; now=$(date +%s)
  t() { perl -e 'alarm shift; exec @ARGV or exit 127' "$@" 2>/dev/null </dev/null; }   # 한 항목이 멈춰도 전체는 끝나게
  num() { [[ "$1" =~ ^[0-9]+(\.[0-9]+)?$ ]]; }
  lt() { awk -v a="$1" -v b="$2" 'BEGIN{exit !(a<b)}'; }
  dur() { local s=$1; if ((s>=86400)); then echo "$((s/86400))일 $((s%86400/3600))시간"; elif ((s>=3600)); then echo "$((s/3600))시간 $((s%3600/60))분"; else echo "$((s/60))분"; fi; }
  BAD=(); FULL=(); BRIEF=()
  # add <이름> <긴 내용> <짧은 내용> [문제 설명]
  add() { local m="  "; [[ -n "${4:-}" ]] && { m="⚠ "; BAD+=("$1: $4"); }; FULL+=("$m$1: $2"); [[ -n "$3" && -z "${4:-}" ]] && BRIEF+=("$1 $3"); return 0; }
  unk() { add "$1" "확인 못함" "" "확인 못함"; }

  # 부팅
  local boot; boot=$(t 5 sysctl -n kern.boottime | sed -nE 's/.*[{ ]sec = ([0-9]+).*/\1/p')
  if num "$boot"; then add "마지막 부팅" "$(date -r "$boot" '+%m-%d %H:%M') · 켜진 지 $(dur $((now-boot)))" "$(date -r "$boot" '+%m-%d %H:%M') ($(dur $((now-boot))) 전)"; else unk "마지막 부팅"; fi

  # 배터리
  local b pct src chg lim bad=""; b=$(t 5 pmset -g batt)
  pct=$(sed -nE 's/.*[^0-9]([0-9]+)%;.*/\1/p' <<<"$b" | head -1)
  if num "$pct"; then
    if grep -q "AC Power" <<<"$b"; then src="전원 연결"; else src="전원 빠짐"; bad="전원이 빠져 배터리로 도는 중 (${pct}%)"; fi
    if grep -q "not charging" <<<"$b"; then chg="충전 멈춤"; elif grep -q "discharging" <<<"$b"; then chg="쓰는 중"; elif grep -q "charged" <<<"$b"; then chg="다 참"; else chg="충전 중"; fi
    lim=$(t 8 batt status | sed -nE 's/.*Upper limit: ([0-9]+)%.*/\1/p' | head -1)
    ((pct < BATT_MIN)) && bad="${bad:+$bad · }잔량 ${pct}%"
    if [[ -z "$lim" ]]; then bad="${bad:+$bad · }80% 제한 확인 못함"; elif [[ "$lim" != 80 ]]; then bad="${bad:+$bad · }충전 제한이 ${lim}% (80% 아님)"; fi
    [[ -n "$lim" ]] && lim="$lim%"
    add "배터리" "${pct}% · $src · $chg · 제한 ${lim:-확인 못함}" "${pct}% · $src" "$bad"
  else unk "배터리"; fi

  # 발열 = macOS 가 남긴 경고만 (온도 숫자는 이 기종에서 믿을 만한 값을 못 얻어 싣지 않음)
  local th thbad=""; th=$(t 5 pmset -g therm)
  if [[ -z "$th" ]]; then unk "발열"
  else
    grep -q "No thermal warning level" <<<"$th" || thbad="macOS 발열 경고 있음"
    grep -qE "CPU_Speed_Limit *= *[0-9]{1,2}$" <<<"$th" && thbad="${thbad:+$thbad · }열 때문에 CPU 속도 줄임"
    add "발열" "${thbad:-경고 없음}" "경고 없음" "$thbad"
  fi

  # CPU
  local load cores top5; load=$(t 5 sysctl -n vm.loadavg | awk '{print $3}'); cores=$(t 5 sysctl -n hw.ncpu)
  if num "$load" && num "$cores"; then
    bad=""; lt "$load" $((cores*LOAD_PER_CORE)) || bad="5분 부하 $load (코어 ${cores}개)"
    add "CPU" "5분 부하 $load / 코어 ${cores}개" "부하 $load/$cores" "$bad"
    top5=$(t 5 ps -Aro pcpu=,comm= | head -5 | awk '{c=$1; $1=""; n=split($0,a,"/"); printf "%s%s %s%%", (NR>1?" · ":""), a[n], c}' | sed 's/^ *//; s/·  */· /g')
    FULL+=("    많이 쓰는 5개: ${top5:-확인 못함}")
  else unk "CPU"; fi

  # 메모리 · 스왑
  local free lvl swap; free=$(t 5 memory_pressure -Q | sed -nE 's/.*free percentage: ([0-9]+)%.*/\1/p'); lvl=$(t 5 sysctl -n kern.memorystatus_vm_pressure_level)
  if num "$free"; then
    bad=""; ((free < MEM_MIN)) && bad="여유 ${free}%"; [[ "$lvl" == 2 || "$lvl" == 4 ]] && bad="여유 ${free}% · macOS 가 부족하다고 표시"
    add "메모리" "여유 ${free}%" "여유 ${free}%" "$bad"
  else unk "메모리"; fi
  swap=$(t 5 sysctl -n vm.swapusage | sed -nE 's/.*used = ([0-9]+)(\.[0-9]+)?M.*/\1/p')
  if num "$swap"; then
    bad=""; ((swap > SWAP_MAX_MB)) && bad="${swap}MB 사용"
    add "스왑" "$(awk -v s="$swap" 'BEGIN{printf "%.1f", s/1024}')GB 사용" "$(awk -v s="$swap" 'BEGIN{printf "%.1f", s/1024}')GB" "$bad"
  else unk "스왑"; fi

  # 저장공간
  local dfree dpct; read -r dfree dpct < <(t 5 df -k /System/Volumes/Data | awk 'NR==2{printf "%d %s\n", $4/1048576, $5}')
  if num "${dfree:-}"; then
    bad=""; ((dfree < DISK_MIN_GB)) && bad="남은 ${dfree}GB"
    add "저장공간" "남은 ${dfree}GB (${dpct} 사용)" "남은 ${dfree}GB" "$bad"
  else unk "저장공간"; fi

  # 잠자기
  local sd; sd=$(t 5 pmset -g | awk '$1=="SleepDisabled"{print $2; exit}')
  case "$sd" in
    1) add "잠자기" "꺼 둠 (뚜껑 닫아도 안 잠)" "꺼 둠(안 잠)" ;;
    0) add "잠자기" "켜짐 (뚜껑 닫으면 잠)" "" "뚜껑 닫으면 잠듦 → air awake" ;;
    *) unk "잠자기" ;;
  esac

  # 러너: 떠 있나 · 버전 · 마지막 로그 · 마지막 신호(상태 올리기 — 할 일이 없어도 계속 올라감)
  local log="$R/launchd.err.log" ver lt_ sig sigm=""
  ver=$(grep -h "시작 · v" "$log" 2>/dev/null | tail -1 | sed -nE 's/.*시작 · (v[0-9.]+).*/\1/p')
  lt_=$(stat -f %m "$log" 2>/dev/null); sig=$(t 5 git -C "$R/status-wt" log -1 --format=%ct)
  num "$sig" && sigm=$(( (now-sig)/60 ))
  bad=""
  t 5 pgrep -f "hub-runner.mjs" >/dev/null || bad="꺼져 있음"
  if [[ -z "$sigm" ]]; then bad="${bad:+$bad · }마지막 신호 확인 못함"; elif ((sigm > SIGNAL_MAX_MIN)); then bad="${bad:+$bad · }신호가 ${sigm}분째 없음"; fi
  add "러너" "${ver:-버전 확인 못함} · 마지막 로그 $( [[ -n "$lt_" ]] && date -r "$lt_" '+%m-%d %H:%M' || echo "확인 못함") · 마지막 신호 ${sigm:-?}분 전" "${ver:-?} · 신호 ${sigm}분 전" "$bad"

  # 허브 칸 5개
  local h n=0 miss="" lines=() s; s=$(t 5 tmux list-panes -a -F '#{session_name}|#{pane_title}' | sort -u)
  for h in m0 m1 m2 m3 r0; do
    if grep -q "^hub-$h|" <<<"$s"; then n=$((n+1)); lines+=("    $(grep -m1 "^hub-$h|" <<<"$s" | cut -d'|' -f2- | cut -c1-70)"); else miss="$miss $h"; fi
  done
  add "허브 칸" "${n}/5" "${n}/5" "${miss:+없는 칸:$miss}"
  ((n)) && FULL+=("${lines[@]}")

  # 설계심 (꺼짐은 정상)
  local ds; ds=$(t 20 bash "$H/curiocity-live/sim-always-on/relay/scripts/ds.sh" status | head -1)
  case "$ds" in
    "") unk "설계심" ;;
    ⚠*) add "설계심" "$ds" "" "${ds#⚠ }" ;;
    *) add "설계심" "$ds" "$(cut -d'·' -f1 <<<"$ds" | sed 's/ *$//')" ;;
  esac

  # Postgres · Tailscale
  if t 5 pg_isready -q; then add "Postgres" "켜짐" "켜짐"; else add "Postgres" "응답 없음" "" "응답 없음"; fi
  local ts; ts=$(t 8 tailscale status --json --peers=false)
  if grep -q '"BackendState": "Running"' <<<"$ts" && grep -q '"Online": true' <<<"$ts"; then add "Tailscale" "연결됨" "연결됨"
  else add "Tailscale" "연결 안 됨" "" "연결 안 됨"; fi

  local nb=${#BAD[@]} i
  if [[ "${1:-}" == --short ]]; then
    echo "Air 상태 · $(date '+%m-%d %H:%M %Z')"
    if ((nb)); then
      echo "⚠ 문제 ${nb}개"; for ((i=0; i<nb && i<5; i++)); do echo "⚠ ${BAD[$i]}"; done
      ((nb > 5)) && echo "… 외 $((nb-5))개 (Air 에서 air status)"
    else echo "문제 없음"; fi
    ((${#BRIEF[@]})) && printf '%s\n' "${BRIEF[@]}"
  else
    echo "=== Air 상태 · $(date '+%m-%d %H:%M %Z') ==="
    if ((nb)); then echo "⚠ 문제 ${nb}개"; for ((i=0; i<nb; i++)); do echo "  ⚠ ${BAD[$i]}"; done; else echo "문제 없음"; fi
    echo "---"; printf '%s\n' "${FULL[@]}"
  fi
  return 0
}

main() {
  if [[ "${1:-}" == --local ]]; then shift; collect "$@"; return; fi
  # shellcheck disable=SC2029
  ssh -o ConnectTimeout=10 "$AIR_HOST" "bash -s -- --local ${1:-}" < "$0" && return 0
  echo "⚠ Air 에 닿지 않습니다 — Tailscale 이 켜져 있는지, Air 가 켜져 있는지 확인하세요."; return 1
}
main "$@"; exit $?
