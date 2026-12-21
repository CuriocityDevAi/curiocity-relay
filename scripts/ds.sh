#!/usr/bin/env bash
# scripts/ds.sh — M1-1213-M · 설계심 상시 서버(Air)를 쓸 때만 켠다. 사용법: docs/sim/ds.md
#   ds.sh on       최신 승인 코드로 1벌 켜고 주소가 응답할 때까지 기다림 (켜져 있으면 사용 시각만 새로)
#   ds.sh off      프로세스만 내림 (시험 DB · 기록 · 채널 저장소 그대로)
#   ds.sh status   켜짐/꺼짐 · 마지막 사용 · 자동 종료까지 남은 시간 · 메모리 · 버전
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

cmd_on() {
  local t0 slot since waited=0 code
  t0=$(ds_now); ds_read; slot=$(ds_live_slot)
  if [[ "$DS_WANT" != off && -n "$slot" ]] && slot_healthy "$slot"; then
    since="$DS_SINCE"; (( since )) || since="$t0"
    ds_write on "$t0" "$since" kyu
    echo "이미 켜져 있음 · $(ds_dur $((t0 - since)))째 · $(address "$slot")"
    echo "지금부터 다시 $(ds_dur "$DS_IDLE") 동안 안 쓰면 꺼져요."
    return 0
  fi
  if [[ "$DS_WANT" == on ]]; then since="$DS_SINCE"; else since="$t0"; fi   # 동시에 두 번 = 먼저 누른 쪽에 얹힘
  [[ "$DS_WANT" != off && -n "$slot" ]] && touch "$DS_DIR/kick"             # 켜져 있다고 적혔지만 응답 없음
  rm -f "$DS_DIR/fail"
  ds_write on "$t0" "$since" kyu
  hand_over
  while (( waited < WAIT )); do
    sleep 2; waited=$((waited + 2))
    ds_read
    if [[ "$DS_WANT" == off ]]; then
      if [[ -f "$DS_DIR/fail" ]]; then echo "✗ 못 켰음 · $(cat "$DS_DIR/fail")"; return 1; fi
      case "$DS_BY" in
        kyu)    echo "켜는 도중에 꺼졌음 — ds off 를 받았음" ;;
        idle)   echo "켜는 도중에 꺼졌음 — 자동 종료가 껐음 · 다시 켜려면 ds on" ;;
        reboot) echo "켜는 도중에 꺼졌음 — Air 가 재부팅된 것으로 판단됨 · 다시 켜려면 ds on" ;;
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
  ds_read; [[ "$DS_WANT" == on ]] && { echo "끄는 도중에 다시 켜졌음 (ds on)"; return 1; }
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

cmd_status() {
  local slot last left now; now=$(ds_now)
  ds_read; slot=$(ds_live_slot)
  if [[ "$DS_WANT" == off ]] || [[ -z "$DS_WANT" && -z "$slot" ]]; then
    if ds_pending; then echo "끄는 중"; return 0; fi
    local why=""
    case "$DS_BY" in idle) why=" · $(ds_dur "$DS_IDLE") 안 써서 자동으로" ;; reboot) why=" · Air 가 재부팅돼서" ;; start-failed) why=" · 켜기 실패: $(cat "$DS_DIR/fail" 2>/dev/null)" ;; esac
    echo "꺼짐$( (( DS_AT )) && echo " · $(ds_hm "$DS_AT")부터")$why"
    echo "켜려면 ds on"
    return 0
  fi
  if [[ -z "$slot" ]]; then echo "켜는 중 · $(ds_dur $((now - DS_AT))) 지남"; return 0; fi
  if [[ -z "$DS_WANT" ]]; then echo "켜짐 · $(address "$slot")"; echo "자동 종료는 아직 안 걸려 있음(컨트롤러가 새 버전으로 바뀌기 전)"; return 0; fi
  read -r _ last left < <(ds_idle --peek)
  if slot_healthy "$slot"; then echo "켜짐 · $(ds_dur $((now - DS_SINCE)))째 · $(address "$slot")"
  else echo "⚠ 켜져 있어야 하는데 응답이 없음 · ds on 을 보내면 다시 띄움"; fi
  echo "마지막 사용 $(ds_hm "$last") ($(ds_dur $((now - last))) 전)"
  echo "이대로 안 쓰면 $(ds_hm $((now + left)))에 자동으로 꺼짐 ($(ds_dur "$left") 남음)"
  echo "메모리 $(mem_gb "$slot")GB · 버전 $(version)"
}

# ── 다른 앱의 설계심 (텔레그램) ──
UP="${SIM_DS_UP:-$(dirname "$SELF")/sim-up.mjs}"
sim_up() { ( unset HUB_RUNNER_HUB HUB_RUNNER_SIM_PROCS_DIR; PATH="/opt/homebrew/bin:/usr/local/bin:$PATH" exec node "$UP" "$@" ) 2>&1 < /dev/null; }
app_say() { # sim_up 의 출력 파일 → 보낼 글
  local t; t=$(node "$DS_CORE" app-reply "$1"); echo "${t:-✗ 답이 없었어요 · 터미널에서 확인하세요}"; }
app_waiting() { # 기다리는 자리가 살아 있나 (번호는 남에게 다시 쓰이므로 이름도 본다)
  local pid=""; [[ -d "$1" ]] || return 1
  [[ -f "$1/pid" ]] || sleep 1
  read -r pid < "$1/pid" 2>/dev/null
  [[ -n "$pid" ]] && ps -o command= -p "$pid" 2>/dev/null | grep -qE 'ds\.sh|cmds\.sh'
}
# 뒤에서 다 뜰 때까지 기다렸다가 문자 1통. 앞에서 이미 답했으면(read) 보내지 않는다.
app_wait() { # 앱 자리
  local d="$2" i=0 say=""
  SIM_UP_WAIT="${SIM_UP_WAIT:-2700}" sim_up "$1" on > "$d/out"; echo $? > "$d/code"; touch "$d/done"
  while [[ ! -e "$d/read" && ! -e "$d/async" ]] && (( i++ < 300 )); do sleep 0.1; done
  if [[ ! -e "$d/read" ]] && ! { [[ -e "$d/off" ]] && grep -q '끄라는 말을 받음' "$d/out"; }; then say=$(app_say "$d/out"); fi
  rm -rf "$d"   # 문자보다 먼저 비운다 — 보내는 동안 다시 켜 달라고 할 수 있다
  [[ -z "$say" ]] || ds_notify "$say"
}
app_on() { # 앱
  local d="$DS_DIR/app-$1.wait" i=0 code soon="${SIM_DS_APP_SOON:-10}"
  mkdir -p "$DS_DIR"
  if ! mkdir "$d" 2>/dev/null; then
    app_waiting "$d" && { echo "이미 켜는 중이에요 · 다 뜨면 주소를 보낼게요. 그만두려면 ds $1 off"; return 0; }
    rm -rf "$d"; mkdir "$d" || return 1
  fi
  chmod 700 "$d"
  # 자기 무리로 떼어 놓는다 — 부른 쪽(봇의 명령)이 끝나거나 정리돼도 기다림은 남는다
  set -m; ( app_wait "$1" "$d" ) > /dev/null 2>> "$STATE_DIR/ao.log" < /dev/null & echo $! > "$d/pid"; set +m
  while [[ ! -e "$d/done" ]] && ! grep -q '^켜는 중' "$d/out" 2>/dev/null && (( i++ < soon * 2 )); do sleep 0.5; done
  if [[ -e "$d/done" ]]; then
    code=$(cat "$d/code"); app_say "$d/out"; touch "$d/read"
    for (( i = 0; i < 20; i++ )); do [[ -d "$d" ]] || break; sleep 0.1; done   # 자리가 빌 때까지 — 바로 또 켜도 "켜는 중" 이라 하지 않게
    return "$code"
  fi
  echo "켜는 중… 다 뜨면 주소를 보낼게요 (몇 분 · 새 코드면 더 걸려요). 그만두려면 ds $1 off"
  touch "$d/async"
}
app_run() { # off|status [앱] — 끝날 때까지 기다려 답한다
  local f code d="$DS_DIR/app-${2:-}.wait" i=0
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

cmd_tg() {
  local from="" cmd
  [[ "${1:-}" == --from ]] && { from="${2:-}"; shift 2; }
  cmd=$(node "$DS_CORE" parse "${1:-}")
  [[ "$cmd" == none ]] && return 4
  node "$DS_CORE" allowed "$from" "${SIM_DS_ACCESS:-$HOME/.claude/channels/telegram/access.json}" || { echo "허용된 사람이 아님 — 답하지 않음" >&2; return 5; }
  case "$cmd" in
    help) echo "설계심: ds on (켜기) · ds off (끄기) · ds status (지금 상태)"
          echo "원장 자동 동기화: ds sync off (끄기) · ds sync on (켜기) · ds sync status (상태)"
          echo "다른 앱: ds <앱> on · ds <앱> off · ds <앱> status — 이름들은 ds app status 에 나와요"
          echo "앱의 열쇠는 터미널에서만 넣어요." ;;
    app-key) echo "열쇠는 터미널에서만 넣어요 (대화 기록에 남기 때문). 여기에 열쇠를 적었다면 버리고 새로 만드세요."; return 2 ;;
    app-*) cmd="${cmd#app-}"; cmd_app ${cmd} ;;
    sync-*) bash "$SELF" sync "${cmd#sync-}" ;;   # M2-1217-AL: 터미널 'ds.sh sync' 와 같은 길(ledger-sync-install.sh)
    *) "cmd_$cmd" ;;
  esac
}

case "${1:-}" in
  on|off|status) "cmd_$1" ;;
  app) shift; cmd_app "$@" ;;
  tg) shift; cmd_tg "$@" ;;
  *) sed -n '2,9p' "$SELF"; exit 2 ;;
esac
