#!/usr/bin/env bash
# scripts/ds.sh — M1-1213-M · 설계심 상시 서버(Air)를 쓸 때만 켠다. 사용법: docs/sim/ds.md
#   ds.sh on | off                    전부(anchor · point · wing) 켜기 · 끄기 — 이름 정리 M2-1219-DE
#   ds.sh anchor|point|wing on|off    그것만. point 를 켜면 anchor 도 켠다(짝) · 기다렸다가 결과를 말한다
#   ds.sh status                      무엇이 켜져 있는지 한 줄씩 · 주소 · 마지막 사용 · 자동 종료까지 남은 시간
#   ds.sh tg --from <user_id> '<글>'   텔레그램 글 해석 → 실행 (allowlist 밖 = 종료코드 5 · ds 명령 아님 = 4)
#   ds.sh app <on|off|status> [앱]     텔레그램에서 온 다른 앱의 설계심 (M0-1219-BX) — 터미널과 같은 sim-up.mjs · 켜기는 바로 답하고 다 뜨면 문자 1통
#   ds.sh sync on|off|status   원장 자동 동기화(ledger-sync · M1-1217-C) 켜기 · 끄기 · 상태 — 설계심 서버와 무관
#   ds.sh watch on|off|status   설계심 채널 감시 장치 켜기 · 끄기(재부팅 뒤에도 꺼짐) · 상태 — launchd 까지 없애기 = sim-channel-watch-install.sh --remove
# 시험용: SIM_AO_* (sim-always-on.sh) · SIM_DS_NOTIFY=off(문자 대신 파일) · SIM_DS_IDLE_SEC · SIM_DS_WARN_SEC · SIM_DS_ACCESS · SIM_DS_UP(sim-up 대신) · SIM_DS_APP_SOON(바로 답할 때까지 초)
set -uo pipefail
# 감시 장치는 설계심 서버와 따로 — 서버 쪽 설정을 읽기 전에 넘긴다(꺼져 있어도 · Air 밖에서도 끌 수 있게)
[[ "${1:-}" == watch ]] && exec node "$(cd "$(dirname "$0")" && pwd)/sim-channel-watch.mjs" "${2:-status}"
SELF="$(cd "$(dirname "$0")" && pwd)/ds.sh"
# M1-1217-C: ds sync … 은 설계심 설정을 읽지 않고 바로 넘긴다
if [[ "${1:-}" == sync ]]; then exec bash "$(dirname "$SELF")/ledger-sync-install.sh" "${2:-status}"; fi
SIM_AO_SOURCE_ONLY=1 source "$(dirname "$SELF")/sim-always-on.sh"
TG="${SIM_DS_TG:-}" JOB=""   # TG = 텔레그램에 답하는 중 (바로 답하고 다 뜨면 문자 · 값은 하나에 말풍선 하나 — tg_reply)
FROM="${SIM_DS_FROM:-}"     # 물어본 사람 — 값 말풍선은 이 사람에게만 (비면 telegram.env 의 대화방 · 어느 쪽이든 허용 목록에 있어야 간다)
ACCESS="${SIM_DS_ACCESS:-$HOME/.claude/channels/telegram/access.json}"
WAIT="${SIM_DS_WAIT:-570}"   # Claude 세션의 명령 상한(10분) 안에서 끝낸다

address() { [[ "$TS_MODE" == off ]] && echo "http://127.0.0.1:$(slot_sim "$1")/" || echo "$URL"; }
version() { json_get "$(read_state)" live.key | awk -F- '{print "설계심 "$1" · 서버 "$2" · POS "$3}'; }

# 컨트롤러가 떠 있으면 부탁만 하고, 없거나 옛 버전이면 여기서 직접. 출력은 로그로(화면에는 결과만).
hand_over() {
  if ds_daemon_alive; then touch "$DS_DIR/req"; return; fi
  (
    # 허브 안에서 불려도 러너의 "허브 끝나면 설계심 정리" 대상이 되지 않게 · 채널 설정은 launchd 항목과 같은 값
    unset HUB_RUNNER_HUB HUB_RUNNER_SIM_PROCS_DIR
    if [[ -d "$AO_HOME/channel/.git" ]]; then
      export SIM_CHANNEL_DIR="${SIM_CHANNEL_DIR:-$AO_HOME/channel}" SIM_CHANNEL_REPO="${SIM_CHANNEL_REPO:-$GH_ORG/curiocity-sim-channel.git}"
      export GIT_AUTHOR_NAME=sim-air-bot GIT_AUTHOR_EMAIL=sim-air-bot@curiocity.local
      export GIT_COMMITTER_NAME=sim-air-bot GIT_COMMITTER_EMAIL=sim-air-bot@curiocity.local
    fi
    with_lock_wait 900 ds_apply
  ) >> "$STATE_DIR/ao.log" 2>&1 < /dev/null &
}

# 상시 서버(Anchor · Point) 켜기. 보일 화면은 $DS_DIR/lanes
cmd_on() {
  local t0 slot since waited=0 code by=kyu
  t0=$(ds_now); ds_read; slot=$(ds_live_slot)
  # 누가 켰나 — 허브가 새로 켠 것만 hub. 사람이 켜 둔 것에 허브가 또 켜도 사람 것으로 남는다 (R0-1219-FI)
  if by_hub && [[ "$DS_WANT" == off || "$DS_BY" == hub || ( -z "$DS_WANT" && -z "$slot" ) ]]; then by=hub; fi
  if [[ "$DS_WANT" != off && -n "$slot" ]] && slot_healthy "$slot"; then
    since="$DS_SINCE"; (( since )) || since="$t0"
    ds_write on "$t0" "$since" "$by"
    echo "이미 켜져 있음 · $(ds_dur $((t0 - since)))째 · $(address "$slot")"
    echo "지금부터 다시 $(ds_dur "$DS_IDLE") 동안 안 쓰면 꺼져요."
    return 0
  fi
  if [[ "$DS_WANT" == on ]]; then since="$DS_SINCE"; else since="$t0"; fi   # 동시에 두 번 = 먼저 누른 쪽에 얹힘
  [[ "$DS_WANT" != off && -n "$slot" ]] && touch "$DS_DIR/kick"             # 켜져 있다고 적혔지만 응답 없음
  rm -f "$DS_DIR/fail"
  ds_write on "$t0" "$since" "$by"
  hand_over
  while (( waited < WAIT )); do
    sleep 2; waited=$((waited + 2))
    ds_read
    if [[ "$DS_WANT" == off ]]; then
      if [[ -f "$DS_DIR/fail" ]]; then echo "✗ 못 켰음 · $(cat "$DS_DIR/fail")"; return 1; fi
      case "$DS_BY" in
        kyu)    echo "켜는 도중에 꺼졌음 — ds off 를 받았음" ;;
        idle)   echo "켜는 도중에 꺼졌음 — 자동 종료가 껐음 · 다시 켜려면 $(ds_again)" ;;
        reboot) echo "켜는 도중에 꺼졌음 — Air 가 재부팅된 것으로 판단됨 · 다시 켜려면 $(ds_again)" ;;
        *)      echo "켜는 도중에 꺼졌음 — 이유 기록: ${DS_BY:-없음}" ;;
      esac
      return 1
    fi
    [[ -e "$DS_DIR/kick" ]] && continue
    slot=$(ds_live_slot)
    [[ -n "$slot" ]] && slot_healthy "$slot" || continue
    code=$(http_code "$(address "$slot")")
    if [[ "$code" != 200 ]]; then (( waited + 30 < WAIT )) && continue; echo "⚠ 서버는 떴지만 주소가 응답하지 않음(코드 $code) · $(address "$slot")"; return 1; fi
    echo "떴음 · $(address "$slot")"
    echo "걸린 시간 $(ds_dur $(( $(ds_now) - t0 ))) · 버전 $(version)"
    echo "$(ds_dur "$DS_IDLE") 동안 안 쓰면 저절로 꺼져요."
    return 0
  done
  echo "아직 켜는 중 ($(ds_dur "$waited") 지남) · 잠시 뒤 ds status 로 확인하세요"
  return 1
}

cmd_off() {
  local since up="" waited=0 port owner
  ds_read; since="$DS_SINCE"
  if ds_is_off && ! ds_pending; then echo "이미 꺼져 있음"; return 0; fi
  [[ -z "$DS_WANT" ]] && since=$(date -j -u -f %Y-%m-%dT%H:%M:%SZ "$(json_get "$(read_state)" live.since)" +%s 2>/dev/null || echo 0)
  [[ "$DS_WANT" == off ]] || ds_write off "$(ds_now)" "$since" kyu
  (( since )) && up=" · $(ds_dur $(( $(ds_now) - since ))) 동안 떠 있었음"
  hand_over
  while ds_pending || [[ -d "$STATE_DIR/tick.lock" ]]; do   # 켜는 중이던 것이 멈추는 것까지 기다림
    (( waited >= WAIT )) && { echo "⚠ 아직 끄는 중 ($(ds_dur "$waited") 지남) · 잠시 뒤 ds status 로 확인하세요"; return 1; }
    sleep 1; waited=$((waited + 1))
  done
  ds_read; [[ "$DS_WANT" == on ]] && { echo "끄는 도중에 다시 켜졌음"; return 1; }
  echo "꺼짐$up · 기록과 DB 는 그대로"
  for port in "$A_SP" "$A_SIM" "$B_SP" "$B_SIM"; do
    owner=$(ds_port_owner "$port")
    [[ -n "$owner" ]] && echo "⚠ 포트 $port 는 설계심이 아닌 다른 프로그램(pid $owner)이 쓰는 중 — 그대로 뒀음"
  done
  return 0
}

mem_gb() { # 슬롯 프로세스 그룹 + 그 시험 DB 연결의 메모리 합 (top MEM = 압축돼 밀려난 몫까지 · RSS 는 오래 쉰 서버를 작게 보여줌)
  local slot="$1" pid="" pids; read -r pid _ < "$STATE_DIR/pids/$slot.pid" 2>/dev/null
  pids=$(ps -axo pid=,pgid=,args= | awk -v g="${pid:-none}" -v db="storeport_sim_$(slot_sp "$slot")_" '$2==g || (/postgres:/ && index($0,db)){printf "%s ", $1}')
  top -l 1 -stats pid,mem 2>/dev/null | awk -v l="$pids" 'BEGIN{n=split(l,a," "); for(i=1;i<=n;i++) w[a[i]]=1}
    ($1 in w){v=$2+0; s+=($2~/G/)?v*1024:($2~/K/)?v/1024:v} END{printf "%.1f", s/1024}'
}

ao_status() {
  local slot last left now; now=$(ds_now)
  ds_read; slot=$(ds_live_slot)
  if [[ "$DS_WANT" == off ]] || [[ -z "$DS_WANT" && -z "$slot" ]]; then
    if ds_pending; then echo "끄는 중"; return 0; fi
    local why=""
    case "$DS_BY" in idle) why=" · $(ds_dur "$DS_IDLE") 안 써서 자동으로" ;; reboot) why=" · Air 가 재부팅돼서" ;; start-failed) why=" · 켜기 실패: $(cat "$DS_DIR/fail" 2>/dev/null)" ;; esac
    echo "꺼짐$( (( DS_AT )) && echo " · $(ds_hm "$DS_AT")부터")$why"
    echo "켜려면 ds on (전부) · ds anchor on · ds point on · ds wing on"
    return 0
  fi
  if [[ -z "$slot" ]]; then echo "켜는 중 · $(ds_dur $((now - DS_AT))) 지남"; return 0; fi
  if [[ -z "$DS_WANT" ]]; then echo "켜짐 · $(address "$slot")"; echo "자동 종료는 아직 안 걸려 있음(컨트롤러가 새 버전으로 바뀌기 전)"; return 0; fi
  read -r _ last left < <(ds_idle --peek)
  if slot_healthy "$slot"; then echo "켜짐 · $(ds_dur $((now - DS_SINCE)))째 · $(address "$slot")"
  else echo "⚠ 켜져 있어야 하는데 응답이 없음 · $(ds_again) 을 보내면 다시 띄움"; fi
  echo "마지막 사용 $(ds_hm "$last") ($(ds_dur $((now - last))) 전)"
  echo "이대로 안 쓰면 $(ds_hm $((now + left)))에 자동으로 꺼짐 ($(ds_dur "$left") 남음)"
  echo "메모리 $(mem_gb "$slot")GB · 버전 $(version)"
}

# ── 다른 앱의 설계심 (텔레그램) ──
UP="${SIM_DS_UP:-$(dirname "$SELF")/sim-up.mjs}"
# 러너의 정리 대상에서 빼려고 허브 표시를 지우되, "허브가 켬" 은 남긴다 — 돈이 드는 열쇠 자리는 사람이 켤 때만 넘어간다 (R0-1219-FG)
by_hub() { [[ -n "${HUB_RUNNER_HUB:-}${SIM_UP_HUB:-}" ]]; }
sim_up() { ( [[ -z "${HUB_RUNNER_HUB:-}" ]] || export SIM_UP_HUB=1; unset HUB_RUNNER_HUB HUB_RUNNER_SIM_PROCS_DIR SIM_LANES; [[ -z "${UP_LANES:-}" ]] || export SIM_LANES="$UP_LANES"; PATH="/opt/homebrew/bin:/usr/local/bin:$PATH" exec node "$UP" "$@" ) 2>&1 < /dev/null; }
# ── 허브는 사람이 켠 것을 내리지 못한다 (R0-1219-FI) ── 누가 켰는지 모르면 사람 것으로 본다
refuse() { echo "✗ 사람이 켠 것이라 허브는 내리지 않아요 · 사람이 텔레그램이나 허브 밖 터미널에서 ds off 하면 꺼져요"; return 5; }
person_waits() { app_waiting "$1" && [[ ! -e "$1/hub" && ! -e "$1/done" ]]; }   # 사람이 텔레그램으로 켜는 중인 자리인가 (hub 표시는 pid 보다 먼저 적힌다)
person_on() { # 지금 켜진(켜는 중인) 것이 사람 것인가 — units_now 뒤에
  local w
  for w in "$DS_DIR"/app-*.wait; do person_waits "$w" && return 0; done
  case "$STACK" in
    none) return 1 ;;
    ao) ds_read; [[ "$DS_BY" != hub ]] ;;
    *) [[ -n "$UP_NOW" ]] || return 1   # 허브가 켜는 중 — 아직 기록이 없다
       [[ "$(json_get "$UP_NOW" hub)" != true || "$(cat "$UP_HOME/by-hand" 2>/dev/null)" == "$(json_get "$UP_NOW" pid) $(json_get "$UP_NOW" born)" ]] ;;
  esac
}
# 텔레그램 답 (M1-1219-IS): 설명 글은 글로 · 주소와 로그인 값은 봇이 말풍선 하나씩 직접 보낸다. 값은 기록(ao.log)에 남기지 않는다.
tg_cards() { # 답 파일 → 못 보냈을 때만 한 줄
  local r code
  if [[ "${SIM_DS_NOTIFY:-on}" == off ]]; then mkdir -p "$DS_DIR"; r=$(node "$DS_CORE" tg-cards "$1" "$FROM" "$ACCESS" "$DS_DIR/cards.log" 2>&1); code=$?
  else r=$(node "$DS_CORE" tg-cards "$1" "$FROM" "$ACCESS" 2>&1); code=$?; fi
  [[ -z "$r" ]] || log "$(tr '\n' ' ' <<< "$r")" >> "$STATE_DIR/ao.log"
  (( code == 0 )) || echo "⚠ 값 말풍선을 다 못 보냈어요 ($(tail -1 <<< "$r")) · 잠시 뒤 ds status 를 다시 보내 보세요."
}
tg_reply() { # 명령… — 답을 모아 값은 말풍선으로, 글은 그대로 출력. 종료 코드는 명령의 것
  local f code; f=$(mktemp) || return 1
  ( "$@" ) > "$f"; code=$?   # 괄호 = 딴 프로세스. 없으면 뒤에서 기다리는 쪽이 봇의 출력 줄을 물려받아 첫 답이 다 뜰 때까지 막힌다
  if [[ -s "$f" ]]; then node "$DS_CORE" tg-text "$f"; tg_cards "$f"; fi
  rm -f "$f"; return "$code"
}
app_say() { # sim_up 의 출력 파일 → 보낼 글
  local t; t=$(node "$DS_CORE" app-reply "$1"); echo "${t:-✗ 답이 없었어요 · 터미널에서 확인하세요}"; }
app_waiting() { # 기다리는 자리가 살아 있나 (번호는 남에게 다시 쓰이므로 이름도 본다)
  local pid=""; [[ -d "$1" ]] || return 1
  [[ -f "$1/pid" ]] || sleep 1
  read -r pid < "$1/pid" 2>/dev/null
  [[ -n "$pid" ]] && ps -o command= -p "$pid" 2>/dev/null | grep -qE 'ds\.sh|cmds\.sh'
}
# 뒤에서 다 뜰 때까지 기다렸다가 문자 1통. 앞에서 이미 답했으면(read) 보내지 않는다.
app_wait() { # 앱|units 자리 [이름 동작]
  local d="$2" i=0 say=""
  export SIM_UP_WAIT="${SIM_UP_WAIT:-2700}"
  if [[ "$1" == units ]]; then JOB="$d" unit_go "$3" "$4" > "$d/out"; else sim_up "$1" on > "$d/out"; fi
  echo $? > "$d/code"; touch "$d/done"
  while [[ ! -e "$d/read" && ! -e "$d/async" ]] && (( i++ < 300 )); do sleep 0.1; done
  if [[ ! -e "$d/read" ]] && ! { [[ -e "$d/off" ]] && grep -qE '끄라는 말을 받음|켜는 도중에 꺼졌음' "$d/out"; }; then say=$(job_say "$1" "$d/out" async); fi
  rm -rf "$d"   # 문자보다 먼저 비운다 — 보내는 동안 다시 켜 달라고 할 수 있다
  [[ -n "$say" ]] || return 0
  local f note; f=$(mktemp) || return 1
  printf '%s\n' "$say" > "$f"
  ds_notify "$(node "$DS_CORE" tg-text "$f")"; note=$(tg_cards "$f"); rm -f "$f"
  [[ -z "$note" ]] || ds_notify "$note"
}
job_say() { # 앱|units 파일 [async] — units 의 글은 unit_go 가 이미 걸렀다
  [[ "$1" == units ]] || { app_say "$2"; return; }
  if [[ -n "${3:-}" ]]; then grep -v "^$MEM_SHORT" "$2"; else cat "$2"; fi; }
# 자리는 한 명만 잡는다. mkdir 이 하나만 통과시킨다고 믿지 않는다 — 리눅스의 새 mkdir(uutils)은 동시에 부르면 둘 다 성공이라 한다. 안의 이름표를 셸이 직접 한 번만 만든다 (R0-1219-FX)
grab() { mkdir "$1" 2>/dev/null && ( set -C; : > "$1/who" ) 2>/dev/null; }
app_on() { # 앱 | units 이름 동작
  local d="$DS_DIR/app-$1.wait" i=0 code soon="${SIM_DS_APP_SOON:-10}" stop="ds $1 off" tries=0
  [[ "$1" == units ]] && stop="ds off"
  mkdir -p "$DS_DIR"
  while ! grab "$d"; do
    (( tries++ < 3 )) || return 1
    app_waiting "$d" || { rm -rf "$d"; continue; }
    if by_hub || [[ ! -e "$d/hub" ]]; then echo "이미 켜는 중이에요 · 다 뜨면 주소를 보낼게요. 그만두려면 $stop"; return 0; fi
    # 허브가 켜는 중인 것(가짜 AI)에 사람이 얹히지 않는다 — 그만두게 하고 사람 것으로 새로 켠다
    if [[ "$1" == units ]]; then all_off > /dev/null; else app_run off "$1" > /dev/null; fi
    for (( i = 0; i < 300; i++ )); do [[ -d "$d" ]] || break; sleep 0.1; done; i=0
  done
  chmod 700 "$d"; by_hub && touch "$d/hub"
  # 자기 무리로 떼어 놓는다 — 부른 쪽(봇의 명령)이 끝나거나 정리돼도 기다림은 남는다
  set -m; ( app_wait "$1" "$d" "${2:-}" "${3:-}" ) > /dev/null 2>> "$STATE_DIR/ao.log" < /dev/null & echo $! > "$d/pid"; set +m
  while [[ ! -e "$d/done" ]] && ! grep -q '^켜는 중' "$d/out" 2>/dev/null && (( i++ < soon * 2 )); do sleep 0.5; done
  if [[ -e "$d/done" ]]; then
    code=$(cat "$d/code"); job_say "$1" "$d/out"; touch "$d/read"
    for (( i = 0; i < 20; i++ )); do [[ -d "$d" ]] || break; sleep 0.1; done   # 자리가 빌 때까지 — 바로 또 켜도 "켜는 중" 이라 하지 않게
    return "$code"
  fi
  touch "$d/async"   # 이 뒤에 나오는 메모리 안내는 문자로 간다 (먼저 표시하고 읽는다 — 겹칠 수는 있어도 빠지지 않게)
  grep "^$MEM_SHORT" "$d/out" 2>/dev/null
  echo "켜는 중… 다 뜨면 주소를 보낼게요 (몇 분 · 새 코드면 더 걸려요). 그만두려면 $stop"
}
app_run() { # off|status [앱] — 끝날 때까지 기다려 답한다
  local f code d="$DS_DIR/app-${2:-}.wait" i=0
  if [[ "$1" == off ]] && by_hub && person_waits "$d"; then refuse; return; fi   # 이미 떠 있는 것은 sim-up 이 거절한다
  f=$(mktemp) || return 1
  [[ "$1" == off && -d "$d" ]] && touch "$d/off"
  while :; do
    sim_up ${2:+"$2"} "$1" > "$f"; code=$?
    # 켜기 시작했지만 아직 기록이 없는 몇 초 — "이미 꺼져 있음" 이라 답해 놓고 뒤늦게 뜨지 않게 다시 끈다
    [[ "$1" == off ]] && grep -q '^이미 꺼져 있음' "$f" && [[ ! -e "$d/done" ]] && (( i++ < 15 )) && app_waiting "$d" || break
    sleep 1
  done
  app_say "$f"; rm -f "$f"; return "$code"
}
cmd_app() { # on|off|status [앱]
  [[ "${1:-}" =~ ^(on|off|status)$ && "${2:-}" =~ ^([a-z0-9][a-z0-9-]*)?$ ]] || { echo "사용: ds <앱> on | off | status"; return 2; }
  [[ -n "${2:-}" || "$1" == status ]] || { echo "앱 이름을 적어 주세요. 이름들은 ds app status 에 나와요."; return 2; }
  if [[ "$1" == on ]]; then app_on "$2"; else app_run "$1" "${2:-}"; fi
}

# ── 이름으로 켜고 끄기 (M2-1219-DE) ──
# Anchor · Point = 상시 서버 한 벌에서 보일 화면만 고른다 · Wing = sim-up 의 wing · 전부 = sim-up 의 가게 한 벌(한 DB).
# 한 번에 한 벌만 뜬다(같은 주소 · 메모리). 켜 둔 것과 벌이나 화면이 달라지면 내리고 다시 띄운다 — 말풍선은 남고 시험 주문은 처음부터.
ALL_APP=one-shop WING_APP=wing MEM_SHORT="⚠ 남은 메모리"
STORE_NO_POINT="pos,wing-shop,wing-bank,wing-admin"
UP_HOME="${SIM_UP_HOME:-$HOME/.hub-runner/sim-up}"
has() { [[ " $NOW " == *" $1 "* ]]; }
lanes_off() { # 포트 → 그 서버가 지금 안 보이는 칸들 (못 읽으면 종료 1)
  curl -s -m 5 "http://127.0.0.1:$1/sim-config.json" 2>/dev/null | node -e 'try{const o=JSON.parse(require("fs").readFileSync(0,"utf8")).off_lanes;if(!Array.isArray(o))process.exit(1);console.log(o.join(" "))}catch{process.exit(1)}'
}
units_now() { # → STACK = none | ao | one-shop | wing | <다른 앱> · NOW = 켜져 있는(켜는 중인) 이름들 · UP_NOW = sim-up 의 기록(살아 있을 때만)
  local c pid port off slot; STACK=none NOW="" UP_NOW=""
  c=$(cat "$UP_HOME/current.json" 2>/dev/null)
  if json_ok "$c"; then
    pid=$(json_get "$c" pid)
    [[ -n "$pid" ]] && kill -0 "$pid" 2>/dev/null && STACK=$(json_get "$c" app) UP_NOW="$c"
  fi
  [[ "$STACK" == none ]] && app_waiting "$DS_DIR/app-$WING_APP.wait" && [[ ! -e "$DS_DIR/app-$WING_APP.wait/done" ]] && STACK="$WING_APP"
  case "$STACK" in
    none) ;;
    "$WING_APP") NOW=wing; return ;;
    "$ALL_APP") NOW="anchor point wing"; port=$(json_get "$c" port)
      off=$(lanes_off "$port") && [[ " $off " == *" cd "* ]] && NOW="anchor wing"
      return ;;
    *) return ;;
  esac
  ds_read; slot=$(ds_live_slot)
  if [[ "$DS_WANT" == on || ( -z "$DS_WANT" && -n "$slot" ) ]]; then
    STACK=ao NOW="anchor point"
    [[ -n "$slot" ]] && off=$(lanes_off "$(slot_sim "$slot")") || { [[ "$(cat "$DS_DIR/lanes" 2>/dev/null)" == pos ]] && off=cd || off=""; }
    [[ " $off " == *" cd "* ]] && NOW=anchor
  fi
}
up() { # sim-up 을 부르고 보일 글만 · 종료 코드는 sim-up 것
  local f code names="s/ds ($ALL_APP|store) (on|off|status)/ds \2/g"; f=$(mktemp) || return 1
  if [[ -n "$TG" ]]; then sim_up "$@" > "$f"; code=$?; app_say "$f" | sed -E "$names"
  else sim_up "$@" | sed -uE "$names"; code=${PIPESTATUS[0]}; fi
  rm -f "$f"; return "$code"
}
stack_off() { # 지금 켜진 한 벌을 내린다
  if by_hub && person_on; then refuse; return; fi
  case "$STACK" in
    ao|none) cmd_off ;;
    *) up "$STACK" off ;;
  esac
}
warn_memory() { # 모자라면 한 줄 알리고 계속한다
  local need free pct
  pct=$(mem_free_pct); need=$(json_get "$(cat "$(dirname "$SELF")/../sim/apps/$ALL_APP/boot.json")" need_mb)
  free="${SIM_DS_FREE_MB:-$(( $(/usr/sbin/sysctl -n hw.memsize) / 1048576 * ${pct:-0} / 100 ))}"
  (( free < ${need:-0} )) || return 0
  export SIM_BOOT_FREE_MB="$need"   # 띄우는 쪽의 "모자라면 멈춤" 을 넘긴다
  local line="$MEM_SHORT ${free}MB · 보통 ${need}MB 가 필요해요. 모자라지만 그대로 켜요(느리거나 도중에 꺼질 수 있어요)."
  echo "$line"
  if [[ -n "$JOB" && -e "$JOB/async" ]]; then ds_notify "$line"; fi
}
stack_on() { # 띄울 이름들
  local o code
  if by_hub && person_on; then refuse; return; fi
  if [[ "$STACK" != none ]]; then
    echo "지금 켜진 것을 내리고 다시 띄워요 · 말풍선은 그대로, 시험 주문은 처음부터예요."
    o=$(stack_off) || { code=$?; echo "$o"; return "$code"; }
  fi
  [[ -n "$JOB" && -e "$JOB/off" ]] && { echo "끄라는 말을 받음 — 켜지 않았어요"; return 1; }
  case "$1" in
    anchor) echo pos > "$DS_DIR/lanes"; cmd_on ;;
    "anchor point") echo pos,cd > "$DS_DIR/lanes"; cmd_on ;;
    wing) up "$WING_APP" on ;;
    "anchor wing") warn_memory; UP_LANES="$STORE_NO_POINT" up "$ALL_APP" on ;;
    *) warn_memory; UP_LANES="" up "$ALL_APP" on || return
       # 가게 한 벌에 상담봇이 들어오면(boot.json 의 ports.ask) 이 줄은 저절로 안 나온다
       [[ -n "$(json_get "$(cat "$(dirname "$SELF")/../sim/apps/$ALL_APP/boot.json")" ports.ask)" ]] || echo "상담봇은 아직 여기에 없어요 · 상담봇까지 보려면 ds off 뒤 ds wing on" ;;
  esac
}
still_on() { [[ "$STACK" == ao ]] && cmd_on || up "$STACK" on; }   # 이미 켜져 있음 — 1시간을 다시 센다
name_of() { case "$1" in anchor) echo Anchor ;; point) echo Point ;; wing) echo Wing ;; *) echo "$1" ;; esac; }
unit_go() { # anchor|point|wing|all on|off
  local u="$1"
  units_now
  if [[ "$2" == on ]]; then
    case "$STACK" in none|ao|"$ALL_APP"|"$WING_APP") ;; *) up "$ALL_APP" on; return ;; esac   # 다른 앱이 켜져 있음 — sim-up 이 무엇을 끌지 말한다
    if [[ "$u" == all ]]; then
      if [[ "$NOW" == "anchor point wing" ]]; then still_on; else stack_on "anchor point wing"; fi
    elif has "$u"; then still_on
    elif [[ "$u" == wing ]]; then
      if [[ "$STACK" == ao ]]; then echo "✗ 지금 Anchor 쪽이 켜져 있어요. 같이 보려면 ds on · Wing 만 보려면 먼저 ds off"; return 5; fi
      stack_on wing
    elif [[ "$STACK" == "$WING_APP" ]]; then
      echo "✗ 지금 Wing 이 켜져 있어요. 같이 보려면 ds on · $(name_of "$u") 만 보려면 먼저 ds wing off"; return 5
    elif [[ "$u" == anchor ]]; then stack_on anchor
    else
      has anchor || echo "Anchor 도 같이 켜요 (Point 는 Anchor 와 짝이에요)."
      if has wing; then stack_on "anchor point wing"; else stack_on "anchor point"; fi
    fi
    return
  fi
  if [[ "$u" == all ]]; then all_off; return; fi
  if ! has "$u"; then echo "$(name_of "$u") 은(는) 이미 꺼져 있음${NOW:+ · 켜져 있는 것: $(for n in $NOW; do name_of "$n"; done | paste -sd' ' -)}"; return 0; fi
  if by_hub && person_on; then refuse; return; fi
  case "$u/$STACK" in
    point/ao) stack_on anchor ;;
    point/*) stack_on "anchor wing" ;;
    anchor/ao) has point && echo "Point 도 같이 꺼요 (Anchor 와 짝이에요)."; stack_off ;;
    anchor/*) has point && echo "Point 도 같이 꺼요 (Anchor 와 짝이에요)."; stack_on wing ;;
    wing/"$ALL_APP") if has point; then stack_on "anchor point"; else stack_on anchor; fi ;;
    *) stack_off ;;
  esac
}
all_off() { # 전부 끈다. 뒤에서 켜는 중이던 것이 있으면 그것이 멈출 때까지 본다
  local d="$DS_DIR/app-units.wait" w="$DS_DIR/app-$WING_APP.wait" i=0 code
  units_now
  if by_hub && person_on; then refuse; return; fi
  [[ -d "$d" ]] && touch "$d/off"
  [[ -d "$w" ]] && touch "$w/off"
  case "$STACK" in none|ao|"$ALL_APP"|"$WING_APP") stack_off; code=$? ;; *) up "$ALL_APP" off; return ;; esac
  while { app_waiting "$d" || app_waiting "$w"; } && (( i++ < 60 )); do
    units_now; [[ "$STACK" == none ]] || stack_off
    sleep 1
  done
  return "$code"
}
cmd_unit() { # 이름 on|off — 텔레그램이면 띄우는 일은 뒤에서 하고 바로 답한다
  if [[ -z "$TG" ]]; then unit_go "$1" "$2"; return; fi
  if [[ "$1/$2" == all/off ]]; then all_off; return; fi
  if app_waiting "$DS_DIR/app-units.wait" && [[ "$2" == off ]]; then echo "아직 켜는 중이에요 · 다 뜬 뒤에 다시 보내 주세요. 전부 그만두려면 ds off"; return 1; fi
  units_now
  if [[ "$1" == wing && "$STACK" != "$ALL_APP" && "$STACK" != ao ]]; then if [[ "$2" == on ]]; then app_on "$WING_APP"; else app_run off "$WING_APP"; fi; return; fi
  if [[ "$2" == on ]] || { has "$1" && [[ "$1" == point || "$STACK" == "$ALL_APP" ]]; }; then app_on units "$1" "$2"; else unit_go "$1" "$2"; fi
}
cmd_status() { # 첫 줄 = 전체 한 줄(air-status.sh 가 읽는다) · 그다음 이름마다 한 줄
  local all first url n line; units_now
  if [[ "$STACK" == ao || "$STACK" == none ]]; then all=$(ao_status); else all=$(up "$STACK" status); fi
  first=$(head -1 <<< "$all"); url=$(grep -oE 'https?://[^ ]+' <<< "$first" | head -1)
  echo "$first"
  for n in anchor point wing; do
    if ! has "$n"; then line="꺼짐"
    elif [[ "$first" == ⚠* ]]; then line="⚠ 응답이 없음"
    elif [[ "$first" == *"켜는 중"* ]]; then line="켜는 중"
    else line="켜짐${url:+ · $url}"; fi
    echo "$(name_of "$n") $line"
  done
  tail -n +2 <<< "$all"
}

renamed() { echo "이름이 바뀌었어요 — pos 는 anchor, customer 는 point 예요. 이렇게 보내 주세요: ds $1 on · ds $1 off"; }

cmd_tg() {
  TG=1
  local from="" cmd
  [[ "${1:-}" == --from ]] && { from="${2:-}"; shift 2; }
  cmd=$(node "$DS_CORE" parse "${1:-}")
  [[ "$cmd" == none ]] && return 4
  node "$DS_CORE" allowed "$from" "$ACCESS" || { echo "허용된 사람이 아님 — 답하지 않음" >&2; return 5; }
  case "$cmd" in
    help) echo "설계심: ds on (전부 켜기) · ds off (전부 끄기) · ds status (지금 상태)"
          echo "하나만: ds anchor on · ds point on · ds wing on (끄기는 on 자리에 off) — anchor 는 POS, point 는 손님 화면"
          echo "원장 자동 동기화: ds sync off (끄기) · ds sync on (켜기) · ds sync status (상태)"
          echo "다른 앱: ds <앱> on · ds <앱> off · ds <앱> status — 이름들은 ds app status 에 나와요"
          echo "앱의 열쇠는 터미널에서만 넣어요." ;;
    app-key) echo "열쇠는 터미널에서만 넣어요 (대화 기록에 남기 때문). 여기에 열쇠를 적었다면 버리고 새로 만드세요."; return 2 ;;
    renamed\ *) renamed "${cmd#renamed }"; return 2 ;;
    all-*) cmd_unit all "${cmd#all-}" ;;
    unit-status\ *) cmd_status ;;
    unit-*) cmd="${cmd#unit-}"; cmd_unit "${cmd#* }" "${cmd%% *}" ;;
    app-*) cmd="${cmd#app-}"; cmd_app ${cmd} ;;
    sync-*) bash "$SELF" sync "${cmd#sync-}" ;;   # M2-1217-AL: 터미널 'ds.sh sync' 와 같은 길(ledger-sync-install.sh)
    *) "cmd_$cmd" ;;
  esac
}

OUT=""; [[ -z "$TG" ]] || OUT=tg_reply
case "${1:-}" in
  on|off) $OUT cmd_unit all "$1" ;;
  status) $OUT cmd_status ;;
  anchor|point|wing)
    case "${2:-}" in on|off) $OUT cmd_unit "$1" "$2" ;; status) $OUT cmd_status ;; *) echo "사용: ds $1 on | off | status"; exit 2 ;; esac ;;
  pos) renamed anchor; exit 2 ;;
  customer) renamed point; exit 2 ;;
  app) shift; $OUT cmd_app "$@" ;;
  tg) shift; if [[ "${1:-}" == --from ]]; then FROM="${2:-}"; fi; tg_reply cmd_tg "$@" ;;
  *) sed -n '2,9p' "$SELF"; exit 2 ;;
esac
