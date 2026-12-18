#!/bin/bash
# scripts/sim-e2e-db-wall.sh · 시험 러너 사용자(simci)와 본 계정의 로컬 DB 를 갈라놓는다 (M1-1219-C)
#
# 쉬운 말:
#   simci 는 자기만의 Postgres(5433)를 쓰고, 본 계정의 Postgres(5432)에는 닿지 못하게 한다.
#   본 계정 쪽 접속 방법(주소 · 역할 · 암호)은 그대로다 — 허브 · 상시 설계심이 고칠 것이 없다.
#   아무것도 안 붙이면 할 일만 출력한다(--dry-run 이 기본). 진짜로 바꾸려면 --apply.
#
# Usage:
#   bash scripts/sim-e2e-db-wall.sh wall   [--apply]   본 계정 터미널 · 5432 앞에 벽 세우기 (끝에 스스로 확인 · 어긋나면 스스로 되돌림)
#   bash scripts/sim-e2e-db-wall.sh check              본 계정 터미널 · 읽기만: 본 계정은 되고 simci 는 막히나
#   bash scripts/sim-e2e-db-wall.sh undo   [--apply]   본 계정 터미널 · 벽 치우기
#   bash scripts/sim-e2e-db-wall.sh own-pg [--apply]   simci 터미널 · simci 전용 Postgres 만들기 (러너 설치 뒤 · 서비스 켜기 전)
#
# 벽은 두 겹이다: 네트워크 접속 = macOS 방화벽(pf) 규칙(simci 만 막음) · 소켓 접속 = Postgres 접속 규칙(본 계정만 통과).
# Postgres 는 다시 켜지 않는다(reload 만) — 이미 붙어 있는 접속은 끊기지 않는다.
#
# 종료 코드: 0 성공(dry-run 포함) · 1 사용법/환경 오류 · 2 안전 가드에 막힘 · 3 확인 실패(wall 이면 되돌린 뒤).

set -euo pipefail

RUNNER_USER="${WALL_RUNNER_USER:-simci}"
OWNER="${WALL_OWNER:-$(id -un)}"          # 벽 안쪽(통과할) macOS 사용자
HUB_ROLE="${WALL_HUB_ROLE:-postgres}"     # 허브 시험 · 설계심이 쓰는 DB 역할
PORT="${WALL_PORT:-5432}"
DATA="${WALL_PGDATA:-/opt/homebrew/var/postgresql@16}"
SOCK="${WALL_SOCKET_DIR:-/tmp}"
REHEARSAL="${WALL_REHEARSAL:-0}"          # 1 = 임시 Postgres 로 연습 (방화벽 · simci 확인 건너뜀 · 5432 금지)
OWN_PORT="${OWN_PG_PORT:-5433}"
OWN_DATA="${OWN_PG_DATA:-$HOME/sim-e2e-pg}"
RUNNER_DIR="${OWN_PG_RUNNER_DIR:-$HOME/actions-runner-relay-sim}"
DENY_USERS="${SIM_E2E_DENY_USERS:-kyu.lee}"

ANCHOR="com.apple/curiocity-sim-e2e"      # macOS 기본 규칙이 com.apple/* 를 읽으므로 /etc/pf.conf 를 고치지 않는다
PF_FILE="/etc/pf.anchors/com.curiocity.sim-e2e"
PF_PLIST="/Library/LaunchDaemons/com.curiocity.sim-e2e-wall.plist"
MAP="sim_e2e_wall"
BEGIN="# >>> sim-e2e-db-wall"
END="# <<< sim-e2e-db-wall"

CMD="${1:-}"; [[ $# -gt 0 ]] && shift
APPLY=0
for a in "$@"; do
  case "$a" in
    --apply) APPLY=1 ;;
    --dry-run) APPLY=0 ;;
    *) echo "모르는 인자: $a (--apply · --dry-run 만)" >&2; exit 1 ;;
  esac
done

say() { echo "[sim-e2e-db-wall] $*"; }
stop() { say "멈춤: $*" >&2; exit 2; }
strip_block() { awk -v b="$BEGIN" -v e="$END" '$0==b{skip=1} !skip{print} $0==e{skip=0}' "$1"; }
# 같은 폴더의 임시 파일에 쓴 뒤 바꿔치기 — 반쯤 쓰인 파일을 Postgres 가 읽지 않게. 권한은 원본 그대로.
put() { local tmp="$1.sim-e2e-tmp"; cp -p "$1" "$tmp"; cat > "$tmp"; mv "$tmp" "$1"; }
owner_sql() { psql -X -w -h 127.0.0.1 -p "$PORT" -U "$OWNER_ROLE" -d postgres -tAc "$1"; }
OWNER_ROLE="${WALL_OWNER_ROLE:-$OWNER}"   # 본 계정 이름과 같은 DB 역할
pg_reload() { pg_ctl reload -s -D "$DATA"; }

hba_block() {
  echo "$BEGIN"
  echo "local all         all peer map=$MAP"
  echo "local replication all peer map=$MAP"
  echo "$END"
}
ident_block() {
  echo "$BEGIN"
  echo "$MAP \"$OWNER\" \"$OWNER_ROLE\""
  [[ "$HUB_ROLE" == "$OWNER_ROLE" ]] || echo "$MAP \"$OWNER\" \"$HUB_ROLE\""
  echo "$END"
}
pf_rule() { echo "block return out quick proto tcp from any to any port $PORT user $1"; }
pf_plist() {
  cat <<P
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>com.curiocity.sim-e2e-wall</string>
  <key>ProgramArguments</key><array>
    <string>/sbin/pfctl</string><string>-E</string><string>-a</string><string>$ANCHOR</string><string>-f</string><string>$PF_FILE</string>
  </array>
  <key>RunAtLoad</key><true/>
</dict></plist>
P
}

# ── 확인: 본 계정이 쓰는 길은 전부 되고, simci 가 쓸 수 있는 길은 전부 막혀야 한다 ──
FAILS=0
expect_open() { # 이름 · 암호 · psql 인자…
  local name="$1" pw="$2" out; shift 2
  if out=$(PGPASSWORD="$pw" PGCONNECT_TIMEOUT=5 psql -X -w -p "$PORT" -d postgres -tAc 'select 1' "$@" 2>&1) && [[ "$out" == 1 ]]; then say "✓ 본 계정 · $name · 됨"
  else say "✗ 본 계정 · $name · 안 됨"; FAILS=$((FAILS + 1)); fi
}
expect_shut() { # 이름 · psql 인자…  (암호를 물으면 막힌 것이 아니라 "모름" 이므로 실패로 센다)
  local name="$1" out; shift
  if out=$(sudo -u "$RUNNER_USER" env PGPASSWORD=postgres PGCONNECT_TIMEOUT=5 "$PSQL" -X -w -p "$PORT" -d postgres -tAc 'select 1' "$@" 2>&1); then
    say "✗ $RUNNER_USER · $name · 들어가짐"; FAILS=$((FAILS + 1))
  elif grep -qE 'Connection refused|timeout expired|Peer authentication failed' <<<"$out"; then say "✓ $RUNNER_USER · $name · 막힘"
  else say "✗ $RUNNER_USER · $name · 까닭 모를 실패(막혔다고 볼 수 없음)"; FAILS=$((FAILS + 1)); fi
}
check_owner() {
  expect_open "localhost · $HUB_ROLE 역할" postgres -h localhost -U "$HUB_ROLE"
  expect_open "127.0.0.1 · $HUB_ROLE 역할" postgres -h 127.0.0.1 -U "$HUB_ROLE"
  expect_open "localhost · 본 계정 역할 · 암호 없이" "" -h localhost -U "$OWNER_ROLE"
  expect_open "127.0.0.1 · 본 계정 역할 · 암호 없이" "" -h 127.0.0.1 -U "$OWNER_ROLE"
  expect_open "소켓 · 본 계정 역할" "" -h "$SOCK" -U "$OWNER_ROLE"
  expect_open "소켓 · $HUB_ROLE 역할" "" -h "$SOCK" -U "$HUB_ROLE"
}
check_runner() {
  if [[ $REHEARSAL -eq 1 ]]; then say "- $RUNNER_USER 쪽 확인은 연습이라 건너뜀"; return; fi
  PSQL="$(command -v psql)"
  if ! sudo -u "$RUNNER_USER" "$PSQL" --version >/dev/null; then say "✗ $RUNNER_USER 로 psql 을 못 돌려 봄"; FAILS=$((FAILS + 1)); return; fi
  local r h
  for r in "$HUB_ROLE" "$OWNER_ROLE"; do
    for h in 127.0.0.1 ::1 "$SOCK"; do expect_shut "$h · $r 역할" -h "$h" -U "$r"; done
  done
}

wall_guard() {
  [[ "$(id -u)" -ne 0 ]] || stop "root 로 돌리지 않는다 (필요한 곳에서만 sudo 를 부른다)"
  [[ $REHEARSAL -ne 1 || "$PORT" != 5432 ]] || stop "연습은 5432 에 하지 않는다"
  [[ "$OWNER" != "$RUNNER_USER" ]] || stop "$RUNNER_USER 가 아니라 본 계정에서 돌린다"
  command -v psql >/dev/null && command -v pg_ctl >/dev/null || { say "psql · pg_ctl 이 PATH 에 없음" >&2; exit 1; }
  [[ -w "$DATA/pg_hba.conf" && -w "$DATA/pg_ident.conf" ]] || stop "Postgres 설정 파일이 없거나 이 사용자가 못 고친다: $DATA"
}

do_undo() {
  local f
  for f in pg_hba.conf pg_ident.conf; do strip_block "$DATA/$f" | put "$DATA/$f"; done
  pg_reload
  if [[ $REHEARSAL -ne 1 ]]; then
    # 하나가 실패해도 나머지를 계속 치우고, 남은 것은 아래에서 본다.
    sudo /sbin/pfctl -q -a "$ANCHOR" -F rules || say "방화벽 규칙을 못 비움" >&2
    sudo rm -f "$PF_PLIST" "$PF_FILE" || say "방화벽 파일을 못 지움" >&2
  fi
  say "벽을 치움 (방화벽 기능 자체는 다음 재부팅까지 켜져 있을 수 있음 · 우리 규칙은 없음)"
}

case "$CMD" in
  wall)
    wall_guard
    if [[ $REHEARSAL -eq 1 ]]; then RUNNER_UID="연습"
    else
      RUNNER_UID="$(id -u "$RUNNER_USER" 2>/dev/null || true)"
      if [[ -z "$RUNNER_UID" ]]; then
        [[ $APPLY -eq 0 ]] || stop "사용자 $RUNNER_USER 가 아직 없음 — 안내 단계 ② 먼저"
        RUNNER_UID="<$RUNNER_USER 번호>"
      fi
    fi
    if [[ $APPLY -eq 0 ]]; then
      say "할 일 1: $DATA/pg_hba.conf 맨 앞에"; hba_block
      say "할 일 2: $DATA/pg_ident.conf 끝에"; ident_block
      say "할 일 3: 규칙에 오류가 없는지 보고 reload (Postgres 다시 켜기 없음)"
      say "할 일 4: (sudo) $PF_FILE · 재부팅 뒤에도 켜지게 $PF_PLIST"; pf_rule "$RUNNER_UID"
      say "할 일 5: 본 계정은 되고 $RUNNER_USER 는 막히는지 확인 · 어긋나면 스스로 되돌림"
      say "dry-run 끝 · 바뀐 것 없음 · 진짜로 하려면 --apply"
      exit 0
    fi
    [[ "$(owner_sql 'show hba_file')" == "$DATA/pg_hba.conf" ]] || stop "포트 $PORT 의 Postgres 가 $DATA 를 쓰지 않음"
    # 암호 입력은 바꾸기 전에 받아 둔다 — 반쯤 바뀐 채 기다리지 않게.
    [[ $REHEARSAL -eq 1 ]] || sudo -v
    say "바꾸기 전 확인"; FAILS=0; check_owner
    [[ $FAILS -eq 0 ]] || stop "지금도 안 되는 접속이 있음 — 아무것도 안 바꿈"

    trap 'say "중간에 실패 — 되돌린다" >&2; trap - ERR INT TERM; do_undo; exit 3' ERR INT TERM
    for f in pg_hba.conf pg_ident.conf; do [[ -e "$DATA/$f.before-sim-e2e-wall" ]] || cp -p "$DATA/$f" "$DATA/$f.before-sim-e2e-wall"; done
    REST="$(strip_block "$DATA/pg_ident.conf")"; { printf '%s\n' "$REST"; ident_block; } | put "$DATA/pg_ident.conf"
    REST="$(strip_block "$DATA/pg_hba.conf")"; { hba_block; printf '%s\n' "$REST"; } | put "$DATA/pg_hba.conf"
    # 이 두 뷰는 reload 전의 파일을 읽는다 — 틀린 줄이 있으면 적용하기 전에 안다.
    BAD="$(owner_sql 'select (select count(*) from pg_hba_file_rules where error is not null) + (select count(*) from pg_ident_file_mappings where error is not null)')"
    [[ "$BAD" == 0 ]] || { say "접속 규칙에 오류 $BAD 줄" >&2; false; }
    pg_reload
    if [[ $REHEARSAL -ne 1 ]]; then
      pf_rule "$RUNNER_UID" | sudo tee "$PF_FILE" >/dev/null
      pf_plist | sudo tee "$PF_PLIST" >/dev/null
      sudo chown root:wheel "$PF_FILE" "$PF_PLIST"; sudo chmod 644 "$PF_FILE" "$PF_PLIST"
      sudo /sbin/pfctl -q -E -a "$ANCHOR" -f "$PF_FILE"
    fi
    sleep 1 # reload 가 먹을 시간
    say "바꾼 뒤 확인"; FAILS=0; check_owner; check_runner
    trap - ERR INT TERM
    if [[ $FAILS -ne 0 ]]; then say "확인 실패 $FAILS 개 — 되돌린다" >&2; do_undo; exit 3; fi
    say "끝 · 벽이 섰다"
    ;;
  check)
    wall_guard
    check_owner; check_runner
    [[ $FAILS -eq 0 ]] || { say "확인 실패 $FAILS 개" >&2; exit 3; }
    say "확인 끝 · 모두 기대대로"
    ;;
  undo)
    wall_guard
    if [[ $APPLY -eq 0 ]]; then
      say "할 일: 두 설정 파일에서 이 스크립트가 넣은 줄만 빼고 reload · (sudo) 방화벽 규칙과 파일 2개 지우기"
      say "dry-run 끝 · 바뀐 것 없음 · 진짜로 하려면 --apply"; exit 0
    fi
    do_undo; FAILS=0; check_owner
    [[ $FAILS -eq 0 ]] || exit 3
    ;;
  own-pg)
    ME="$(id -un)"
    if [[ $REHEARSAL -ne 1 ]]; then for d in $DENY_USERS; do [[ "$ME" != "$d" ]] || [[ $APPLY -eq 0 ]] || stop "$ME 는 본 계정 — $RUNNER_USER 터미널에서 돌린다"; done; fi
    [[ "$OWN_PORT" != 5432 ]] || stop "5432 는 본 계정 것"
    PLIST="${OWN_PG_PLIST:-$HOME/Library/LaunchAgents/com.curiocity.sim-e2e-pg.plist}"
    if [[ $APPLY -eq 0 ]]; then
      say "할 일 1: initdb $OWN_DATA (역할 postgres · 무작위 암호 · localhost:$OWN_PORT 만)"
      say "할 일 2: $RUNNER_DIR/.env 에 DB_HOST · DB_PORT · DB_USERNAME · DB_PASSWORD · PGPORT 넣기 (암호는 안 찍음)"
      say "할 일 3: 로그인하면 켜지게 $PLIST 쓰기 (켜는 명령은 안내에)"
      say "dry-run 끝 · 바뀐 것 없음 · 진짜로 하려면 --apply"; exit 0
    fi
    [[ -d "$RUNNER_DIR" ]] || stop "러너 폴더가 없음: $RUNNER_DIR — 러너 설치(⑤-3) 먼저"
    [[ ! -e "$OWN_DATA" ]] || stop "이미 있음: $OWN_DATA"
    PG_BIN="$(dirname "$(command -v initdb)")" || { say "initdb 가 PATH 에 없음" >&2; exit 1; }
    umask 077
    PW="$(openssl rand -hex 24)"
    initdb -D "$OWN_DATA" -U postgres --auth=scram-sha-256 --pwfile=<(printf '%s\n' "$PW") -E UTF8 --locale=en_US.UTF-8 >/dev/null
    {
      echo "listen_addresses = 'localhost'"
      echo "port = $OWN_PORT"
      echo "unix_socket_directories = ''"
    } >> "$OWN_DATA/postgresql.conf"
    touch "$RUNNER_DIR/.env"
    REST="$(strip_block "$RUNNER_DIR/.env")"
    # PGPORT 도 넣는다: 포트를 따로 안 주는 psql 호출이 5432 로 가지 않게.
    {
      [[ -z "$REST" ]] || printf '%s\n' "$REST"
      printf '%s\n' "$BEGIN" "DB_HOST=localhost" "DB_PORT=$OWN_PORT" "DB_USERNAME=postgres" "DB_PASSWORD=$PW" "PGPORT=$OWN_PORT" "$END"
    } | put "$RUNNER_DIR/.env"
    chmod 600 "$RUNNER_DIR/.env"
    mkdir -p "$(dirname "$PLIST")"
    cat > "$PLIST" <<P
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>com.curiocity.sim-e2e-pg</string>
  <key>ProgramArguments</key><array><string>$PG_BIN/postgres</string><string>-D</string><string>$OWN_DATA</string></array>
  <key>EnvironmentVariables</key><dict><key>LC_ALL</key><string>en_US.UTF-8</string></dict>
  <key>RunAtLoad</key><true/><key>KeepAlive</key><true/>
  <key>StandardErrorPath</key><string>$OWN_DATA/server.log</string>
</dict></plist>
P
    say "끝 · 포트 $OWN_PORT · 아직 안 켰다(켜는 명령은 안내 ⑥)"
    ;;
  -h|--help|"") sed -n '2,20p' "$0" | sed 's/^# \{0,1\}//' ;;
  *) echo "모르는 명령: $CMD (wall · check · undo · own-pg)" >&2; exit 1 ;;
esac
