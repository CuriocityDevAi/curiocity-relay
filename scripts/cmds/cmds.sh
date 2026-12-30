#!/bin/bash
# scripts/cmds/cmds.sh — Kyu 용 단축 명령의 단일 분기점 (M2-1213-AC · 사용법 docs/cmds.md)
#   cmds.sh cmds | cmds.sh air status | cmds.sh hub m1 | cmds.sh hub live m1 …   목록(commands.txt)에 있고 이 자리에서 먹는 것만 실행
#   cmds.sh tg --from <user_id> '<글>'   텔레그램 글 (허용된 사람 아님 = 종료코드 5 · 이 명령이 아님 = 4)
#   cmds.sh --check                      목록 ↔ 함수가 1:1 인지 (어긋나면 1)
# 시험용: CMDS_PLACE · CMDS_LIST · CMDS_DRY=1(실행 대신 이름만 출력) · CMDS_ACCESS · AIR_HOST
set -uo pipefail
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
LIST="${CMDS_LIST:-$DIR/commands.txt}"
AIR_HOST="${AIR_HOST:-air}"
AIR_RELAY='curiocity-live/sim-always-on/relay'   # Air 의 상시 relay 사본(스스로 최신 main) · 홈 기준

# ── 지금 자리 ──
place() {
  [[ -n "${CMDS_PLACE:-}" ]] && { echo "$CMDS_PLACE"; return; }
  case "$(hostname -s | tr '[:upper:]' '[:lower:]')" in
    air*|*macbook-air*) echo air ;;
    imac*) echo imac ;;
    mbp*|*macbook-pro*) echo mbp ;;
    *) cat "$DIR/place" 2>/dev/null || echo unknown ;;   # 이름으로 모르면 설치할 때 적어 둔 값
  esac
}
place_name() { case "$1" in mbp) echo 맥북프로 ;; air) echo Air ;; imac) echo iMac ;; telegram) echo 텔레그램 ;; *) echo "모르는 기기" ;; esac; }

# ── 목록 ── rows → "이름<TAB>자리들<TAB>설명"
rows() { awk -F'|' '/^[ \t]*(#|$)/{next} {for(i=1;i<=3;i++) gsub(/^[ \t]+|[ \t]+$/,"",$i); print $1"\t"$2"\t"$3}' "$LIST"; }
rows_for() { rows | awk -F'\t' -v p="$1" 'p=="unknown" || index(" "$2" "," "p" ")'; }   # 모르는 기기 = 전부
find_row() { rows_for "$1" | awk -F'\t' -v n="$2" '$1==n{f=1} END{exit !f}'; }
show() { # 자리 [대상]
  rows_for "$1" | awk -F'\t' -v t="${2:-}" -v p="$1" '
    t!="" && $1!=t && index($1, t" ")!=1 {next}
    p=="telegram" {print $1" — "$3; next}
    {printf "  %-15s %s%s\n", $1, $3, (p=="unknown" ? "  ["$2"]" : "")}'
}

# ── 동작 ── 이름이 곧 목록의 이름 (빈칸 → _)
# ds … on 의 줄 머리에 붙일 이름 — 켜지는 맥에서 읽어 신호로 보낸다. on-show.pl 이 읽고 화면에는 안 나온다 (R0-1219-JY)
HOST_SIG='printf "\036host %s\n" "$(scutil --get LocalHostName 2>/dev/null || hostname -s)"'
on_host() { [[ -z "${ON_HOST:-}" ]] || bash -c "$HOST_SIG"; }   # 이 맥에서 바로 켜는 것(감시 · 동기화)
on_air() {
  local c="$1"
  # 켜는 동안 옆에서 움직임을 재는 것(on-pulse.mjs)을 같이 띄운다. 없거나 죽어도 켜기는 그대로 간다 (R0-1219-JP)
  [[ -z "${ON_PULSE:-}" ]] || c="F=~/$AIR_RELAY/scripts/cmds/on-pulse.mjs; W=; if [ -f \$F ]; then PATH=/opt/homebrew/bin:/usr/local/bin:\$PATH node \$F 2>/dev/null & W=\$!; fi; $1; C=\$?; [ -z \"\$W\" ] || kill \$W 2>/dev/null; exit \$C"
  [[ -z "${ON_HOST:-}" ]] || c="$HOST_SIG; $c"
  if [[ "$PLACE" == air || "$PLACE" == telegram ]]; then bash -c "$c"; else ssh -o ConnectTimeout=10 ${2:-} "$AIR_HOST" "$c"; fi
}
# ds … on 은 전부 이것을 거친다 (R0-1219-JP): 줄마다 [서버명] 시각 · 터미널이면 스피너와 막대(정말 움직일 때만 — on-show.pl).
# 텔레그램은 그대로 — 글마다 시각이 이미 붙는다. 종료 코드는 켜기 명령의 것.
on_show() {
  local ui="$DIR/on-show.pl"
  if [[ "$PLACE" == telegram || ! -f "$ui" ]] || ! command -v perl >/dev/null; then "$@"; return; fi
  ON_HOST=1
  if [[ -t 1 && "${TERM:-dumb}" != dumb && -z "${HUB_RUNNER_HUB:-}${CI:-}" ]]; then ON_PULSE=1; "$@" 2>&1 | perl "$ui" tty
  else "$@" | perl "$ui" plain; fi
  return "${PIPESTATUS[0]}"
}
# 비밀번호는 sudo 가 직접 묻는다 — 여기서 받거나 저장하지 않는다
lid() { # 기기이름 0|1
  if [[ "$2" == 0 ]]; then echo "$1: 뚜껑을 닫으면 잠자게 바꿉니다."; else echo "$1: 뚜껑을 닫아도 계속 켜 둡니다. 가방에 넣을 땐 sleep 으로 돌려 두세요(발열)."; fi
  echo "비밀번호를 물으면 $1 비밀번호를 넣으세요."
}
lid_cmd() { echo "sudo pmset -a disablesleep $1 && pmset -g | grep SleepDisabled"; }
do_cmds() { echo "$(place_name "$PLACE")에서 먹는 명령"; show "$PLACE"
  [[ "$PLACE" == unknown ]] && echo "기기 이름($(hostname -s))을 몰라 전부 보여 줍니다. [ ] 안이 먹는 자리예요."; return 0; }
do_air_status() {
  case "$PLACE" in
    telegram) bash "$DIR/../air-status.sh" --local --short ;;
    air) bash "$DIR/../air-status.sh" --local ;;
    *) AIR_HOST="$AIR_HOST" bash "$DIR/../air-status.sh" ;;
  esac
}
do_air_sleep() { lid Air 0
  [[ "$PLACE" == air ]] || echo "⚠ 뚜껑이 닫혀 있으면 Air 가 바로 잠들어 원격으로 다시 못 깨웁니다. 그만두려면 Ctrl-C."
  on_air "$(lid_cmd 0)" -t; }
do_air_awake() { lid Air 1; on_air "$(lid_cmd 1)" -t; }
do_mbp_sleep() { lid 맥북프로 0; bash -c "$(lid_cmd 0)"; }
do_mbp_awake() { lid 맥북프로 1; bash -c "$(lid_cmd 1)"; }
hub_env() { [[ "$PLACE" == air ]] && AIR_HOST=local; export AIR_HOST; }
do_hub_all() { hub_env; bash "$DIR/../hubs-peek.sh"; }
do_hub_m0() { hub_env; bash "$DIR/../hubview.sh" m0; }
do_hub_m1() { hub_env; bash "$DIR/../hubview.sh" m1; }
do_hub_m2() { hub_env; bash "$DIR/../hubview.sh" m2; }
do_hub_m3() { hub_env; bash "$DIR/../hubview.sh" m3; }
do_hub_r0() { hub_env; bash "$DIR/../hubview.sh" r0; }
do_hub_live() { hub_env; bash "$DIR/../hubview-live.sh" "${1:-}"; }   # 끼어들기 · 허브 이름 확인은 본체가
do_tower() {
  local d
  for d in "$HOME/projects/curiocity-relay" "$HOME/projects/curiocity-relay-web" "$HOME/.ci-box-relay"; do
    [[ -f "$d/scripts/tower.mjs" ]] && { node "$d/scripts/tower.mjs"; return; }
  done
  echo "이 기기에서 tower 파일을 못 찾았습니다 (~/projects/curiocity-relay)"; return 1
}
# 허브가 다른 맥에서 부르면 ssh 를 건너며 허브 표시가 사라진다 — 명령 앞에 붙여 보낸다 (R0-1219-FG)
by_hub() { [[ -z "${HUB_RUNNER_HUB:-}${SIM_UP_HUB:-}" ]] || printf 'SIM_UP_HUB=1 '; }
# 설계심 — ds.sh 가 다 한다 (이름 정리 M2-1219-DE). 텔레그램은 바로 답하고 다 뜨면 문자.
ds_sh() { if [[ "$PLACE" == telegram ]]; then SIM_DS_TG=1 bash "$DIR/../ds.sh" "$@"; else on_air "$(by_hub)bash ~/$AIR_RELAY/scripts/ds.sh $*"; fi; }
ds_boot() { [[ "$PLACE" == telegram ]] || echo "켜는 중… (보통 2~3분 · 전부는 더 걸려요)"; ds_sh "$@"; }
do_ds_on() { on_show ds_boot on; }
do_ds_off() { ds_sh off; }
do_ds_status() { ds_sh status; }
do_ds_anchor_on() { on_show ds_boot anchor on; }
do_ds_anchor_off() { ds_sh anchor off; }
do_ds_point_on() { on_show ds_boot point on; }
do_ds_point_off() { ds_sh point off; }
do_ds_wing_on() { on_show ds_boot wing on; }
do_ds_wing_off() { ds_sh wing off; }
# 다른 앱의 설계심 (R0-1219-AV) — `ds <앱> on|off|status` · 앱 이름은 sim/apps/ 의 폴더 이름 · 이름을 여기에 적지 않는다. 인자 = run() 이 글자를 확인한 것만.
ds_app() { # 동작 "<앱> [문 번호]"
  local app="${2%% *}" door=""; [[ "$2" == *" "* ]] && door=" ${2#* }"
  if [[ -z "$app" && "$1" != status ]]; then echo "앱 이름을 적어 주세요. 이름들은 ds app status 에 나와요."; return 2; fi
  # 텔레그램 = 같은 sim-up 을 부르되 바로 답하고, 다 뜨면 문자로 (M0-1219-BX)
  if [[ "$PLACE" == telegram ]]; then
    [[ -z "$door" ]] || { echo "문 번호는 터미널에서만 정할 수 있어요."; return 2; }
    SIM_DS_TG=1 bash "$DIR/../ds.sh" app "$1" ${app:+"$app"}; return
  fi
  # ssh 로 들어가면 PATH 가 짧아 node · pnpm 을 못 찾는다
  on_air "$(by_hub)PATH=/opt/homebrew/bin:/usr/local/bin:\$PATH node ~/$AIR_RELAY/scripts/sim-up.mjs${app:+ $app} $1$door"
}
do_ds_app_on() { on_show ds_app on "${1:-}"; }
do_ds_app_off() { ds_app off "${1:-}"; }
do_ds_app_status() { ds_app status "${1:-}"; }
# 앱의 열쇠 (M1-1219-BC) — 치는 곳은 어디든, 묻고 저장하는 곳은 Air. 열쇠는 인자로 받지 않는다(셸 기록 · 프로세스 목록에 남는다).
ds_key() { # 동작 앱
  [[ -n "$2" ]] || { echo "앱 이름을 적어 주세요. 이름들은 ds app status 에 나와요."; return 2; }
  on_air "PATH=/opt/homebrew/bin:/usr/local/bin:\$PATH node ~/$AIR_RELAY/scripts/cmds/app-key.mjs $1 $2" "${3:-}"
}
do_ds_app_key() { ds_key set "${1:-}" -t; }
do_ds_app_key_off() { ds_key off "${1:-}"; }
do_ds_app_key_status() { ds_key status "${1:-}"; }
# 설계심 채널 감시 장치 (M2-1217-K) — 감시 장치는 Air 의 ~/.peer-watch-relay 사본에서 돈다 · 없으면 한 줄 안내 + 종료 1
ds_watch() {
  on_host
  local f="$HOME/.peer-watch-relay/scripts/ds.sh"
  [[ -f "$f" ]] || { echo "감시 장치가 이 기기에 설치돼 있지 않아요 · 설치 = bash scripts/sim-channel-watch-install.sh --load"; return 1; }
  bash "$f" watch "$1"
}
do_ds_watch_on() { on_show ds_watch on; }
do_ds_watch_off() { ds_watch off; }
do_ds_watch_status() { ds_watch status; }
# 원장 자동 동기화 (M2-1217-AI) — ledger-sync 도 Air 의 ~/.peer-watch-relay 사본에서 돈다 · ds.sh sync 로 넘김 · 없으면 한 줄 안내 + 종료 1
ds_sync() {
  on_host
  local f="$HOME/.peer-watch-relay/scripts/ds.sh"
  [[ -f "$f" ]] || { echo "원장 자동 동기화가 이 기기에 설치돼 있지 않아요 · 설치 = bash scripts/ledger-sync-install.sh --load"; return 1; }
  bash "$f" sync "$1"
}
do_ds_sync_on() { on_show ds_sync on; }
do_ds_sync_off() { ds_sync off; }
do_ds_sync_status() { ds_sync status; }

check() { # 목록의 모든 줄 = 함수 · 모든 함수 = 목록의 줄
  local a b d; a=$(rows | cut -f1 | tr ' ' '_' | sort); b=$(declare -F | sed -n 's/^declare -f do_//p' | sort)
  d=$(diff <(echo "$a") <(echo "$b")) && { echo "목록 $(echo "$a" | wc -l | tr -d ' ')줄 = 함수 1:1"; return 0; }
  echo "목록과 함수가 다름 (< 목록에만 · > 함수에만)"; echo "$d" | grep '^[<>]'; return 1
}

run() { # "<대상> [동작]" | "hub live <허브>" | "ds <앱> <동작>"
  local name="$1" target="${1%% *}" hint arg=""
  [[ "$name" == "hub live "* ]] && { arg="${name#hub live }"; name="hub live"; }
  if [[ "$PLACE" == telegram && "$name" =~ ^ds\ [^\ ]+\ key(\ |$) ]]; then
    echo "열쇠는 터미널에서만 넣어요 (대화 기록에 남기 때문). 여기에 열쇠를 적었다면 버리고 새로 만드세요."; return 2
  fi
  if [[ "$name" =~ ^ds\ (pos|customer)(\ |$) && "$name" != *" key"* ]]; then   # 옛 이름 (M2-1219-DE)
    [[ "${BASH_REMATCH[1]}" == pos ]] && hint=anchor || hint=point
    echo "이름이 바뀌었어요 — pos 는 anchor, customer 는 point 예요. 이렇게 치세요: ds $hint on · ds $hint off"; return 2
  fi
  # ds <앱> on|off|status [문 번호] — 목록에 그대로 있는 이름(ds watch on …)이 먼저
  if [[ "$name" =~ ^ds\ ([a-z0-9][a-z0-9-]*)\ (on|off|status)(\ [0-9]{2,5})?$ ]] && ! find_row unknown "$name"; then
    arg="${BASH_REMATCH[1]}${BASH_REMATCH[3]}"; name="ds app ${BASH_REMATCH[2]}"
  elif [[ "$name" =~ ^ds\ ([a-z0-9][a-z0-9-]*)\ (key|key\ off|key\ status)$ ]] && ! find_row unknown "$name"; then
    arg="${BASH_REMATCH[1]}"; name="ds app ${BASH_REMATCH[2]}"
  elif [[ "$name" == "ds "*" key "* ]] && ! find_row unknown "$name"; then   # 열쇠를 명령에 붙여 적었을 수 있다 — 되읊지 않는다
    echo "열쇠는 명령에 적지 않아요. ds <앱> key 까지만 치면 물어봐요 (지우기 key off · 확인 key status)."
    echo "방금 열쇠를 적었다면 셸 기록에 남았어요. 그 열쇠는 버리고 새로 만드세요."
    return 2
  fi
  if find_row "$PLACE" "$name"; then
    [[ "${CMDS_DRY:-}" == 1 ]] && { echo "RUN ${name// /_}${arg:+ $arg} @$PLACE"; return 0; }
    "do_${name// /_}" "$arg"; return
  fi
  if [[ "$name" != "$target" ]]; then
    if find_row unknown "$name"; then echo "'$name' 은 $(place_name "$PLACE")에서는 안 먹는 명령이에요."
    else echo "'$name' 은 없는 명령이에요."; fi
  fi
  hint=$(show "$PLACE" "$target")
  if [[ -n "$hint" ]]; then echo "$target 로 쓸 수 있는 것:"; echo "$hint"; else echo "cmds 를 치면 쓸 수 있는 명령이 나와요."; fi
  [[ "$name" == "$target" && -n "$hint" ]] && return 0
  return 2
}
norm() { printf '%s' "$*" | tr '[:upper:]' '[:lower:]' | tr -s '[:space:]' ' ' | sed -E 's/^[ \/]+//; s/[ .!?]+$//'; }

cmd_tg() {
  local from="" text
  [[ "${1:-}" == --from ]] && { from="${2:-}"; shift 2; }
  PLACE=telegram; text=$(norm "${1:-}")
  rows | cut -f1 | cut -d' ' -f1 | grep -qxF -- "${text%% *}" || return 4
  node "$DIR/../ds-core.mjs" allowed "$from" "${CMDS_ACCESS:-$HOME/.claude/channels/telegram/access.json}" \
    || { echo "허용된 사람이 아님 — 답하지 않음" >&2; return 5; }
  export SIM_DS_FROM="$from"   # 값 말풍선을 받을 사람 (ds.sh)
  run "$text"
}

PLACE=$(place)
case "${1:-cmds}" in
  --check) check ;;
  --place) echo "$PLACE" ;;
  --targets) rows_for "$PLACE" | cut -f1 | cut -d' ' -f1 | sort -u ;;
  tg) shift; cmd_tg "$@" ;;
  *) run "$(norm "${@:-cmds}")" ;;
esac
