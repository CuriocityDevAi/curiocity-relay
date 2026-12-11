#!/usr/bin/env bash
# scripts/sim-always-on.sh — M2-1211-F · 설계심 상시 가동(Air) 컨트롤러.
# 계획: plans/sim-always-on-20261211.md §4 (blue/green 슬롯 · 10분 주기 · 실패 시 이전 버전 유지)
#
# 사용:
#   sim-always-on.sh --daemon        launchd 가 부르는 상주 루프 (1분마다 생존 확인 · 10분마다 새 sha 확인)
#   sim-always-on.sh --once          판단 1회 (생존 확인 + sha 확인 · 보류 규칙 적용)
#   sim-always-on.sh --deploy-now    보류 규칙 무시하고 지금 최신 sha 로 재배포
#   sim-always-on.sh --status        한 줄 상태 (활성 슬롯 · sha · 마지막 재배포 · 접속 주소)
#   sim-always-on.sh --stop          두 슬롯 모두 내림 (state 의 live 는 비움)
#   sim-always-on.sh --serve-setup   tailscale serve (https 443 → 활성 슬롯) 설정 · 인증서 꺼져 있으면 클릭 안내
#   sim-always-on.sh --install       상시 전용 relay·채널 clone + launchd 2종(sim-always-on · mem-log) 설치
#   sim-always-on.sh --uninstall     launchd 2종 제거 (clone·state 는 남김)
#
# 슬롯: A = sp 8094 / sim 8095 · B = sp 8096 / sim 8098 (relay scripts/port-map.txt 등재)
# 보류: 러너 state.json 에 진행 중 허브 · 최근 10분 설계심 요청 · 메모리 여유 25% 미만 → 재배포 미룸
#       (live 가 죽은 경우의 복구는 보류하지 않음)
#
# 테스트·임시 기동용 환경변수 (기본값은 실운영):
#   SIM_AO_HOME  SIM_AO_STATE  SIM_AO_A_SP  SIM_AO_A_SIM  SIM_AO_B_SP  SIM_AO_B_SIM
#   SIM_AO_SLOT_CMD  SIM_AO_RELAY_DIR(고정 relay 체크아웃 · 슬롯 worktree 생략)
#   SIM_AO_REMOTE_JSON(원격 sha 고정)  SIM_AO_RUNNER_STATE  SIM_AO_MEM_FREE
#   SIM_AO_TAILSCALE=off  SIM_AO_HEALTH_TIMEOUT  SIM_AO_INTERVAL  SIM_AO_URL

set -uo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
AO_HOME="${SIM_AO_HOME:-$HOME/curiocity-live/sim-always-on}"
STATE_DIR="${SIM_AO_STATE:-$HOME/.hub-runner/sim-always-on}"
STATE="$STATE_DIR/state.json"
LOG_DIR="$STATE_DIR/logs"
A_SP="${SIM_AO_A_SP:-8094}"; A_SIM="${SIM_AO_A_SIM:-8095}"
B_SP="${SIM_AO_B_SP:-8096}"; B_SIM="${SIM_AO_B_SIM:-8098}"
SLOT_CMD="${SIM_AO_SLOT_CMD:-$HERE/sim-always-on-slot.sh}"
DECIDE="$HERE/sim-always-on-decide.mjs"
RUNNER_STATE="${SIM_AO_RUNNER_STATE:-$HOME/.hub-runner/status-wt/state.json}"
INBOX="$AO_HOME/inbox"
OBS_LOG="$INBOX/observer/http-proxy.jsonl"
HEALTH_TIMEOUT="${SIM_AO_HEALTH_TIMEOUT:-300}"
INTERVAL="${SIM_AO_INTERVAL:-600}"
TS_MODE="${SIM_AO_TAILSCALE:-on}"
TS_BIN="${SIM_AO_TS_BIN:-$(command -v tailscale || echo /opt/homebrew/bin/tailscale)}"
URL="${SIM_AO_URL:-https://air-m1.taild09147.ts.net/}"
GH_ORG="https://github.com/CuriocityDevAi"
CRED=(-c credential.helper= -c "credential.helper=!$(command -v gh || echo /opt/homebrew/bin/gh) auth git-credential")

mkdir -p "$STATE_DIR/pids" "$LOG_DIR"
ts() { date -u +%FT%TZ; }
log() { echo "[$(ts)] $*"; }

slot_sp()  { [[ "$1" == A ]] && echo "$A_SP"  || echo "$B_SP"; }
slot_sim() { [[ "$1" == A ]] && echo "$A_SIM" || echo "$B_SIM"; }
ports_json() { echo "{\"A\":{\"sp\":$A_SP,\"sim\":$A_SIM},\"B\":{\"sp\":$B_SP,\"sim\":$B_SIM}}"; }
read_state() { cat "$STATE" 2>/dev/null || echo '{}'; }
write_state() { local tmp="$STATE.tmp.$$"; printf '%s\n' "$1" > "$tmp" && mv "$tmp" "$STATE"; }
json_get() { node -e 'let o=JSON.parse(process.argv[1]);for(const k of process.argv[2].split(".")){o=o?.[k]}process.stdout.write(o==null?"":String(o))' "$1" "$2"; }
json_set() { # json key value-json (빈 값 = 키 삭제)
  node -e 'const o=JSON.parse(process.argv[1]);const k=process.argv[2],v=process.argv[3];if(v==="")delete o[k];else o[k]=JSON.parse(v);process.stdout.write(JSON.stringify(o))' "$1" "$2" "$3"; }

# ── 사실 수집 ────────────────────────────────────────────────────────────────
remote_shas() {
  if [[ -n "${SIM_AO_REMOTE_JSON:-}" ]]; then echo "$SIM_AO_REMOTE_JSON"; return; fi
  local r s f
  r=$(git "${CRED[@]}" ls-remote "$GH_ORG/curiocity-relay.git" refs/heads/main 2>/dev/null | cut -f1)
  s=$(git "${CRED[@]}" ls-remote "$GH_ORG/storeport.git" refs/heads/main 2>/dev/null | cut -f1)
  f=$(git "${CRED[@]}" ls-remote "$GH_ORG/agilo-medusa-pos-fork.git" refs/heads/master 2>/dev/null | cut -f1)
  echo "{\"relay\":\"$r\",\"storeport\":\"$s\",\"fork\":\"$f\"}"
}
mem_free_pct() {
  if [[ -n "${SIM_AO_MEM_FREE:-}" ]]; then echo "$SIM_AO_MEM_FREE"; return; fi
  memory_pressure 2>/dev/null | awk -F': ' '/free percentage/{gsub("%","",$2);print $2}' | head -1
}
last_request_ms() { [[ -f "$OBS_LOG" ]] && echo "$(( $(stat -f %m "$OBS_LOG") * 1000 ))" || echo null; }
http_code() { curl -s -o /dev/null -m 5 -w '%{http_code}' "$1" 2>/dev/null || echo 000; }
health_codes() {
  local sp sim; sp=$(slot_sp "$1"); sim=$(slot_sim "$1")
  echo "{\"shell\":\"$(http_code "http://127.0.0.1:$sim/")\",\"pos\":\"$(http_code "http://127.0.0.1:$sim/pos/")\",\"cd\":\"$(http_code "http://127.0.0.1:$sim/cd/")\",\"sp_health\":\"$(http_code "http://127.0.0.1:$sp/health")\"}"
}
slot_healthy() { [[ "$(json_get "$(node "$DECIDE" health "$(health_codes "$1")")" ok)" == true ]]; }

# ── 슬롯 기동·정지 ───────────────────────────────────────────────────────────
proc_start() { ps -p "$1" -o lstart= 2>/dev/null | tr -s ' ' '_' ; }
slot_stop() {
  local slot="$1" pidf="$STATE_DIR/pids/$1.pid" pid
  local started
  [[ -f "$pidf" ]] && read -r pid started < "$pidf"
  # 재부팅 뒤 pid 재사용 대비: 기록한 시작 시각(lstart)이 같을 때만 죽인다.
  if [[ -n "$pid" ]] && [[ "$(proc_start "$pid")" == "$started" ]]; then
    log "슬롯 $slot 정지 pid=$pid"
    kill -TERM "$pid" 2>/dev/null
    for _ in $(seq 1 60); do kill -0 "$pid" 2>/dev/null || break; sleep 1; done
    kill -KILL "$pid" 2>/dev/null || true
  fi
  rm -f "$pidf"
}

slot_checkout() { # slot relay_sha → echo relay dir
  local slot="$1" sha="$2"
  if [[ -n "${SIM_AO_RELAY_DIR:-}" ]]; then echo "$SIM_AO_RELAY_DIR"; return 0; fi
  local base="$AO_HOME/relay" wt="$AO_HOME/slots/$slot"
  git -C "$base" "${CRED[@]}" fetch -q origin main >&2 || return 1
  if [[ -e "$wt/.git" ]]; then
    git -C "$wt" checkout -q --detach "$sha" >&2 || return 1
  else
    mkdir -p "$AO_HOME/slots"
    git -C "$base" worktree prune >&2
    git -C "$base" worktree add -q --detach "$wt" "$sha" >&2 || return 1
  fi
  echo "$wt"
}

slot_start() { # slot relay_sha → 0 if healthy within timeout
  local slot="$1" sha="$2" relay sp sim slog
  sp=$(slot_sp "$slot"); sim=$(slot_sim "$slot")
  slog="$LOG_DIR/slot-$slot-$(date +%Y%m%d-%H%M%S).log"
  echo "$slog" > "$STATE_DIR/last-slot-log"
  relay=$(slot_checkout "$slot" "$sha") || { log "✗ 슬롯 $slot relay checkout 실패 ($sha)"; return 1; }
  log "슬롯 $slot 기동 relay=${sha:0:7} sp=$sp sim=$sim log=$slog"
  nohup "$SLOT_CMD" --relay "$relay" --sp-port "$sp" --sim-port "$sim" \
    --out "$AO_HOME/out/$slot" --inbox "$INBOX" > "$slog" 2>&1 &
  local pid=$! waited=0
  echo "$pid $(proc_start "$pid")" > "$STATE_DIR/pids/$slot.pid"
  while (( waited < HEALTH_TIMEOUT )); do
    kill -0 "$pid" 2>/dev/null || { log "✗ 슬롯 $slot 프로세스 종료됨"; tail -5 "$slog"; return 1; }
    slot_healthy "$slot" && { log "슬롯 $slot 헬스 OK ($waited s)"; return 0; }
    sleep 5; waited=$((waited + 5))
  done
  log "✗ 슬롯 $slot 헬스 시간 초과 ${HEALTH_TIMEOUT}s · $(health_codes "$slot")"
  return 1
}

# ── tailscale serve ──────────────────────────────────────────────────────────
run_timeout() { # sec cmd... (macOS 기본 timeout 이 없을 때 대비)
  local sec="$1"; shift
  "$@" & local p=$!
  ( sleep "$sec"; kill "$p" 2>/dev/null ) & local w=$!
  wait "$p"; local rc=$?
  kill "$w" 2>/dev/null; return $rc
}
serve_point() { # sim_port
  [[ "$TS_MODE" == off ]] && { log "tailscale serve 생략(SIM_AO_TAILSCALE=off) → :$1"; return 0; }
  local out rc certs
  # HTTPS 인증서가 켜져 있으면 tailscale status 의 CertDomains 가 채워진다. 비어 있으면 serve 가 대기하므로 먼저 안내.
  certs=$("$TS_BIN" status --json 2>/dev/null | node -e 'try{const j=JSON.parse(require("fs").readFileSync(0,"utf8"));process.stdout.write((j.CertDomains||[]).join(","))}catch{}')
  if [[ -z "$certs" ]]; then
    log "✗ Tailscale HTTPS 인증서 꺼짐(CertDomains 비어 있음) — serve 생략 · 슬롯은 그대로 가동 (켠 뒤 --serve-setup)"
    serve_hint ""
    return 0
  fi
  out=$(run_timeout 20 "$TS_BIN" serve --bg --https=443 "http://127.0.0.1:$1" 2>&1); rc=$?
  echo "$out" | sed 's/^/  ts| /'
  if (( rc != 0 )) || echo "$out" | grep -qiE "not enabled|login.tailscale.com|HTTPS.*(disabled|enable)"; then
    log "✗ tailscale serve 실패 — HTTPS 인증서가 꺼져 있을 수 있음"
    serve_hint "$out"
    return 1
  fi
  log "tailscale serve https:443 → 127.0.0.1:$1"
}
serve_hint() {
  local link; link=$(echo "$1" | grep -oE 'https://login\.tailscale\.com[^ ]*' | head -1)
  cat <<EOF
  ── Kyu 클릭 단계 (Tailscale HTTPS 켜기) ──
  1) ${link:-https://login.tailscale.com/admin/dns} 를 MBP 브라우저로 연다
  2) (DNS 페이지면) 아래 "HTTPS Certificates" → Enable HTTPS 클릭 (MagicDNS 는 이미 켜짐)
  3) MBP 에서: ssh air 'bash ~/curiocity-live/sim-always-on/relay/scripts/sim-always-on.sh --serve-setup'
  4) 확인: curl -sI $URL | head -1
EOF
}

# ── 판단 1회 ─────────────────────────────────────────────────────────────────
tick() { # force(0|1)
  local force="${1:-0}" state live_slot alive=false remote facts dec action slot key reason
  state=$(read_state)
  live_slot=$(json_get "$state" live.slot)
  [[ -n "$live_slot" ]] && slot_healthy "$live_slot" && alive=true
  remote=$(remote_shas)
  local rs; rs=$(cat "$RUNNER_STATE" 2>/dev/null || echo null)
  node -e 'JSON.parse(process.argv[1])' "$rs" 2>/dev/null || rs=null
  facts=$(node -e '
    const [state, remote, alive, rs, lr, mem, force] = process.argv.slice(1);
    process.stdout.write(JSON.stringify({ state: JSON.parse(state), remote: JSON.parse(remote),
      liveAlive: alive === "true", runnerState: JSON.parse(rs), lastRequestMs: lr === "null" ? null : Number(lr),
      memFreePct: mem === "" ? null : Number(mem), nowMs: Date.now(), force: force === "1" }));
  ' "$state" "$remote" "$alive" "$rs" "$(last_request_ms)" "$(mem_free_pct)" "$force")
  dec=$(node "$DECIDE" decide "$facts")
  action=$(json_get "$dec" action); slot=$(json_get "$dec" target_slot)
  key=$(json_get "$dec" target_key); reason=$(json_get "$dec" reason)

  case "$action" in
    none) [[ "$reason" != up-to-date ]] && log "변경 없음 ($reason)"
          state=$(json_set "$state" last_hold ""); write_state "$state"; return 0 ;;
    hold) log "보류: $reason (대상 $key)"
          state=$(json_set "$state" last_hold "{\"at\":\"$(ts)\",\"reason\":\"$reason\",\"key\":\"$key\"}")
          write_state "$state"; return 0 ;;
  esac

  # deploy · recover
  local relay_sha; relay_sha=$(json_get "$remote" relay)
  [[ -z "$relay_sha" ]] && relay_sha=$(json_get "$state" live.remote.relay)
  [[ -z "$relay_sha" ]] && relay_sha=$(git -C "${SIM_AO_RELAY_DIR:-$AO_HOME/relay}" rev-parse HEAD 2>/dev/null)
  log "$action → 슬롯 $slot · $key ($reason)"
  slot_stop "$slot"   # recover = 같은 슬롯 잔재 정리 · deploy = 대기 슬롯 잔재 정리
  local healthy=false
  slot_start "$slot" "$relay_sha" && healthy=true
  if [[ "$healthy" == true ]]; then
    if ! serve_point "$(slot_sim "$slot")"; then
      [[ "$action" == deploy ]] && { log "serve 전환 실패 → 새 슬롯 내리고 이전 유지"; slot_stop "$slot"; healthy=false; }
    fi
  else
    slot_stop "$slot"
  fi
  local new
  new=$(node "$DECIDE" commit "{\"state\":$state,\"action\":\"$action\",\"slot\":\"$slot\",\"key\":\"$key\",\"remote\":$remote,\"healthy\":$healthy,\"nowIso\":\"$(ts)\",\"log\":\"$(cat "$STATE_DIR/last-slot-log" 2>/dev/null)\"}")
  write_state "$new"
  if [[ "$healthy" == true ]]; then
    [[ "$action" == deploy && -n "$live_slot" && "$live_slot" != "$slot" ]] && slot_stop "$live_slot"
    rm -f "$STATE_DIR/last-fail.txt"
    log "✓ live = 슬롯 $slot ($key)"
  else
    echo "$(ts) $action $key slot=$slot log=$(cat "$STATE_DIR/last-slot-log" 2>/dev/null)" > "$STATE_DIR/last-fail.txt"
    log "✗ $action 실패 — live 유지: ${live_slot:-없음}"
  fi
}

with_lock() {
  local lock="$STATE_DIR/tick.lock"
  if ! mkdir "$lock" 2>/dev/null; then
    local holder; holder=$(cat "$lock/pid" 2>/dev/null)
    if [[ -n "$holder" ]] && kill -0 "$holder" 2>/dev/null; then log "다른 tick 진행 중(pid $holder) — 건너뜀"; return 0; fi
    rm -rf "$lock"; mkdir "$lock" || return 0
  fi
  echo $$ > "$lock/pid"
  "$@"; local rc=$?
  rm -rf "$lock"; return $rc
}

self_update_exec() { # 상시 clone 에서 돌 때만: main 이 앞서면 reset 후 자기 자신 exec (git 은 새 inode 로 쓰므로 실행 중 파일 안전)
  local base="$AO_HOME/relay"
  [[ "$HERE" == "$base/scripts" ]] || return 0
  git -C "$base" "${CRED[@]}" fetch -q origin main 2>/dev/null || return 0
  [[ "$(git -C "$base" rev-parse HEAD)" == "$(git -C "$base" rev-parse origin/main)" ]] && return 0
  git -C "$base" reset -q --hard origin/main || return 0
  log "컨트롤러 자기 갱신 → $(git -C "$base" rev-parse --short=7 HEAD) · exec"
  exec /bin/bash "$base/scripts/sim-always-on.sh" --daemon
}

daemon() {
  log "daemon 시작 pid=$$ interval=${INTERVAL}s slots A=$A_SP/$A_SIM B=$B_SP/$B_SIM"
  trap 'log "daemon 종료 신호 — 슬롯 정리"; slot_stop A; slot_stop B; exit 0' TERM INT
  local last_check=0
  while true; do
    local now state live_slot; now=$(date +%s); state=$(read_state); live_slot=$(json_get "$state" live.slot)
    if (( now - last_check >= INTERVAL )) || [[ -z "$live_slot" ]] || ! slot_healthy "$live_slot"; then
      with_lock tick 0
      last_check=$now
      self_update_exec
    fi
    sleep 60 & wait $!
  done
}

status() {
  node "$DECIDE" status "{\"state\":$(read_state),\"ports\":$(ports_json)}" "$URL"
}

stop_all() {
  slot_stop A; slot_stop B
  write_state "$(json_set "$(read_state)" live "")"
  log "두 슬롯 정지 · live 비움"
}

install() {
  command -v gh >/dev/null && gh auth status >/dev/null 2>&1 || { echo "gh 로그인 필요: gh auth login"; exit 1; }
  mkdir -p "$AO_HOME" "$HOME/Library/LaunchAgents" "$HOME/.hub-runner/mem-log"
  local base="$AO_HOME/relay" ch="$AO_HOME/channel"
  [[ -d "$base/.git" ]] || git "${CRED[@]}" clone -q "$GH_ORG/curiocity-relay.git" "$base"
  git -C "$base" config credential.helper "!$(command -v gh) auth git-credential"
  git -C "$base" fetch -q origin main && git -C "$base" reset -q --hard origin/main
  [[ -f "$base/scripts/sim-always-on.sh" ]] || { echo "main 에 sim-always-on.sh 없음 — PR 머지 후 다시"; exit 1; }
  # 말풍선 채널: https + repo-local 작성자 (launchd env 의 GIT_AUTHOR_* 와 이중 안전망)
  [[ -d "$ch/.git" ]] || git "${CRED[@]}" clone -q "$GH_ORG/curiocity-sim-channel.git" "$ch"
  git -C "$ch" config credential.helper "!$(command -v gh) auth git-credential"
  git -C "$ch" config user.name sim-air-bot
  git -C "$ch" config user.email sim-air-bot@curiocity.local
  local nodedir pgdir; nodedir=$(dirname "$(command -v node)"); pgdir=$(dirname "$(command -v pg_isready || echo /opt/homebrew/opt/postgresql@16/bin/pg_isready)")
  for label in com.curiocity.sim-always-on com.curiocity.mem-log; do
    local plist="$HOME/Library/LaunchAgents/$label.plist"
    sed -e "s#__HOME__#$HOME#g" -e "s#__NODE_DIR__#$nodedir#g" -e "s#__PG_DIR__#$pgdir#g" \
      "$base/scripts/launchd/$label.plist" > "$plist"
    plutil -lint "$plist" >/dev/null || { echo "plist 오류: $plist"; exit 1; }
    launchctl bootout "gui/$(id -u)/$label" 2>/dev/null || true
    launchctl bootstrap "gui/$(id -u)" "$plist"
    echo "설치: $label"
  done
  echo "로그: $STATE_DIR/ao.log · mem-log: ~/.hub-runner/mem-log/"
  echo "다음: 첫 기동(약 1~2분) 뒤 --status · tailscale 은 기동 성공 시 자동 설정(실패 시 클릭 안내가 로그에 남음)"
}

uninstall() {
  for label in com.curiocity.sim-always-on com.curiocity.mem-log; do
    launchctl bootout "gui/$(id -u)/$label" 2>/dev/null || true
    rm -f "$HOME/Library/LaunchAgents/$label.plist"
  done
  echo "launchd 2종 제거 (clone·state 는 남김) · tailscale serve 해제: tailscale serve --https=443 off"
}

case "${1:---status}" in
  --daemon) daemon ;;
  --once) with_lock tick 0 ;;
  --deploy-now) with_lock tick 1 ;;
  --status) status ;;
  --stop) with_lock stop_all ;;
  --serve-setup)
    s=$(json_get "$(read_state)" live.slot)
    [[ -z "$s" ]] && { echo "live 슬롯 없음 — 먼저 기동"; exit 1; }
    serve_point "$(slot_sim "$s")" ;;
  --install) install ;;
  --uninstall) uninstall ;;
  *) sed -n '2,24p' "$0"; exit 2 ;;
esac
