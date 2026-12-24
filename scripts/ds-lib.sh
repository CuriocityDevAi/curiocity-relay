# scripts/ds-lib.sh — M1-1213-M · 설계심 상시 서버를 "쓸 때만" 켜는 부분. sim-always-on.sh 가 source 한다(단독 실행 안 함).
#
# $STATE_DIR/ds/want  한 줄 = "<on|off> <at> <since> <부팅 id> <by>"  (초 단위)
#   at    = 마지막으로 켜기/끄기를 누른 시각 (켜져 있을 때 `ds on` 을 또 누르면 at 만 새로 = 사용으로 셈)
#   since = 켜진 시각 · by = kyu(사람) | hub(허브가 켬 — 켜져 있을 때만) | idle(자동 종료) | reboot | start-failed | init
#   부팅 id 가 지금과 다르면 = Air 가 재부팅됨 → 꺼진 것으로 본다.
# 켜고 끄는 실제 일은 상주 컨트롤러(--daemon)가 한다. 컨트롤러가 없거나 옛 버전이면 ds.sh 가 같은 함수(ds_apply)를 직접 부른다.
DS_DIR="$STATE_DIR/ds"
DS_CORE="$HERE/ds-core.mjs"
DS_IDLE="${SIM_DS_IDLE_SEC:-3600}"
DS_WARN="${SIM_DS_WARN_SEC:-600}"
mkdir -p "$DS_DIR"

ds_now() { echo "${SIM_DS_NOW:-$(date +%s)}"; }
ds_boot_id() { echo "${SIM_DS_BOOT_ID:-$(/usr/sbin/sysctl -n kern.bootsessionuuid 2>/dev/null || echo unknown)}"; }
ds_write() { # want at since by
  local tmp="$DS_DIR/want.tmp.$$"
  echo "$1 $2 $3 $(ds_boot_id) $4" > "$tmp" && mv "$tmp" "$DS_DIR/want"
}
ds_read() { # → DS_WANT DS_AT DS_SINCE DS_BY · 파일 없음 = DS_WANT 빈 값(ds 도입 전 동작)
  local boot="" cur
  # M2-1219-DE: 어느 화면만 보일지 — 슬롯의 serve 가 물려받는다(재배포 · 복구 때도 같은 값). 파일 없음 = 전부
  if [[ -s "$DS_DIR/lanes" ]]; then SIM_LANES=$(cat "$DS_DIR/lanes"); export SIM_LANES; else unset SIM_LANES; fi
  DS_WANT="" DS_AT=0 DS_SINCE=0 DS_BY=""
  [[ -f "$DS_DIR/want" ]] || return 0
  read -r DS_WANT DS_AT DS_SINCE boot DS_BY < "$DS_DIR/want"
  [[ "$DS_WANT" == on ]] || return 0
  cur=$(ds_boot_id)
  # 한쪽이라도 부팅 id 를 못 읽었으면 비교하지 않는다 — 못 읽은 것을 "재부팅"으로 보고 켜는 중인 서버를 끄던 문제(M0-1213-W)
  if [[ "$boot" != "$cur" && "$boot" != unknown && "$cur" != unknown ]]; then
    echo "[$(ts)] 부팅 id 바뀜($boot → $cur) — 꺼진 것으로 봄" >> "$STATE_DIR/ao.log"
    DS_WANT=off DS_AT=$(ds_now) DS_SINCE=0 DS_BY=reboot
    ds_write off "$DS_AT" 0 reboot
  fi
}
ds_is_off() { ds_read; [[ "$DS_WANT" == off ]]; }
ds_again() { [[ "$(cat "$DS_DIR/lanes" 2>/dev/null)" == pos ]] && echo "ds anchor on" || echo "ds point on"; }   # 지금 것을 다시 켜는 말 (ds on 은 전부)
ds_live_slot() { json_get "$(read_state)" live.slot; }
ds_notify() { # 글 1통 — 실패해도 켜기/끄기는 계속
  log "문자: $(printf '%s' "$1" | tr '\n' ' ')"
  if [[ "${SIM_DS_NOTIFY:-on}" == off ]]; then printf '%s\n---\n' "$1" >> "$DS_DIR/notify.log"; return 0; fi
  log "문자 결과: $(node "$DS_CORE" notify "$1" 2>&1 | tail -1)"
}
ds_dur() { local s="$1"; (( s < 60 )) && { echo "${s}초"; return; }
  (( s < 3600 )) && { echo "$((s / 60))분"; return; }; echo "$((s / 3600))시간 $((s % 3600 / 60))분"; }
ds_hm() { date -r "$1" '+%H:%M %Z'; }
ds_port_owner() { # port → "pid 이름" (LISTEN 중일 때만)
  lsof -nP -iTCP:"$1" -sTCP:LISTEN -Fpc 2>/dev/null | awk '/^p/{p=substr($0,2)} /^c/{print p" "substr($0,2); exit}'; }

# ── 끄기 = 프로세스만 ────────────────────────────────────────────────────────
# sim-boot-storeport.sh 는 TERM 을 받으면 시험 DB 를 drop 한다(재배포 때는 지금도 그렇게 정리).
# `ds off` 는 DB 를 남겨야 하므로, 그 부팅 스크립트를 먼저 KILL 해 정리(trap)가 돌지 않게 하고 나머지를 내린다.
# 우리 슬롯의 프로세스 그룹(pgid) 안에서만 찾는다. DS_WT = 남는 storeport 코드 폴더(끈 뒤 지움 · DB·기록 아님).
ds_detach_boot() { # pgid sp_port
  local p a
  DS_WT=""
  for p in $(pgrep -g "$1" 2>/dev/null); do
    a=$(ps -o args= -p "$p" 2>/dev/null)
    [[ -z "$DS_WT" && "$a" =~ ($HOME/projects/storeport-sim-wts/p$2-[0-9]+)/ ]] && DS_WT="${BASH_REMATCH[1]}"
    [[ "$a" == *"/sim-boot-storeport.sh --port $2 "* ]] && kill -KILL "$p" 2>/dev/null
  done
  return 0
}
ds_stop() { # 잠금 안에서 · 두 슬롯을 DB 를 남기고 내림
  local st live
  st=$(read_state); live=$(json_raw "$st" live)
  slot_stop A keep-db; slot_stop B keep-db
  st=$(json_set "$(read_state)" live "")
  st=$(json_set "$st" live_down_streak "")
  [[ -n "$live" ]] && st=$(json_set "$st" last_good "$live")
  write_state "$st"
  log "ds off — 두 슬롯 정지(DB·기록 그대로)"
}

# ── 켜기 ────────────────────────────────────────────────────────────────────
ds_fail() { # 이유 → 꺼진 상태로 되돌리고 이유를 남김
  ds_read
  [[ "$DS_WANT" == on ]] && ds_write off "$(ds_now)" 0 start-failed
  echo "$1" > "$DS_DIR/fail"
  log "✗ ds on 실패 — $1"
}
ds_start() { # 잠금 안에서 · 최신 승인 코드로 1벌. 안 뜨면 마지막으로 잘 떴던 버전으로 1번 더.
  local st live good port owner
  rm -f "$DS_DIR/fail"
  st=$(read_state); live=$(json_get "$st" live.slot)
  if [[ -n "$live" ]]; then
    slot_healthy "$live" && return 0
    good=$(json_raw "$st" live)
    slot_stop "$live" keep-db
  else
    good=$(json_raw "$st" last_good)
  fi
  for port in "$A_SP" "$A_SIM"; do
    owner=$(ds_port_owner "$port")
    [[ -n "$owner" ]] && { ds_fail "포트 $port 를 다른 프로그램(pid $owner)이 쓰는 중 — 건드리지 않았음"; return 1; }
  done
  st=$(json_set "$st" live ""); st=$(json_set "$st" recover_failed ""); st=$(json_set "$st" live_down_streak "")
  write_state "$st"
  tick 1
  ds_is_off && return 1
  [[ -n "$(ds_live_slot)" ]] && return 0
  if [[ -n "$good" && "$(json_get "$good" key)" != "$(json_get "$(read_state)" failed.key)" ]]; then
    log "최신 버전이 안 떠서 마지막으로 잘 떴던 $(json_get "$good" key) 로 다시 시도"
    st=$(json_set "$(read_state)" live "$(json_set "$good" slot '"A"')")
    write_state "$(json_set "$st" live_down_streak 2)"   # decide 는 연속 3회째에 복구한다
    tick 1
    slot_healthy A && return 0
    st=$(json_set "$(read_state)" live ""); st=$(json_set "$st" last_good "$good")
    write_state "$(json_set "$st" live_down_streak "")"
    ds_is_off && return 1
  fi
  ds_fail "서버가 뜨지 않음 — $(json_get "$(read_state)" last_hold.reason) $(tail -1 "$STATE_DIR/last-fail.txt" 2>/dev/null)"
  return 1
}

ds_pending() { # want 와 실제가 다른가
  ds_read
  case "$DS_WANT" in
    on)  [[ -e "$DS_DIR/kick" || -z "$(ds_live_slot)" ]] ;;
    off) [[ -n "$(ds_live_slot)" || -e "$STATE_DIR/pids/A.pid" || -e "$STATE_DIR/pids/B.pid" ]] ;;
    *)   return 1 ;;
  esac
}
ds_apply() { # 잠금 안에서
  ds_pending || return 0
  rm -f "$DS_DIR/kick"
  if [[ "$DS_WANT" == on ]]; then ds_start; ds_is_off && ds_pending && ds_stop; else ds_stop; fi
  return 0
}
with_lock_wait() { # 최대초 cmd... — 다른 tick 이 끝날 때까지 기다렸다가 반드시 1번 실행
  local t0=$SECONDS max="$1"; shift
  while :; do
    with_lock "$@"
    (( LOCK_RAN )) && return 0
    (( SECONDS - t0 >= max )) && return 1
    sleep 1
  done
}

# ── 상주 컨트롤러가 부르는 것 ────────────────────────────────────────────────
ds_init() { # 처음 이 버전으로 바뀐 순간: 떠 있던 서버는 켜짐으로 이어받고, 없으면 꺼짐으로 시작
  echo "$$" > "$DS_DIR/daemon.pid"
  ds_read
  [[ -n "$DS_WANT" ]] && return 0
  local slot pid="" started="" since
  slot=$(ds_live_slot)
  [[ -n "$slot" && -f "$STATE_DIR/pids/$slot.pid" ]] && read -r pid started _ < "$STATE_DIR/pids/$slot.pid"
  if [[ -n "$pid" && "$(proc_start "$pid")" == "$started" ]]; then
    since=$(date -j -u -f %Y-%m-%dT%H:%M:%SZ "$(json_get "$(read_state)" live.since)" +%s 2>/dev/null || ds_now)
    ds_write on "$(ds_now)" "$since" init
  else
    ds_write off "$(ds_now)" 0 init
  fi
}
ds_daemon_alive() {
  local p; p=$(cat "$DS_DIR/daemon.pid" 2>/dev/null)
  [[ -n "$p" && "$(ps -o args= -p "$p" 2>/dev/null)" == *"sim-always-on.sh --daemon"* ]]
}
ds_idle() { # [--peek] → "<action> <lastUse> <left>" · ds_read 뒤에 부른다
  node "$DS_CORE" idle --log "$OBS_LOG" --inbox "$INBOX" --watch "$DS_DIR/watch.json" \
    --at "$DS_AT" --now "$(ds_now)" --idle "$DS_IDLE" --warn "$DS_WARN" "$@"
}
ds_idle_check() {
  local action last left at
  ds_read
  [[ "$DS_WANT" == on && -n "$(ds_live_slot)" ]] || return 0
  at="$DS_AT"
  read -r action last left < <(ds_idle)
  case "$action" in
    warn) ds_notify "설계심이 $(ds_dur "$left") 뒤($(ds_hm $(( $(ds_now) + left )))) 자동으로 꺼져요 — $(ds_hm "$last") 이후로 아무도 안 썼어요.
계속 쓰려면 POS 화면에서 상품을 하나 누르거나, 여기에 $(ds_again) 을 보내세요." ;;
    off)
      ds_read; [[ "$DS_WANT" == on && "$DS_AT" == "$at" ]] || return 0   # 그 사이 ds on/off 를 눌렀으면 그쪽이 우선
      ds_write off "$(ds_now)" "$DS_SINCE" idle
      with_lock_wait 900 ds_apply
      ds_notify "설계심을 껐어요 — $(ds_dur "$DS_IDLE") 동안 아무도 안 썼어요(마지막 사용 $(ds_hm "$last")).
다시 켜려면 여기에 $(ds_again) 을 보내세요. 저장한 말풍선과 승인은 그대로예요." ;;
  esac
}
ds_sleep() { # 최대 초 — ds.sh 가 부르면(req) 5초 안에 깸
  local i
  for (( i = 0; i < $1; i += 5 )); do
    [[ -e "$DS_DIR/req" ]] && { rm -f "$DS_DIR/req"; return 0; }
    sleep 5 & wait $!
  done
}
