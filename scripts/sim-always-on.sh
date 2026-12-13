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
#   (켜기·끄기·자동 종료 = scripts/ds.sh on|off|status · M1-1213-M · 꺼져 있는 동안 --daemon/--once/--deploy-now 는 아무것도 띄우지 않음)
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
#   SIM_AO_TAILSCALE=off  SIM_AO_TS_BIN  SIM_AO_HEALTH_TIMEOUT  SIM_AO_INTERVAL  SIM_AO_URL
#   SIM_AO_STOP_WAIT(슬롯 정지 시 리더 대기 초 · 기본 120)  SIM_AO_NO_PATH_AUGMENT=1(PATH 보강 생략 · 테스트)

set -uo pipefail

# M2-1212-E: 경로 자립 — ssh 비대화형(PATH 최소)·launchd 어디서 불려도 같은 도구를 찾는다.
#   state·로그 등 어떤 것도 쓰기 전에(mkdir 포함) node · git · tailscale 존재를 확인하고, 없으면 한 줄 오류로 exit 3.
#   (2026-12-12 사고: PATH 에 node 없이 불려 state.json 이 1바이트로 덮어써짐)
#   SIM_AO_NO_PATH_AUGMENT=1 = 테스트 전용(보강 생략 → PATH 없음 상황 재현)
if [[ "${SIM_AO_NO_PATH_AUGMENT:-}" != 1 ]]; then
  _nvm_bin=$(ls -d "$HOME"/.nvm/versions/node/*/bin 2>/dev/null | sort -V | tail -1)
  PATH="/opt/homebrew/bin:/opt/homebrew/sbin:/usr/local/bin:$HOME/.local/bin:$HOME/.bun/bin${_nvm_bin:+:$_nvm_bin}:/Applications/Tailscale.app/Contents/MacOS:${PATH:-/usr/bin:/bin}:/usr/sbin:/sbin"   # /usr/sbin = sysctl · lsof (M0-1213-W: 텔레그램 세션 PATH 에 없음)
  export PATH; unset _nvm_bin
fi
_ts_found="${SIM_AO_TS_BIN:-$(command -v tailscale 2>/dev/null || command -v Tailscale 2>/dev/null || true)}"
_missing=()
command -v node >/dev/null 2>&1 || _missing+=(node)
command -v git  >/dev/null 2>&1 || _missing+=(git)
if [[ "${SIM_AO_TAILSCALE:-on}" != off ]] && ! [[ -n "$_ts_found" && -x "$_ts_found" ]]; then _missing+=(tailscale); fi
if (( ${#_missing[@]} )); then
  echo "✗ sim-always-on: 필수 도구 없음 (${_missing[*]}) · PATH=$PATH — 아무것도 쓰지 않고 종료(exit 3)" >&2
  exit 3
fi
unset _missing

# 재빌드 근거 경로(M2-1212-E): relay 쪽 key 는 이 경로를 바꾼 마지막 커밋일 때만 갱신된다.
# queue/ · status/ · ledger/ · m*/ 리포트 같은 오케·러너 커밋은 여기 없으므로 재빌드를 부르지 않는다.
RELAY_SIM_PATHS=(sim seed 'scripts/sim-*' scripts/launchd/com.curiocity.sim-always-on.plist scripts/port-map.txt)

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
# M2-1211-G R3: 캐시 미스 기준. MBP 실측(~/.hub-runner/sim-build/p8095-fork.json 2026-12-11) 빌드 pos 24s + cd 13s
# (node_modules 있음). Air(M1 8GB)·node_modules 최초 설치(npm ci · pnpm install)는 수 분 → 여유 포함 빌드 ≤ 600s
# + storeport READY 상한 240s + serve 기동 ≈ 900s.
HEALTH_TIMEOUT="${SIM_AO_HEALTH_TIMEOUT:-900}"
STOP_WAIT="${SIM_AO_STOP_WAIT:-120}"
INTERVAL="${SIM_AO_INTERVAL:-600}"
TS_MODE="${SIM_AO_TAILSCALE:-on}"
TS_BIN="${SIM_AO_TS_BIN:-${_ts_found:-/opt/homebrew/bin/tailscale}}"
URL="${SIM_AO_URL:-https://air-m1.taild09147.ts.net/}"
GH_ORG="https://github.com/CuriocityDevAi"
CRED=(-c credential.helper= -c "credential.helper=!$(command -v gh || echo /opt/homebrew/bin/gh) auth git-credential")

mkdir -p "$STATE_DIR/pids" "$LOG_DIR"
ts() { date -u +%FT%TZ; }
log() { echo "[$(ts)] $*"; }

slot_sp()  { [[ "$1" == A ]] && echo "$A_SP"  || echo "$B_SP"; }
slot_sim() { [[ "$1" == A ]] && echo "$A_SIM" || echo "$B_SIM"; }
ports_json() { echo "{\"A\":{\"sp\":$A_SP,\"sim\":$A_SIM},\"B\":{\"sp\":$B_SP,\"sim\":$B_SIM}}"; }
# M2-1212-E: state.json 보호.
#   쓰기 = 임시 파일 → JSON(객체) 검증 → rename. 빈 값·잘못된 JSON 은 절대 쓰지 않는다. 성공본은 state.json.good 에 보관.
#   읽기 = 손상(빈 파일 · 파싱 실패)이면 .good 으로 자동 복원 + 로그 1줄. .good 도 없으면 {} (디스크는 건드리지 않음).
json_ok() { [[ -n "$1" ]] && node -e 'const o=JSON.parse(process.argv[1]);if(o===null||typeof o!=="object"||Array.isArray(o))process.exit(1)' "$1" 2>/dev/null; }
read_state() {
  local cur; cur=$(cat "$STATE" 2>/dev/null) || cur=""
  if [[ -z "$cur" && ! -e "$STATE" && ! -e "$STATE.good" ]]; then echo '{}'; return; fi   # 최초 실행
  if json_ok "$cur"; then printf '%s\n' "$cur"; return; fi
  local good; good=$(cat "$STATE.good" 2>/dev/null) || good=""
  if json_ok "$good"; then
    local tmp="$STATE.tmp.$$"
    printf '%s\n' "$good" > "$tmp" && mv "$tmp" "$STATE"
    log "⚠ state.json 손상(${#cur}바이트) → state.json.good 으로 복원" >&2
    printf '%s\n' "$good"; return
  fi
  log "⚠ state.json 손상(${#cur}바이트) · .good 없음 → 빈 상태로 판단(파일은 그대로 둠)" >&2
  echo '{}'
}
write_state() {
  if ! json_ok "$1"; then log "✗ state 쓰기 거부 — 빈 값/잘못된 JSON (기존 state.json 유지)" >&2; return 1; fi
  local tmp="$STATE.tmp.$$"
  printf '%s\n' "$1" > "$tmp" && json_ok "$(cat "$tmp")" && mv "$tmp" "$STATE" || { rm -f "$tmp"; return 1; }
  cp -f "$STATE" "$STATE.good.tmp.$$" 2>/dev/null && mv "$STATE.good.tmp.$$" "$STATE.good"
}
json_get() { node -e 'let o=JSON.parse(process.argv[1]);for(const k of process.argv[2].split(".")){o=o?.[k]}process.stdout.write(o==null?"":String(o))' "$1" "$2"; }
json_raw() { node -e 'let o=JSON.parse(process.argv[1]);for(const k of process.argv[2].split(".")){o=o?.[k]}process.stdout.write(o==null?"":JSON.stringify(o))' "$1" "$2"; }
json_set() { # json key value-json (빈 값 = 키 삭제)
  node -e 'const o=JSON.parse(process.argv[1]);const k=process.argv[2],v=process.argv[3];if(v==="")delete o[k];else o[k]=JSON.parse(v);process.stdout.write(JSON.stringify(o))' "$1" "$2" "$3"; }

# ── 사실 수집 ────────────────────────────────────────────────────────────────
# M2-1212-E: relay 의 재빌드 기준 sha = RELAY_SIM_PATHS 를 바꾼 마지막 커밋.
#   clone 이 없거나 fetch·log 가 실패하거나 해당 경로 커밋이 하나도 없으면 head 그대로(기존 동작).
relay_build_sha() { # head_sha → sha
  local head="$1" base="${SIM_AO_RELAY_BASE:-$AO_HOME/relay}" rel=""
  if [[ -n "$head" && -d "$base/.git" ]]; then
    git -C "$base" cat-file -e "${head}^{commit}" 2>/dev/null || git -C "$base" "${CRED[@]}" fetch -q origin main >/dev/null 2>&1
    rel=$(git -C "$base" log -1 --format=%H "$head" -- "${RELAY_SIM_PATHS[@]}" 2>/dev/null)
  fi
  echo "${rel:-$head}"
}
remote_shas() {
  if [[ -n "${SIM_AO_REMOTE_JSON:-}" ]]; then
    local j="$SIM_AO_REMOTE_JSON" rh
    rh=$(json_get "$j" relay 2>/dev/null)
    [[ -n "$rh" && -n "${SIM_AO_RELAY_BASE:-}" ]] && j=$(json_set "$j" relay "\"$(relay_build_sha "$rh")\"")
    echo "$j"; return
  fi
  local r s f
  r=$(run_timeout 20 git "${CRED[@]}" ls-remote "$GH_ORG/curiocity-relay.git" refs/heads/main 2>/dev/null | cut -f1)
  s=$(run_timeout 20 git "${CRED[@]}" ls-remote "$GH_ORG/storeport.git" refs/heads/main 2>/dev/null | cut -f1)
  f=$(run_timeout 20 git "${CRED[@]}" ls-remote "$GH_ORG/agilo-medusa-pos-fork.git" refs/heads/master 2>/dev/null | cut -f1)
  [[ -n "$r" ]] && r=$(relay_build_sha "$r")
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
boot_time() { sysctl -n kern.boottime 2>/dev/null | sed -E 's/.*sec = ([0-9]+).*/\1/'; }
group_alive() { pgrep -g "$1" >/dev/null 2>&1; }
# M2-1211-G B3: 슬롯은 자체 프로세스 그룹(pgid = 리더 pid)으로 뜬다.
#   1) 리더에 TERM → 슬롯 trap 이 serve·storeport(DB drop·worktree 제거) 를 순서대로 정리 (최대 STOP_WAIT 초)
#   2) 그룹에 남은 것(빌드 node · expo · medusa 고아) TERM → 5초 → KILL
# pid 재사용 대비: 리더 시작 시각(lstart)이 같거나, 같은 부팅(kern.boottime) 안에서 그룹이 살아 있을 때만.
slot_stop() {
  # $2 = keep-db (ds off): 시험 DB 를 남기고 프로세스만 내린다 — ds-lib.sh ds_detach_boot
  local slot="$1" mode="${2:-}" pidf="$STATE_DIR/pids/$1.pid" pid="" started="" boot="" sp
  sp=$(slot_sp "$slot"); DS_WT=""
  [[ -f "$pidf" ]] && read -r pid started boot < "$pidf"
  if [[ -n "$pid" ]]; then
    local leader=false grp=false
    [[ "$(proc_start "$pid")" == "$started" ]] && leader=true
    [[ "$boot" == "$(boot_time)" ]] && group_alive "$pid" && grp=true
    if [[ "$leader" == true || "$grp" == true ]]; then
      log "슬롯 $slot 정지 pid=$pid (그룹)${mode:+ · $mode}"
      [[ "$mode" == keep-db ]] && ds_detach_boot "$pid" "$sp"
      if [[ "$leader" == true ]]; then
        kill -TERM "$pid" 2>/dev/null
        local i=0
        while (( i < STOP_WAIT )) && kill -0 "$pid" 2>/dev/null; do sleep 1; i=$((i + 1)); done
      fi
      if group_alive "$pid"; then
        kill -TERM -- "-$pid" 2>/dev/null
        for _ in 1 2 3 4 5; do group_alive "$pid" || break; sleep 1; done
        kill -KILL -- "-$pid" 2>/dev/null || true
        for _ in 1 2 3; do group_alive "$pid" || break; sleep 1; done
      fi
      group_alive "$pid" && log "⚠ 슬롯 $slot 그룹 $pid 잔존: $(pgrep -g "$pid" | tr '\n' ' ')"
      if [[ "$mode" == keep-db && -n "$DS_WT" ]]; then
        git -C "$HOME/projects/storeport" worktree remove --force "$DS_WT" 2>/dev/null
        rm -f "$HOME/.hub-runner/sim-boot/p$sp-admin.json" "$HOME/.hub-runner/sim-boot/p$sp-bootstrap.json"
      fi
    fi
  fi
  rm -f "$pidf"
}

slot_checkout() { # slot relay_sha → echo relay dir
  local slot="$1" sha="$2"
  if [[ -n "${SIM_AO_RELAY_DIR:-}" ]]; then echo "$SIM_AO_RELAY_DIR"; return 0; fi
  local base="$AO_HOME/relay" wt="$AO_HOME/slots/$slot"
  # M2-1212-A N1: fetch 가 실패해도(인터넷 끊김) 필요한 sha 가 로컬에 이미 있으면 그대로 진행
  if ! git -C "$base" "${CRED[@]}" fetch -q origin main >&2; then
    git -C "$base" cat-file -e "${sha}^{commit}" 2>/dev/null || return 1
    log "⚠ relay fetch 실패 — 로컬에 있는 ${sha:0:7} 로 진행" >&2
  fi
  if [[ -e "$wt/.git" ]]; then
    git -C "$wt" checkout -q --detach "$sha" >&2 || return 1
  else
    mkdir -p "$AO_HOME/slots"
    git -C "$base" worktree prune >&2
    git -C "$base" worktree add -q --detach "$wt" "$sha" >&2 || return 1
  fi
  echo "$wt"
}

slot_start() { # slot relay_sha storeport_sha fork_sha → 0 if healthy within timeout · 2 = 도중에 ds off
  local slot="$1" sha="$2" sp_sha="${3:-}" fork_sha="${4:-}" relay sp sim slog
  sp=$(slot_sp "$slot"); sim=$(slot_sim "$slot")
  slog="$LOG_DIR/slot-$slot-$(date +%Y%m%d-%H%M%S).log"
  echo "$slog" > "$STATE_DIR/last-slot-log"
  relay=$(slot_checkout "$slot" "$sha") || { log "✗ 슬롯 $slot relay checkout 실패 ($sha)"; return 1; }
  log "슬롯 $slot 기동 relay=${sha:0:7} storeport=${sp_sha:0:7} fork=${fork_sha:0:7} sp=$sp sim=$sim log=$slog"
  local pins=()
  [[ -n "$sp_sha" ]] && pins+=(--storeport-sha "$sp_sha")
  [[ -n "$fork_sha" ]] && pins+=(--fork-sha "$fork_sha")
  # B1: 실행 비트에 기대지 않고 /bin/bash 로 호출 · B3: set -m → 자체 프로세스 그룹(pgid=pid)
  set -m
  nohup /bin/bash "$SLOT_CMD" --relay "$relay" --sp-port "$sp" --sim-port "$sim" \
    --out "$AO_HOME/out/$slot" --inbox "$INBOX" ${pins[@]+"${pins[@]}"} > "$slog" 2>&1 &
  local pid=$! waited=0
  set +m
  echo "$pid $(proc_start "$pid") $(boot_time)" > "$STATE_DIR/pids/$slot.pid"
  while (( waited < HEALTH_TIMEOUT )); do
    kill -0 "$pid" 2>/dev/null || { log "✗ 슬롯 $slot 프로세스 종료됨"; tail -5 "$slog"; return 1; }
    ds_is_off && { log "슬롯 $slot 기동 중단 — 끄기 요청"; return 2; }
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
  # 감시자 출력은 버린다 — $() 파이프를 sleep 이 붙잡아 호출이 sec 초 지연되던 문제(R5) 방지
  ( sleep "$sec"; kill "$p" 2>/dev/null ) >/dev/null 2>&1 & local w=$!
  wait "$p"; local rc=$?
  kill "$w" 2>/dev/null; return $rc
}
serve_point() { # sim_port [strict]
  # M2-1211-G B4: strict(deploy) 에서는 tailscale status/serve 실패 = 실패(1) → 호출자가 이전 슬롯 유지.
  #   인증서 꺼짐(CertDomains 비어 있음)은 serve 가 한 번도 설정된 적 없을 때만 통과(슬롯만 가동),
  #   한 번이라도 설정됐었다면(state.serve) 일시 오류로 보고 실패 처리.
  local port="$1" strict="${2:-0}"
  [[ "$TS_MODE" == off ]] && { log "tailscale serve 생략(SIM_AO_TAILSCALE=off) → :$port"; return 0; }
  local out rc certs sj
  sj=$(run_timeout 15 "$TS_BIN" status --json 2>/dev/null); rc=$?
  certs=$(printf '%s' "$sj" | node -e 'try{const j=JSON.parse(require("fs").readFileSync(0,"utf8"));process.stdout.write("ok:"+(j.CertDomains||[]).join(","))}catch{}')
  if (( rc != 0 )) || [[ "$certs" != ok:* ]]; then
    log "✗ tailscale status 실패(rc=$rc) — serve 상태 확인 불가"
    (( strict )) && return 1
    return 0
  fi
  certs="${certs#ok:}"
  if [[ -z "$certs" ]]; then
    log "✗ Tailscale HTTPS 인증서 꺼짐(CertDomains 비어 있음) — serve 생략 (켠 뒤 --serve-setup)"
    serve_hint ""
    if (( strict )) && [[ -n "$(json_get "$(read_state)" serve.port)" ]]; then
      log "✗ 이전에 serve 가 설정돼 있었음 → 배포 실패 처리(이전 슬롯 유지)"; return 1
    fi
    return 0
  fi
  out=$(run_timeout 20 "$TS_BIN" serve --bg --https=443 "http://127.0.0.1:$port" 2>&1); rc=$?
  echo "$out" | sed 's/^/  ts| /'
  if (( rc != 0 )) || echo "$out" | grep -qiE "not enabled|login.tailscale.com|HTTPS.*(disabled|enable)"; then
    log "✗ tailscale serve 실패 — HTTPS 인증서가 꺼져 있을 수 있음"
    serve_hint "$out"
    return 1
  fi
  local sv cur; sv=$(printf '{"port":%s,"at":"%s"}' "$port" "$(ts)"); cur=$(read_state)
  write_state "$(json_set "$cur" serve "$sv")"
  log "tailscale serve https:443 → 127.0.0.1:$port"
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
build_facts() { # force(0|1) [state] → facts JSON (stdout)
  local force="${1:-0}" state="${2:-}" live_slot alive=false remote rs
  [[ -z "$state" ]] && state=$(read_state)
  live_slot=$(json_get "$state" live.slot)
  [[ -n "$live_slot" ]] && slot_healthy "$live_slot" && alive=true
  remote=$(remote_shas)
  rs=$(cat "$RUNNER_STATE" 2>/dev/null || echo null)
  node -e 'JSON.parse(process.argv[1])' "$rs" 2>/dev/null || rs=null
  node -e '
    const [state, remote, alive, rs, lr, mem, force] = process.argv.slice(1);
    process.stdout.write(JSON.stringify({ state: JSON.parse(state), remote: JSON.parse(remote),
      liveAlive: alive === "true", runnerState: JSON.parse(rs), lastRequestMs: lr === "null" ? null : Number(lr),
      memFreePct: mem === "" ? null : Number(mem), nowMs: Date.now(), force: force === "1" }));
  ' "$state" "$remote" "$alive" "$rs" "$(last_request_ms)" "$(mem_free_pct)" "$force"
}

tick() { # force(0|1)
  local force="${1:-0}" state live_slot facts dec action slot key reason
  state=$(read_state)
  live_slot=$(json_get "$state" live.slot)
  facts=$(build_facts "$force" "$state")
  dec=$(node "$DECIDE" decide "$facts")
  action=$(json_get "$dec" action); slot=$(json_get "$dec" target_slot)
  key=$(json_get "$dec" target_key); reason=$(json_get "$dec" reason)
  # B2: live 헬스 연속 실패 횟수 저장 (0 이면 삭제)
  local streak; streak=$(json_get "$dec" down_streak)
  if [[ -n "$streak" && "$streak" != 0 ]]; then state=$(json_set "$state" live_down_streak "$streak")
  else state=$(json_set "$state" live_down_streak ""); fi
  write_state "$state"

  case "$action" in
    none) [[ "$reason" != up-to-date ]] && log "변경 없음 ($reason)"
          state=$(json_set "$state" last_hold ""); write_state "$state"; return 0 ;;
    hold) log "보류: $reason (대상 $key)"
          state=$(json_set "$state" last_hold "{\"at\":\"$(ts)\",\"reason\":\"$reason\",\"key\":\"$key\"}")
          write_state "$state"; return 0 ;;
  esac

  # deploy · recover — B2: decide 가 고른 target_remote(복구 = 마지막 성공 3개 sha) 로 고정 기동
  local tremote; tremote=$(json_raw "$dec" target_remote)
  [[ -z "$tremote" ]] && tremote='{}'
  local relay_sha sp_sha fork_sha
  relay_sha=$(json_get "$tremote" relay); sp_sha=$(json_get "$tremote" storeport); fork_sha=$(json_get "$tremote" fork)
  [[ -z "$relay_sha" ]] && relay_sha=$(git -C "${SIM_AO_RELAY_DIR:-$AO_HOME/relay}" rev-parse HEAD 2>/dev/null)
  log "$action → 슬롯 $slot · $key ($reason)"
  slot_stop "$slot"   # recover = 같은 슬롯 잔재 정리 · deploy = 대기 슬롯 잔재 정리
  local healthy=false strict=0
  [[ "$action" == deploy ]] && strict=1
  local rc=0
  slot_start "$slot" "$relay_sha" "$sp_sha" "$fork_sha" || rc=$?
  (( rc == 2 )) && { slot_stop "$slot" keep-db; return 0; }   # ds off 로 멈춘 것은 실패로 적지 않는다
  (( rc == 0 )) && healthy=true
  if [[ "$healthy" == true ]]; then
    if ! serve_point "$(slot_sim "$slot")" "$strict"; then
      [[ "$action" == deploy ]] && { log "serve 전환 실패 → 새 슬롯 내리고 이전 유지"; slot_stop "$slot"; healthy=false; }
    fi
  else
    slot_stop "$slot"
  fi
  local new
  state=$(read_state)   # serve_point 가 state.serve 를 갱신했을 수 있음
  new=$(node "$DECIDE" commit "{\"state\":$state,\"action\":\"$action\",\"slot\":\"$slot\",\"key\":\"$key\",\"remote\":$tremote,\"healthy\":$healthy,\"nowIso\":\"$(ts)\",\"log\":\"$(cat "$STATE_DIR/last-slot-log" 2>/dev/null)\"}")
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

lock_take() { # lock_dir pid → 0 잡음 · 1 살아 있는 주인이 있음
  # "주인 확인 → 버려진 잠금 치우기 → 새로 잡기" 를 flock 안에서 한 번에 (따로 하면 동시에 온 둘이 함께 들어간다)
  /usr/bin/perl -e '
    use Fcntl ":flock"; my ($d, $me) = @ARGV;
    open(my $g, ">>", "$d.guard") or exit 2; flock($g, LOCK_EX) or exit 2;
    if (-d $d) {
      my $p = ""; if (open(my $f, "<", "$d/pid")) { $p = <$f> // ""; $p =~ s/\D//g; }
      exit 1 if $p ne "" && kill(0, $p);
      unlink "$d/pid"; rmdir $d;
    }
    mkdir $d or exit 2; open(my $o, ">", "$d/pid") or exit 2; print $o "$me\n"; close $o; exit 0;' "$1" "$2"
}
with_lock() { # 실제로 돌렸으면 LOCK_RAN=1 (다른 tick 이 잡고 있으면 건너뛰고 0)
  local lock="$STATE_DIR/tick.lock" me
  LOCK_RAN=0
  me=$(exec sh -c 'echo $PPID')   # $$ 가 아니라 실제로 도는 (서브)셸 — ds.sh 가 먼저 끝나도 잠금이 유효
  lock_take "$lock" "$me" || { log "다른 tick 진행 중(pid $(cat "$lock/pid" 2>/dev/null)) — 건너뜀"; return 0; }
  "$@"; local rc=$?
  LOCK_RAN=1
  mv "$lock" "$lock.done.$me" && rm -rf "$lock.done.$me"   # 한 번에 사라지게(반쯤 지워진 잠금을 남이 보지 않도록)
  return $rc
}

source "$HERE/ds-lib.sh"   # ds on/off · 1시간 자동 종료 (M1-1213-M)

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
  ds_init
  local last_check=0
  while true; do
    local now live_slot; now=$(date +%s)
    ds_pending && with_lock ds_apply
    ds_idle_check
    ds_read; live_slot=$(ds_live_slot)
    if [[ "$DS_WANT" == off ]]; then   # 꺼져 있는 동안: 재배포·복구 없음 · 컨트롤러 자기 갱신만
      if (( now - last_check >= INTERVAL )); then last_check=$now; self_update_exec; fi
    elif (( now - last_check >= INTERVAL )) || ! slot_healthy "$live_slot"; then
      with_lock tick 0
      last_check=$now
      self_update_exec
    fi
    ds_sleep 60
  done
}

# R7: 채널 clone 에 push 못 한 커밋이 쌓였으면(충돌 등) --status 에 경고 · 로그만(텔레그램 경보는 범위 밖)
channel_ahead() {
  local ch="${SIM_CHANNEL_DIR:-$AO_HOME/channel}"
  [[ -d "$ch/.git" ]] || { echo 0; return; }
  git -C "$ch" rev-list --count '@{u}..HEAD' 2>/dev/null || git -C "$ch" rev-list --count origin/main..HEAD 2>/dev/null || echo 0
}
status() {
  local ahead; ahead=$(channel_ahead)
  (( ahead > 0 )) && log "⚠ 채널 미전송 커밋 ${ahead}건 (${SIM_CHANNEL_DIR:-$AO_HOME/channel}) — push 충돌 적체 가능 · git -C <clone> status 확인" >&2
  # M2-1212-E: "다음 재빌드 대상 커밋 · 이유" — decide 를 읽기 전용으로 돌려 얻는다(state 는 쓰지 않음).
  local st facts dec next="{}"
  st=$(read_state)
  if facts=$(build_facts 0 "$st" 2>/dev/null) && dec=$(node "$DECIDE" decide "$facts" 2>/dev/null); then
    next=$(node -e 'const d=JSON.parse(process.argv[1]);const f=JSON.parse(process.argv[2]);process.stdout.write(JSON.stringify({action:d.action,reason:d.reason,key:d.target_key,relay:f.remote&&f.remote.relay}))' "$dec" "$facts" 2>/dev/null || echo "{}")
  fi
  node "$DECIDE" status "{\"state\":$st,\"ports\":$(ports_json),\"channelAhead\":${ahead:-0},\"next\":$next}" "$URL"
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
  echo "설계심은 꺼진 채 시작 — 켜기: bash $base/scripts/ds.sh on"
  echo "다음: 켠 뒤 --status · tailscale 은 기동 성공 시 자동 설정(실패 시 클릭 안내가 로그에 남음)"
}

uninstall() {
  for label in com.curiocity.sim-always-on com.curiocity.mem-log; do
    launchctl bootout "gui/$(id -u)/$label" 2>/dev/null || true
    rm -f "$HOME/Library/LaunchAgents/$label.plist"
  done
  echo "launchd 2종 제거 (clone·state 는 남김) · tailscale serve 해제: tailscale serve --https=443 off"
}

[[ "${SIM_AO_SOURCE_ONLY:-}" == 1 ]] && return 0   # 테스트 전용: 함수만 source

case "${1:---status}" in
  --daemon) daemon ;;
  --once|--deploy-now)
    ds_is_off && { echo "설계심이 꺼져 있음(ds off) — 띄우지 않음 · 켜기: scripts/ds.sh on"; exit 0; }
    with_lock tick "$([[ "$1" == --deploy-now ]] && echo 1 || echo 0)" ;;
  --status) status ;;
  --stop) with_lock stop_all ;;
  --serve-setup)
    s=$(json_get "$(read_state)" live.slot)
    [[ -z "$s" ]] && { echo "live 슬롯 없음 — 먼저 기동"; exit 1; }
    serve_point "$(slot_sim "$s")" ;;
  --install) install ;;
  --uninstall) uninstall ;;
  *) sed -n '2,25p' "$0"; exit 2 ;;
esac
