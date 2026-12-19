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
# 종료 코드: 0 성공(dry-run 포함) · 1 사용법/환경 오류 · 2 안전 가드에 막힘 · 3 확인 실패 · 중간에 멈춤(wall 이면 되돌린 뒤)
#            4 되돌리기가 다 안 끝남(남은 것과 손으로 칠 한 줄을 보여 줌) · 되돌린 뒤에도 본 계정 확인이 어긋남.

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

SELF="$(cd "$(dirname "$0")" && pwd)/$(basename "$0")"
LOG="$DATA/sim-e2e-wall.log"              # 되돌린 기록 — 창이 닫혀 화면이 없어도 나중에 볼 수 있게
LOGGING=0
# 화면이 없어져 글을 못 찍어도 하던 일은 멈추지 않는다.
say() {
  echo "[sim-e2e-db-wall] $*" 2>/dev/null || true
  [[ $LOGGING -eq 0 ]] || echo "$(date '+%F %T') $*" 2>/dev/null >> "$LOG" || true
}
stop() { say "멈춤: $*" >&2; exit 2; }
strip_block() { awk -v b="$BEGIN" -v e="$END" '$0==b{skip=1} !skip{print} $0==e{skip=0}' "$1"; }
# rewrite 파일 명령… : "명령 파일" 의 출력으로 바꿔치기. 같은 폴더의 임시 파일에 다 쓴 뒤에만 바꾼다
# (반쯤 쓰인 파일을 Postgres 가 읽지 않게 · 실패하면 원본 그대로). 권한은 원본 그대로.
rewrite() {
  local f="$1" tmp="$1.sim-e2e-tmp"; shift
  if cp -p "$f" "$tmp" && "$@" "$f" > "$tmp" && mv "$tmp" "$f"; then return 0; fi
  rm -f "$tmp"; return 1
}
owner_sql() { psql -X -w -h 127.0.0.1 -p "$PORT" -U "$OWNER_ROLE" -d postgres -tAc "$1"; }
OWNER_ROLE="${WALL_OWNER_ROLE:-$OWNER}"   # 본 계정 이름과 같은 DB 역할
# 설정 파일 2개의 틀린 줄 + 빠진 줄 수. 켜져 있는 Postgres 는 앞의 규칙을 계속 써서 접속만 보면 모른다 — 다시 켜면 그때 끊긴다.
# 빠진 줄 = 본 계정이 쓰는 길(소켓 · 127.0.0.1 · ::1 × 역할)마다 파일에서 처음 맞는 줄을 찾아, 없거나 막는 줄이면 하나로 센다.
# WALL_UP=1 이면 소켓 길의 처음 맞는 줄이 우리 줄이어야 한다(아니면 다시 켤 때 벽이 사라진다).
WALL_UP=0
bad_lines() {
  local v6=""; ! pg_isready -q -h ::1 -p "$PORT" || v6=",('::1','postgres')" # IPv6 를 안 듣는 서버에는 바라지 않는다
  owner_sql "
    with need as (
      select way, db, role from (values ('local','postgres'),('127.0.0.1','postgres')$v6) w(way, db), (values ('$HUB_ROLE'),('$OWNER_ROLE')) r(role)
      union all select 'local', 'replication', '$OWNER_ROLE' where $WALL_UP = 1)
    select (select count(*) from pg_hba_file_rules where error is not null)
         + (select count(*) from pg_ident_file_mappings where error is not null)
         + (select count(*) from need n where (
             select h.auth_method <> 'reject' and case when 'map=$MAP' = any(h.options)
               then exists (select from pg_ident_file_mappings i where i.error is null and i.map_name = '$MAP' and i.sys_name = '$OWNER' and i.pg_username = n.role)
               else n.way <> 'local' or $WALL_UP = 0 end
             from pg_hba_file_rules h
             where h.error is null and (n.db = any(h.database) or (n.db <> 'replication' and 'all' = any(h.database))) and h.user_name && array['all', n.role]
               and case when n.way = 'local' then h.type = 'local'
                 when h.type not in ('host', 'hostnossl') then false
                 when h.address in ('all', 'samehost', 'samenet', 'localhost') then true
                 when h.address !~ '^[0-9a-f.:]+\$' or family(h.address::inet) <> family(n.way::inet) then false
                 else (h.address::inet & h.netmask::inet) = (n.way::inet & h.netmask::inet) end
             order by h.rule_number limit 1) is not true)"
}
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
new_hba() { hba_block && strip_block "$1"; }
new_ident() { strip_block "$1" && ident_block; }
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
OWNER_PW="${WALL_OWNER_PW:-}"             # 본 계정 역할은 지금 쓰는 방식 그대로 붙어 본다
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
  expect_open "localhost · 본 계정 방식" "$OWNER_PW" -h localhost -U "$OWNER_ROLE"
  expect_open "127.0.0.1 · 본 계정 방식" "$OWNER_PW" -h 127.0.0.1 -U "$OWNER_ROLE"
  expect_open "소켓 · 본 계정 역할" "" -h "$SOCK" -U "$OWNER_ROLE"
  expect_open "소켓 · $HUB_ROLE 역할" "" -h "$SOCK" -U "$HUB_ROLE"
  local bad; bad="$(bad_lines 2>/dev/null)" || bad="모름"
  if [[ "$bad" == 0 ]]; then say "✓ 설정 파일 · 틀리거나 빠진 줄 없음"
  else say "✗ 설정 파일 · 틀리거나 빠진 줄 $bad (Postgres 를 다시 켜면 안 켜지거나 접속이 끊길 수 있음 · $DATA/pg_hba.conf · pg_ident.conf)"; FAILS=$((FAILS + 1)); fi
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

# 벽 치우기. 하나가 실패해도 나머지를 끝까지 치우고, 남은 것이 있으면 무엇인지와 손으로 칠 한 줄을 보여 준 뒤 1 을 돌려준다.
SUDO=(sudo)
do_undo() {
  local f left=()
  LOGGING=1; WALL_UP=0
  # hba 쪽 줄이 남았으면 그 줄이 기대는 ident 쪽도 남긴다 — ident 만 치우면 본 계정 소켓 접속이 끊긴다.
  if rewrite "$DATA/pg_hba.conf" strip_block; then
    rewrite "$DATA/pg_ident.conf" strip_block || left+=("$DATA/pg_ident.conf 안의 우리 줄")
  else left+=("$DATA/pg_hba.conf 안의 우리 줄 (짝인 pg_ident.conf 도 일부러 그대로 둠)"); fi
  pg_reload || left+=("Postgres 다시 읽기(파일을 치웠어도 켜져 있는 Postgres 는 앞의 규칙을 쓸 수 있음)")
  if [[ $REHEARSAL -ne 1 ]]; then
    "${SUDO[@]}" /sbin/pfctl -q -a "$ANCHOR" -F rules || left+=("방화벽 규칙 $ANCHOR")
    "${SUDO[@]}" rm -f "$PF_PLIST" "$PF_FILE" || left+=("방화벽 파일 $PF_PLIST · $PF_FILE")
  fi
  if [[ ${#left[@]} -eq 0 ]]; then
    say "벽을 치움 (방화벽 기능 자체는 다음 재부팅까지 켜져 있을 수 있음 · 우리 규칙은 없음)"; return 0
  fi
  say "⚠ 다 못 치움 · 남은 것 ${#left[@]}개:" >&2
  for f in "${left[@]}"; do say "  - $f" >&2; done
  say "손으로 칠 한 줄: ${WALL_PGDATA:+WALL_PGDATA='$DATA' }bash '$SELF' undo --apply" >&2
  return 1
}

# wall 이 바꾸기 시작한 뒤 "끝" 전에 끝나면 까닭이 무엇이든(명령 실패 · 신호 · 창 닫힘) 여기로 온다.
WHY="중간에 실패"
# 프로세스를 끝내는 신호 전부(KILL 은 아무도 못 잡는다 — 안내 ③-나). 하나씩 적다 빠뜨리지 않게 여기 한 곳에만 적고,
# 시험이 이 Mac 의 신호 목록과 맞춰 본다. Ctrl-Z(TSTP)는 끝내지는 않지만 바뀐 채 멈춰 있게 하므로 무시한다.
END_SIGS="HUP INT QUIT TRAP ABRT EMT SYS PIPE ALRM TERM XCPU XFSZ VTALRM PROF USR1 USR2"
FAULT_SIGS="ILL FPE BUS SEGV" # bash 자신의 고장: 직접 잡으면 고장 난 자리를 끝없이 되풀이한다. EXIT trap 은 그대로 돈다
no_signals() { trap '' $END_SIGS $FAULT_SIGS TSTP; }
SCREEN_GONE=0
roll_back() {
  no_signals; trap - EXIT # 되돌리는 동안은 또 끊기지 않게 (자식 명령도 물려받음) · 이 순서라야 사이에 온 신호도 되돌리기로 온다
  set +e
  exec >&3 2>&4 # 파일을 쓰던 중이면 화면 출력이 그 파일로 가 있다 — 되찾지 않으면 아래 안내 글이 설정 파일에 적힌다
  if [[ $SCREEN_GONE -eq 1 ]]; then exec </dev/null >/dev/null 2>&1; SUDO=(sudo -n); fi # 물어볼 화면이 없다
  LOGGING=1
  say "$WHY — 되돌린다" >&2
  local code=3
  do_undo || code=4
  sleep 1 # reload 가 먹을 시간
  say "되돌린 뒤 확인"; FAILS=0; check_owner
  [[ $FAILS -eq 0 ]] || { say "⚠ 본 계정 확인 $FAILS 개가 어긋남 — Postgres 가 켜져 있는지부터 본다" >&2; code=4; }
  exit $code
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
      say "        (고치기 전 파일을 $DATA/*.before-sim-e2e-wall 2개로 남긴다 · 이미 있으면 처음 것 그대로 · undo 뒤에도 안 지움)"
      say "할 일 3: 규칙에 오류가 없는지 보고 reload (Postgres 다시 켜기 없음)"
      say "할 일 4: (sudo) $PF_FILE · 재부팅 뒤에도 켜지게 $PF_PLIST"; pf_rule "$RUNNER_UID"
      say "        (Mac 전체의 방화벽(pf) 기능이 꺼져 있으면 켠다 · 우리가 넣는 규칙은 위의 한 줄뿐)"
      say "할 일 5: 본 계정은 되고 $RUNNER_USER 는 막히는지 확인 · 어긋나거나 중간에 멈추면 스스로 되돌림 (기록: $LOG)"
      say "주의: 이미 선 벽에 다시 하다 실패해도 벽이 치워진다 — 러너가 등록돼 있으면 러너부터 멈춘다"
      say "dry-run 끝 · 바뀐 것 없음 · 진짜로 하려면 --apply"
      exit 0
    fi
    [[ "$(owner_sql 'show hba_file')" == "$DATA/pg_hba.conf" ]] || stop "포트 $PORT 의 Postgres 가 $DATA 를 쓰지 않음"
    # 암호 입력은 바꾸기 전에 받아 둔다 — 반쯤 바뀐 채 기다리지 않게.
    [[ $REHEARSAL -eq 1 ]] || sudo -v
    say "바꾸기 전 확인"; FAILS=0; check_owner
    [[ $FAILS -eq 0 ]] || stop "지금도 어긋난 것이 있음 — 아무것도 안 바꿈"

    exec 3>&1 4>&2 # 되돌릴 때 되찾을 진짜 화면
    # 신호는 exit 를 거치지 않고 바로 되돌린다: 다른 까닭으로 이미 끝나는 중이면 exit 는 EXIT trap 을 다시 부르지 않는다.
    trap '' TSTP
    for s in $END_SIGS; do trap "no_signals; WHY='멈추라는 신호($s)'; roll_back" "$s"; done
    trap 'no_signals; WHY="창이 닫힘"; SCREEN_GONE=1; roll_back' HUP PIPE
    trap roll_back EXIT
    # 사본도 다 쓴 뒤에만 제 이름을 준다 — 쓰다 멈춘 반쪽이 "처음 것"으로 남지 않게.
    for f in pg_hba.conf pg_ident.conf; do
      [[ -e "$DATA/$f.before-sim-e2e-wall" ]] || { cp -p "$DATA/$f" "$DATA/$f.sim-e2e-tmp"; mv "$DATA/$f.sim-e2e-tmp" "$DATA/$f.before-sim-e2e-wall"; }
    done
    rewrite "$DATA/pg_ident.conf" new_ident
    rewrite "$DATA/pg_hba.conf" new_hba
    # 이 두 뷰는 reload 전의 파일을 읽는다 — 틀리거나 빠진 줄이 있으면 적용하기 전에 안다.
    WALL_UP=1
    BAD="$(bad_lines)"
    [[ "$BAD" == 0 ]] || { WHY="접속 규칙에 틀리거나 빠진 줄 $BAD"; exit 3; }
    pg_reload
    if [[ $REHEARSAL -ne 1 ]]; then
      pf_rule "$RUNNER_UID" | sudo tee "$PF_FILE" >/dev/null
      pf_plist | sudo tee "$PF_PLIST" >/dev/null
      sudo chown root:wheel "$PF_FILE" "$PF_PLIST"; sudo chmod 644 "$PF_FILE" "$PF_PLIST"
      sudo /sbin/pfctl -q -E -a "$ANCHOR" -f "$PF_FILE"
    fi
    sleep 1 # reload 가 먹을 시간
    say "바꾼 뒤 확인"; FAILS=0; check_owner; check_runner
    [[ $FAILS -eq 0 ]] || { WHY="확인 실패 $FAILS 개"; exit 3; }
    no_signals; trap - EXIT
    say "끝 · 벽이 섰다"
    ;;
  check)
    wall_guard
    WALL_UP=1 # check 는 벽이 서 있어야 할 때 돌린다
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
    [[ $REHEARSAL -eq 1 ]] || sudo -v || say "관리자 암호를 못 받음 — 할 수 있는 것부터 치운다" >&2
    no_signals # 치우다 창이 닫혀도 끝까지
    UNDONE=0; do_undo || UNDONE=4
    FAILS=0; check_owner
    [[ $UNDONE -eq 0 ]] || exit $UNDONE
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
    # PGPORT 도 넣는다: 포트를 따로 안 주는 psql 호출이 5432 로 가지 않게.
    new_env() { strip_block "$1" && printf '%s\n' "$BEGIN" "DB_HOST=localhost" "DB_PORT=$OWN_PORT" "DB_USERNAME=postgres" "DB_PASSWORD=$PW" "PGPORT=$OWN_PORT" "$END"; }
    rewrite "$RUNNER_DIR/.env" new_env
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
  -h|--help|"") sed -n '2,19p' "$0" | sed 's/^# \{0,1\}//' ;;
  *) echo "모르는 명령: $CMD (wall · check · undo · own-pg)" >&2; exit 1 ;;
esac
