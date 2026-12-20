#!/usr/bin/env bash
# Wing 시작 명령 (M2-1219-AF · 계획서 wing-careagent-in-sim-plan-20261220.md 4절 일감 2)
#
# 쉬운 말: 빈 DB 와 지어낸 매장 2곳 · 상품 6개로 시험용 commerce-core 를 띄우고, 가짜 결제사를 끼우고,
#          Wing 을 열어 둔 채(WING_OPEN=true) 띄운다. 끄면 프로세스 · 포트 · DB · 임시 폴더가 남지 않는다.
#
# 사용법
#   bash sim/apps/wing/boot.sh [--port 8386] [--wing-port 8387] [--pg-port 8388] [--front-port 8385] [--ref origin/main]
#   bash sim/apps/wing/boot.sh --check-only   띄우지 않고 띄울 수 있는지만 본다
#   bash sim/apps/wing/boot.sh --clean        지난번에 죽으며 남긴 것만 치운다 (돌고 있는 것은 건드리지 않는다)
#
# 다 뜨면 한 줄: READY <port> <sha7>   그 뒤로 계속 떠 있다가 SIGTERM · SIGINT 를 받으면 다 치우고 끝난다.
# 종료 코드: 0 정상 · 2 인자 · 3 이미 떠 있음/포트 사용 중 · 4 메모리 모자람 · 5 MEROS 설계심이 켜져 있음 · 6 도구/커밋 없음 · 1 띄우다 실패
#
# storeport 는 읽기만 한다: 커밋을 꺼내(git archive) 따로 둔 폴더에서 굽고 띄운다.
# 바깥 값은 물려받지 않는다(env -i) — 진짜 결제 · 메시지 · 저장소 열쇠가 섞일 길이 없다.

set -uo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

PORT=8386; WING_PORT=8387; PG_PORT=8388; FRONT_PORT=8385; REF=origin/main; MODE=boot
while [[ $# -gt 0 ]]; do
  case "$1" in
    --port) PORT="${2:-}"; shift 2 || exit 2 ;;
    --wing-port) WING_PORT="${2:-}"; shift 2 || exit 2 ;;
    --pg-port) PG_PORT="${2:-}"; shift 2 || exit 2 ;;
    --front-port) FRONT_PORT="${2:-}"; shift 2 || exit 2 ;;
    --ref) REF="${2:-}"; shift 2 || exit 2 ;;
    --check-only) MODE=check; shift ;;
    --clean) MODE=clean; shift ;;
    -h|--help) sed -n '2,18p' "$0"; exit 0 ;;
    *) echo "✗ 모르는 인자: $1" >&2; exit 2 ;;
  esac
done

STOREPORT="${SIM_WING_STOREPORT:-$HOME/projects/storeport}"
RUN="${SIM_WING_RUN_DIR:-$HOME/.hub-runner/sim-boot/wing}"          # 한 번 도는 동안만. 끄면 사라진다
CACHE="${SIM_WING_CACHE_DIR:-$HOME/.hub-runner/sim-build/wing-boot}" # 구운 결과. 마지막 커밋 하나만 남긴다
SIDECAR="${SIM_WING_SIDECAR:-$HOME/.hub-runner/sim-boot/wing-p$PORT.json}" # 앞단 · 은행 칸이 읽는 시작 기록. 끄면 사라진다
NEED_MB="${SIM_WING_NEED_MB:-2500}"
PG_BIN="${SIM_WING_PG_BIN:-/opt/homebrew/opt/postgresql@16/bin}"
[[ -x "$PG_BIN/initdb" ]] || PG_BIN="$(dirname "$(command -v initdb 2>/dev/null || echo /없음/initdb)")"
# 상시 설계심과 그 백엔드 자리 (docs/ports.md)
read -r -a MEROS_PORTS <<< "${SIM_WING_MEROS_PORTS:-8093 8094 8095 8096 8097 8098}"
# 지어낸 값. 이 DB 안에서만 쓴다.
PK=pk_sim_wing_made_up_local_only_0000000000000000000000000000000000
ADMIN_EMAIL=wing-sim@example.com; ADMIN_PASSWORD=wing-sim-local; HOOK_TOKEN=wing-sim-webhook

T0=$(date +%s)
say() { echo "▶ [$(( $(date +%s) - T0 ))초] $*"; }
listening() { lsof -nP -ti ":$1" -sTCP:LISTEN 2>/dev/null; }
born() { ps -o lstart= -p "$1" 2>/dev/null | tr -s ' ' | sed 's/ *$//'; }

# ─── 치우기 ──────────────────────────────────────────────────────────────────
tree() { local k; for k in $(pgrep -P "$1" 2>/dev/null); do tree "$k"; done; echo "$1"; }
# pids 한 줄 = "번호|태어난 때". 번호가 남에게 다시 쓰였으면 태어난 때가 달라 건드리지 않는다.
sweep() {
  local pid when all=() p i
  if [[ -f "$RUN/pids" ]]; then
    while IFS='|' read -r pid when; do
      [[ -n "$pid" && -n "$when" && "$(born "$pid")" == "$when" ]] || continue
      for p in $(tree "$pid"); do all+=("$p"); done
    done < "$RUN/pids"
  fi
  if [[ ${#all[@]} -gt 0 ]]; then
    kill -TERM "${all[@]}" 2>/dev/null
    for i in $(seq 1 40); do kill -0 "${all[@]}" 2>/dev/null || break; sleep 0.2; done
    for p in "${all[@]}"; do kill -KILL "$p" 2>/dev/null; done
  fi
  # Postgres 는 자기 폴더의 번호로 한 번 더 확인하고 내린다.
  [[ -f "$RUN/sidecar" ]] && rm -f "$(cat "$RUN/sidecar")"
  if [[ -f "$RUN/pg/postmaster.pid" ]]; then "$PG_BIN/pg_ctl" -D "$RUN/pg" -m immediate -w stop >/dev/null 2>&1; fi
  rm -rf "$RUN"
}
owner_alive() {
  local pid when
  [[ -f "$RUN/owner" ]] || return 1
  IFS='|' read -r pid when < "$RUN/owner"
  [[ -n "$pid" && -n "$when" && "$(born "$pid")" == "$when" ]]
}

for v in "$PORT" "$WING_PORT" "$PG_PORT" "$FRONT_PORT"; do
  [[ "$v" =~ ^[0-9]{4,5}$ ]] && (( v <= 65535 )) || { echo "✗ 포트가 숫자가 아님: '$v'" >&2; exit 2; }
  for m in "${MEROS_PORTS[@]}"; do [[ "$v" != "$m" ]] || { echo "✗ $v 는 상시 설계심 자리라 쓰지 않는다" >&2; exit 2; }; done
done
[[ "$(printf '%s\n' "$PORT" "$WING_PORT" "$PG_PORT" "$FRONT_PORT" | sort -u | wc -l | tr -d ' ')" == 4 ]] || { echo "✗ 포트 넷이 서로 달라야 한다" >&2; exit 2; }
case "$RUN" in /|"$HOME"|"$HOME"/|"") echo "✗ 임시 폴더 자리가 이상함: '$RUN'" >&2; exit 2 ;; esac
# 이 명령이 만든 폴더가 아니면 지우지 않는다.
if [[ -d "$RUN" && ! -f "$RUN/owner" ]] && [[ -n "$(ls -A "$RUN")" ]]; then echo "✗ $RUN 은 이 명령이 만든 폴더가 아님 — 손대지 않는다" >&2; exit 3; fi

if owner_alive; then
  echo "✗ Wing 이 이미 떠 있음 (번호 $(cut -d'|' -f1 "$RUN/owner")) — 먼저 끈다" >&2; exit 3
fi
if [[ -d "$RUN" ]]; then say "지난번에 남은 것을 치운다: $RUN"; sweep; fi
[[ "$MODE" == clean ]] && { echo "치움 끝"; exit 0; }

# ─── 띄워도 되는지 ───────────────────────────────────────────────────────────
for m in "${MEROS_PORTS[@]}"; do
  [[ -z "$(listening "$m")" ]] || { echo "✗ MEROS 설계심이 켜져 있음 (포트 $m) — 메모리가 모자랄 수 있어 멈춘다. 그것을 끄고 다시 켠다" >&2; exit 5; }
done
for v in "$PORT" "$WING_PORT" "$PG_PORT"; do
  [[ -z "$(listening "$v")" ]] || { echo "✗ 포트 $v 를 다른 프로그램이 쓰고 있음 — 건드리지 않고 멈춘다" >&2; exit 3; }
done
free_mb() {
  if [[ -n "${SIM_WING_FREE_MB:-}" ]]; then echo "$SIM_WING_FREE_MB"; return; fi
  local pct; pct=$(memory_pressure 2>/dev/null | awk -F': ' '/free percentage/{gsub("%","",$2); print $2}')
  [[ -n "$pct" ]] && echo $(( $(sysctl -n hw.memsize) / 1048576 * pct / 100 ))
}
FREE="$(free_mb)"
[[ "$FREE" =~ ^[0-9]+$ ]] || { echo "✗ 남은 메모리를 읽지 못해 멈춘다" >&2; exit 4; }
(( FREE >= NEED_MB )) || { echo "✗ 메모리가 모자람: 남은 것 ${FREE}MB · 필요한 것 ${NEED_MB}MB — 다른 것을 끄고 다시 켠다" >&2; exit 4; }
[[ "$MODE" == check ]] && { echo "띄울 수 있음 · 남은 메모리 ${FREE}MB"; exit 0; }

for t in node pnpm git lsof; do command -v "$t" >/dev/null || { echo "✗ $t 가 없음" >&2; exit 6; }; done
[[ -x "$PG_BIN/initdb" ]] || { echo "✗ Postgres 16 이 없음 (brew install postgresql@16)" >&2; exit 6; }
git -C "$STOREPORT" fetch -q origin 2>/dev/null || say "storeport 새 커밋을 못 받아 옴 — 있는 것으로 한다"
SHA="$(git -C "$STOREPORT" rev-parse --verify -q "$REF^{commit}")" || { echo "✗ storeport 에 '$REF' 가 없음 ($STOREPORT)" >&2; exit 6; }
SHA7="${SHA:0:7}"

# ─── 여기서부터 남는 것이 생긴다 ─────────────────────────────────────────────
mkdir -p "$RUN/logs" && chmod 700 "$RUN"
echo "$$|$(born $$)" > "$RUN/owner"
echo "$SIDECAR" > "$RUN/sidecar"
CODE=1
finish() { trap '' INT TERM HUP; trap - EXIT; say "치우는 중"; sweep; echo "치움 끝 (종료 코드 $CODE)"; exit "$CODE"; }
trap finish EXIT
trap 'CODE=0; finish' INT TERM HUP

# 뒤에서 돌리고 번호를 적는다. 앞에서 돌리면 끄라는 신호가 그 일이 끝날 때까지 안 먹는다.
spawn() { # 로그이름 명령…
  local log="$RUN/logs/$1.log"; shift
  "$@" >"$log" 2>&1 </dev/null &
  LAST=$!; echo "$LAST|$(born "$LAST")" >> "$RUN/pids"
}
fail() { echo "✗ $1" >&2; [[ -z "${2:-}" ]] || tail -25 "$RUN/logs/$2.log" >&2; exit 1; }
step() { local name="$1"; shift; spawn "$name" "$@"; wait "$LAST" || fail "$name 실패" "$name"; }
wait_http() { # 이름 주소 초
  local i
  for i in $(seq 1 $(( $3 * 2 ))); do
    kill -0 "$LAST" 2>/dev/null || fail "$1 이 뜨다가 죽음" "$1"
    [[ "$(curl -s -o /dev/null -m 5 -w '%{http_code}' "$2")" == 200 ]] && return 0
    sleep 0.5
  done
  fail "$1 이 $3초 안에 안 뜸" "$1"
}
CLEAN=(env -i "PATH=$PATH" "HOME=$HOME" "TMPDIR=${TMPDIR:-/tmp}" LANG=en_US.UTF-8 NEXT_TELEMETRY_DISABLED=1 MEDUSA_DISABLE_TELEMETRY=1 CI=1 HUSKY=0)

# ─── storeport 꺼내기 · 굽기 (커밋마다 한 번) ────────────────────────────────
SRC="$CACHE/$SHA7"
mkdir -p "$CACHE"
# 커밋 이름(7글자) 폴더만 지운다.
for old in "$CACHE"/*; do [[ -d "$old" && "$old" != "$SRC" && "$(basename "$old")" =~ ^[0-9a-f]{7}$ ]] && rm -rf "$old"; done
if [[ ! -f "$SRC/.ready-core" ]]; then
  say "storeport $SHA7 꺼내기 · 설치 · commerce-core 굽기 (처음 보는 커밋)"
  rm -rf "$SRC"; mkdir -p "$SRC"
  step archive bash -c 'set -o pipefail; git -C "$1" archive "$2" | tar -x -C "$3"' _ "$STOREPORT" "$SHA" "$SRC"
  step install "${CLEAN[@]}" pnpm -C "$SRC" install --frozen-lockfile --prefer-offline --filter wing... --filter commerce-core...
  step core-build "${CLEAN[@]}" pnpm -C "$SRC/apps/commerce-core" run build
  touch "$SRC/.ready-core"
fi
CORE="$SRC/apps/commerce-core"; WING="$SRC/apps/wing"; MEDUSA="$CORE/node_modules/@medusajs/cli/cli.js"

# ─── 임시 DB ────────────────────────────────────────────────────────────────
say "임시 DB (포트 $PG_PORT)"
step initdb "$PG_BIN/initdb" -D "$RUN/pg" -U sim -A trust -E UTF8 --locale=C
spawn postgres "$PG_BIN/postgres" -D "$RUN/pg" -p "$PG_PORT" -h 127.0.0.1 -k '' -c shared_buffers=64MB -c max_connections=60 -c fsync=off
for i in $(seq 1 60); do "$PG_BIN/pg_isready" -q -h 127.0.0.1 -p "$PG_PORT" && break; sleep 0.25; done
step createdb "$PG_BIN/createdb" -h 127.0.0.1 -p "$PG_PORT" -U sim wing_sim

BACKEND="http://127.0.0.1:$PORT"
MENV=("${CLEAN[@]}" NODE_ENV=production "DATABASE_URL=postgres://sim@127.0.0.1:$PG_PORT/wing_sim"
  JWT_SECRET=wing-sim-local COOKIE_SECRET=wing-sim-local
  "STORE_CORS=http://localhost:$FRONT_PORT,http://127.0.0.1:$FRONT_PORT" "ADMIN_CORS=$BACKEND" "AUTH_CORS=$BACKEND"
  XENDIT_API_KEY=xnd_development_fake "XENDIT_WEBHOOK_TOKEN=$HOOK_TOKEN")
cd "$CORE" || fail "commerce-core 폴더가 없음"
say "DB 표 만들기"
step migrate "${MENV[@]}" node "$MEDUSA" db:migrate
say "지어낸 상품 넣기"
step seed "${MENV[@]}" node "$MEDUSA" exec ./src/scripts/seed-soopsok.ts
step admin-user "${MENV[@]}" node "$MEDUSA" user -e "$ADMIN_EMAIL" -p "$ADMIN_PASSWORD"

# ─── commerce-core + 가짜 결제사 ─────────────────────────────────────────────
say "commerce-core 띄우기 (포트 $PORT · 가짜 결제사)"
cd "$CORE/.medusa/server" || fail "구운 commerce-core 가 없음"
spawn commerce "${MENV[@]}" "NODE_OPTIONS=--require=$WING/e2e/fake-xendit.cjs" node "$MEDUSA" start -p "$PORT"
CORE_PID=$LAST
wait_http commerce "$BACKEND/health" 120
say "매장 2곳 · 세금 · 픽업 수량 · 두 언어 이름"
step stores "${CLEAN[@]}" "WING_E2E_BACKEND=$BACKEND" "WING_E2E_ADMIN_EMAIL=$ADMIN_EMAIL" "WING_E2E_ADMIN_PASSWORD=$ADMIN_PASSWORD" node "$WING/e2e/setup-backend.mjs"
# 공개 키는 Wing 을 구울 때 박힌다. DB 마다 달라지면 매번 다시 구워야 하므로 늘 같은 지어낸 값으로 맞춘다.
MADE_PK="$(grep -E '^pk_' "$RUN/logs/stores.log" | tail -1)"
[[ "$MADE_PK" =~ ^pk_[A-Za-z0-9]+$ ]] || fail "공개 키를 못 받음" stores
step pubkey "$PG_BIN/psql" -h 127.0.0.1 -p "$PG_PORT" -U sim -d wing_sim -v ON_ERROR_STOP=1 -qc "UPDATE api_key SET token='$PK' WHERE token='$MADE_PK'"
step names "${CLEAN[@]}" "SIM_WING_BACKEND=$BACKEND" "SIM_WING_ADMIN_EMAIL=$ADMIN_EMAIL" "SIM_WING_ADMIN_PASSWORD=$ADMIN_PASSWORD" "SIM_WING_PK=$PK" node "$HERE/seed/names.mjs"
sed 's/^/  /' "$RUN/logs/names.log"

# ─── Wing ───────────────────────────────────────────────────────────────────
WKEY="$BACKEND|http://localhost:$FRONT_PORT|$PK"
WENV=("${CLEAN[@]}" NODE_ENV=production WING_OPEN=true "NEXT_PUBLIC_MEDUSA_BACKEND_URL=$BACKEND" "NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY=$PK"
  NEXT_PUBLIC_DEFAULT_REGION=id "NEXT_PUBLIC_BASE_URL=http://localhost:$FRONT_PORT")
if [[ "$(cat "$SRC/.ready-wing" 2>/dev/null)" != "$WKEY" ]]; then
  say "Wing 굽기 (처음 보는 커밋이나 포트)"
  rm -f "$SRC/.ready-wing"; cd "$WING" || fail "Wing 폴더가 없음"
  step wing-build "${WENV[@]}" node node_modules/next/dist/bin/next build
  echo "$WKEY" > "$SRC/.ready-wing"
fi
say "Wing 띄우기 (포트 $WING_PORT · WING_OPEN=true)"
# 떠 있는 동안 쓰는 저장분(옛 상품 번호)이 다음 DB 로 새지 않게 복사본에서 띄운다.
step wing-copy bash -c 'cp -R "$1/.next/standalone" "$2" && rm -rf "$2/apps/wing/.next/cache" && cp -R "$1/.next/static" "$2/apps/wing/.next/static" && cp -R "$1/public" "$2/apps/wing/"' _ "$WING" "$RUN/wing"
cd "$RUN/wing/apps/wing" || fail "구운 Wing 이 없음"
spawn wing "${WENV[@]}" "PORT=$WING_PORT" HOSTNAME=127.0.0.1 "WING_STORE_NAME=Toko Uji" WING_DEFAULT_LOCALE=id-ID \
  WING_CART_LINK_SECRET=made-up-secret-for-sim-only-0123456789 "WING_WHATSAPP_NUMBER=+62 812-0000-0000" node server.js
WING_PID=$LAST
wait_http wing "http://127.0.0.1:$WING_PORT/id" 60

( umask 077; cat > "$SIDECAR" <<JSON
{ "port": $PORT, "wing_port": $WING_PORT, "front_port": $FRONT_PORT, "sha7": "$SHA7",
  "backend_url": "$BACKEND", "wing_url": "http://127.0.0.1:$WING_PORT",
  "publishable_key": "$PK",
  "admin": { "email": "$ADMIN_EMAIL", "password": "$ADMIN_PASSWORD" },
  "webhook": { "path": "/hooks/payment/xendit", "header": "x-callback-token", "token": "$HOOK_TOKEN" },
  "database_url": "postgres://sim@127.0.0.1:$PG_PORT/wing_sim" }
JSON
) || fail "시작 기록을 못 적음: $SIDECAR"
MB=0; for p in $(tree "$CORE_PID") $(tree "$WING_PID"); do r=$(ps -o rss= -p "$p" 2>/dev/null | tr -d ' '); MB=$(( MB + ${r:-0} / 1024 )); done
say "다 떴음 · commerce-core 와 Wing 메모리 ${MB}MB · 로그 $RUN/logs"
echo "READY $PORT $SHA7"

# 둘 중 하나라도 죽으면 남은 것도 치우고 실패로 끝낸다.
while kill -0 "$CORE_PID" 2>/dev/null && kill -0 "$WING_PID" 2>/dev/null; do sleep 2 & wait $!; done
fail "떠 있던 서버가 죽음" "$(kill -0 "$CORE_PID" 2>/dev/null && echo wing || echo commerce)"
