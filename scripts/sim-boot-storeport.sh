#!/usr/bin/env bash
# M0-1201-F · R-STRP-1 · 설계심용 진짜 storeport 기동 스크립트.
#
# 가짜 sim 서버를 대체하기 위한 "진짜 storeport (commerce-core) 테스트 기동" 통로.
# 설계심 셸(8095) 이 이 스크립트가 띄운 서버를 proxy 로 바라보도록 R-STRP-2 가
# 뒤에 붙는다. 이 스크립트는 storeport 를 전혀 수정하지 않고, 별도 worktree +
# 일회성 test DB + medusa develop 만 담당한다.
#
# M2-1202-G · 데이터 출처 두 모드:
#   (a) devdb_copy — ~/.curiocity/dev-db.env (권한 600, DEV_DATABASE_URL 한 줄) 존재
#       → pg_dump(읽기만) → 시험 DB 로 복원 → **브랜치 마이그레이션만** 복사본에 적용
#          (개발 DB 에는 절대 migrate 금지) → seed 생략(복사본에 실 상품·지역 이미 있음)
#          → IDR 지역(currency_code=idr) 선택 → 새 register_session 발행 → 새 페어링.
#   (b) fallback_seed — 파일이 없을 때.
#       → 깨끗한 DB + IDR seed (idr-seed.ts) · 셸 머리에 "개발 DB 복사 아님 — 시험 상품" 배지.
#   어떤 모드든 DEV_DATABASE_URL 은 로그·표준 출력·사이드카·리포트에 노출 금지 (마스킹).
#
# 사용법:
#   sim-boot-storeport.sh --port 8093 --db-tag sim [--ref origin/main]
#
# 옵션:
#   --port  <n>                  BE 포트 (허용: 8093 8094 8096 8097 · 8095 는 설계심 셸)
#   --db-tag <tag>               test DB prefix (기본 sim)  → storeport_<tag>_<port>_<ts>
#   --ref   <sha|branch>         체크아웃할 storeport ref (기본 origin/main)
#   --storeport-main <dir>       storeport main 체크아웃 경로 (기본 ~/projects/storeport)
#   --worktree-root <dir>        sim 전용 worktree 모아둘 root (기본 ~/projects/storeport-sim-wts)
#   --keep-worktree              종료 시 worktree 제거 안 함 (디버그용 · 기본은 삭제)
#
# 출력 (stdout 1줄 · R-STRP-5 셸이 파싱):
#   READY <port> <sha7>
#
# 종료 (SIGINT/SIGTERM/EXIT) 시 trap:
#   1) medusa develop 자식 프로세스 종료
#   2) test DB drop
#   3) worktree 제거 (--keep-worktree 없으면)
#
# 가드:
#   - 동시 기동 상한 3개: ps 로 "sim-boot-storeport.sh --port" 프로세스 세고 >=3 이면 거절.
#   - 허용 포트 외에는 거절.
#   - pg_isready 실패 시 중단.

set -uo pipefail

# $0 는 상대/절대 혼재. cd 로 CWD 가 바뀌어도 seed 원본 파일을 찾을 수 있도록
# 스크립트 디렉토리를 미리 절대 경로로 캐시.
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

# ─── args ────────────────────────────────────────────────────────────────────
PORT=""
DB_TAG="sim"
REF="origin/main"
STOREPORT_MAIN="${HOME}/projects/storeport"
WT_ROOT="${HOME}/projects/storeport-sim-wts"
KEEP_WT=0
SEED_SRC_OVERRIDE=""

usage() {
  sed -n '3,30p' "$0"
  exit 1
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --port) PORT="${2:-}"; shift 2 ;;
    --db-tag) DB_TAG="${2:-}"; shift 2 ;;
    --ref) REF="${2:-}"; shift 2 ;;
    --storeport-main) STOREPORT_MAIN="${2:-}"; shift 2 ;;
    --worktree-root) WT_ROOT="${2:-}"; shift 2 ;;
    --seed-src) SEED_SRC_OVERRIDE="${2:-}"; shift 2 ;;
    --keep-worktree) KEEP_WT=1; shift ;;
    -h|--help) usage ;;
    *) echo "unknown arg: $1" >&2; usage ;;
  esac
done

[[ -z "$PORT" ]] && { echo "✗ --port required" >&2; usage; }

# 허용 포트
case "$PORT" in
  8093|8094|8096|8097) ;;
  8095) echo "✗ 8095 는 설계심 셸 전용 · storeport 백엔드로 쓸 수 없음" >&2; exit 2 ;;
  *) echo "✗ port $PORT 는 sim 범위(8093 8094 8096 8097) 가 아님" >&2; exit 2 ;;
esac

# 동시 상한 3개 — lock 파일 방식 (프로세스 명 ps grep 는 argv 에 스크립트명이
# 들어간 다른 프로세스(예: 이 스크립트를 인자로 가진 claude 세션) 를 오인 집계).
LOCK_DIR="${TMPDIR:-/tmp}/sim-boot-storeport.locks"
mkdir -p "$LOCK_DIR"
# stale lock(프로세스 사망) 청소
for f in "$LOCK_DIR"/*.pid; do
  [[ -f "$f" ]] || continue
  pid=$(cat "$f" 2>/dev/null || echo "")
  if [[ -z "$pid" ]] || ! kill -0 "$pid" 2>/dev/null; then
    rm -f "$f"
  fi
done
active_boots=$(ls "$LOCK_DIR"/*.pid 2>/dev/null | wc -l | tr -d ' ')
if (( active_boots >= 3 )); then
  echo "✗ sim-boot-storeport 동시 상한(3) 초과 — 현재 ${active_boots}개 가동 중 · 먼저 하나 종료" >&2
  ls "$LOCK_DIR"/*.pid 2>/dev/null >&2 || true
  exit 3
fi
# 포트 충돌 (같은 포트로 이미 떠있나)
if [[ -f "$LOCK_DIR/p${PORT}.pid" ]]; then
  echo "✗ port ${PORT} 는 이미 보트 중 (lock: $LOCK_DIR/p${PORT}.pid)" >&2
  exit 3
fi
# M3-1201-P: 이전 실행의 좀비 medusa 가 포트 $PORT 를 잡고 있으면 신규 run 의 medusa
# develop 은 EADDRINUSE 로 즉시 그레이스풀 셧다운을 시작하지만, 그 사이 health
# poll 은 좀비 medusa 로부터 401 을 받아 성공 처리된다. 이후 admin login 은
# 좀비 medusa (이미 drop 된 이전 run DB 참조) 에 가서 "Knex: Timeout acquiring
# a connection" → exit 14. Kyu 23:20 실패의 뿌리.
#
# medusa develop 은 내부에서 `medusa start -p <PORT> --types` 를 자식으로 띄운다.
# 자식은 parent pid group 에 없을 수 있어 parent 종료 시 reparent to init 되는
# 케이스가 있다 (Kyu Mac 에서 pgrep -P 기반 kill_tree 로 못 잡는 궤적). 그래서
# 이름 패턴으로 선제 정리한다: 포트 $PORT 를 target 으로 하는 medusa start 는
# 전역 유일해야 한다.
STALE_STARTS=$(pgrep -f "cli.js start -p ${PORT}" 2>/dev/null || true)
if [[ -n "$STALE_STARTS" ]]; then
  echo "▶ 이전 run 의 medusa start -p ${PORT} 좀비 감지 · 선제 정리"
  for p in $STALE_STARTS; do
    kill -KILL "$p" 2>/dev/null || true
  done
  sleep 1
fi
# 포트가 아직 잡혀 있으면 LISTEN 중인 PID 전부 SIGKILL (좀비 hint 메시지).
if lsof -ti ":${PORT}" -sTCP:LISTEN >/dev/null 2>&1; then
  echo "▶ 포트 ${PORT} LISTEN 좀비 잔류 · SIGKILL"
  lsof -i ":${PORT}" -sTCP:LISTEN 2>/dev/null | head -5
  lsof -ti ":${PORT}" -sTCP:LISTEN 2>/dev/null | xargs -r kill -9 2>/dev/null || true
  sleep 1
fi
# 여전히 못 지웠으면 fail-fast — 수동 개입 필요.
if lsof -ti ":${PORT}" -sTCP:LISTEN >/dev/null 2>&1; then
  echo "✗ port ${PORT} 를 아직도 LISTEN 중인 프로세스가 있음 — 수동 정리 필요" >&2
  lsof -i ":${PORT}" -sTCP:LISTEN 2>/dev/null | head -5 >&2
  echo "   정리: lsof -ti :${PORT} -sTCP:LISTEN | xargs -r kill -9" >&2
  exit 3
fi
LOCK_FILE="$LOCK_DIR/p${PORT}.pid"
echo $$ > "$LOCK_FILE"

# pg (로컬 — 시험 DB 복원지)
: "${DB_HOST:=localhost}"
: "${DB_PORT:=5432}"
: "${DB_USERNAME:=postgres}"
: "${DB_PASSWORD:=postgres}"
if ! pg_isready -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USERNAME" -q 2>/dev/null; then
  echo "✗ Postgres not ready at ${DB_HOST}:${DB_PORT}" >&2
  echo "   로컬: docker run -d -p 5432:5432 -e POSTGRES_PASSWORD=postgres postgres:16-alpine" >&2
  exit 4
fi

# M2-1202-G · 데이터 출처 모드 결정 — ~/.curiocity/dev-db.env 존재 ⇒ devdb_copy, 아니면 fallback_seed.
# URL 은 변수 안에만 둔다. echo/log/sidecar 어디에도 평문 노출 금지.
DEV_DB_ENV_FILE="${HOME}/.curiocity/dev-db.env"
DATA_SOURCE_MODE="fallback_seed"
DATA_SOURCE_LABEL="개발 DB 복사 아님 — 시험 상품"
DEV_DATABASE_URL=""
DUMP_SECONDS=""
DUMP_BYTES=""
if [[ -f "$DEV_DB_ENV_FILE" ]]; then
  # 권한 600 아니면 거절 (secret 파일 규약).
  perms=$(stat -f '%OLp' "$DEV_DB_ENV_FILE" 2>/dev/null || stat -c '%a' "$DEV_DB_ENV_FILE" 2>/dev/null || echo "")
  if [[ "$perms" != "600" ]]; then
    echo "✗ ${DEV_DB_ENV_FILE} 권한이 600 이 아님 (현재: ${perms}) — 보안상 거절." >&2
    echo "  수정: chmod 600 ${DEV_DB_ENV_FILE}" >&2
    exit 20
  fi
  # 안전 파싱 — source 가 아닌 grep/cut 으로 DEV_DATABASE_URL 한 줄만 읽음 (임의 실행 차단).
  DEV_DATABASE_URL=$(grep -E '^DEV_DATABASE_URL=' "$DEV_DB_ENV_FILE" | head -1 | sed 's/^DEV_DATABASE_URL=//; s/^"//; s/"$//')
  if [[ -n "$DEV_DATABASE_URL" ]]; then
    DATA_SOURCE_MODE="devdb_copy"
    DATA_SOURCE_LABEL="개발 DB 복사"
  fi
fi
echo "▶ data source mode: $DATA_SOURCE_MODE"

[[ -d "$STOREPORT_MAIN/.git" ]] || { echo "✗ storeport main 체크아웃 없음: $STOREPORT_MAIN" >&2; exit 5; }

# ─── worktree 준비 ───────────────────────────────────────────────────────────
mkdir -p "$WT_ROOT"
RUN_TS=$(date +%s)
WT_DIR="${WT_ROOT}/p${PORT}-${RUN_TS}"

echo "▶ storeport worktree: $WT_DIR (ref=$REF)"
# worktree add 는 --detach 로 자식 분기 생성. ref 가 remote-tracking 이면 fetch 선행.
git -C "$STOREPORT_MAIN" fetch --quiet origin || true
if ! git -C "$STOREPORT_MAIN" worktree add --detach "$WT_DIR" "$REF" 2>&1; then
  echo "✗ worktree add 실패 (ref=$REF)" >&2
  exit 6
fi

SHA7=$(git -C "$WT_DIR" rev-parse --short=7 HEAD)
echo "  HEAD = $SHA7"

# 미디어/큰 asset 심볼릭 (storeport-main 에서 캐싱된 것 재사용) — CLAUDE.md §4-A 패턴.
# M3-1201-H: apps/commerce-core/.medusa 는 건너뛴다. 이 캐시는
# STOREPORT_MAIN 체크아웃 시점의 컴파일 결과물이라, origin/main (REF 기본) 이
# 더 최신이면 새 route (예: admin/__sim/clock) 가 누락된다. develop 이 fresh
# 하게 빌드하도록 .medusa 는 심볼릭 안 건다.
for d in apps/commerce-core/node_modules node_modules; do
  if [[ -d "$STOREPORT_MAIN/$d" && ! -e "$WT_DIR/$d" ]]; then
    mkdir -p "$(dirname "$WT_DIR/$d")"
    ln -s "$STOREPORT_MAIN/$d" "$WT_DIR/$d" 2>/dev/null || true
  fi
done

# ─── test DB ─────────────────────────────────────────────────────────────────
DB_NAME="storeport_${DB_TAG}_${PORT}_${RUN_TS}"
DATABASE_URL="postgres://${DB_USERNAME}:${DB_PASSWORD}@${DB_HOST}:${DB_PORT}/${DB_NAME}"
echo "▶ test DB: $DB_NAME"
PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USERNAME" -d postgres \
  -c "DROP DATABASE IF EXISTS ${DB_NAME};" >/dev/null 2>&1 || true
PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USERNAME" -d postgres \
  -c "CREATE DATABASE ${DB_NAME};" >/dev/null 2>&1 || {
  echo "✗ DB 생성 실패" >&2
  exit 7
}

# M2-1202-G · devdb_copy 모드: pg_dump (읽기 전용) → psql 복원.
#   - --no-owner --no-privileges : 복사본 안의 소유자/권한 문제 회피.
#   - stderr 는 URL 마스킹 필터를 거친다 (pg_dump 가 에러 메시지에 host 등 흘릴 때 대비).
#   - DEV_DATABASE_URL 은 자식 프로세스로만 흘림. echo/log 에 안 나온다.
# M1-1202-G · 서버 메이저 버전에 맞는 pg_dump 선택 (버전 불일치 거부 대응).
#   brew 의 postgresql@N keg 경로를 탐색 → 없으면 fail-loud + 설치 안내.
#   덤프 완료 후 SRV_MAJOR > LOCAL_MAJOR 이면 호환 필터(transaction_timeout 등) 적용.
if [[ "$DATA_SOURCE_MODE" == "devdb_copy" ]]; then
  DUMP_FILE="${TMPDIR:-/tmp}/sim-devdb-dump-${PORT}-${RUN_TS}.sql"
  echo "▶ pg_dump 개발 DB → ${DUMP_FILE} (읽기 전용 · 평문 URL 로그 금지)"
  _mask='s|://[^@[:space:]]*@|://***:***@|g'

  # 서버 메이저 버전 감지
  SRV_VER_NUM=$(psql --dbname="$DEV_DATABASE_URL" -t -c 'SHOW server_version_num;' 2>/dev/null | tr -d ' \n' || echo "")
  if [[ -z "$SRV_VER_NUM" ]] || ! [[ "$SRV_VER_NUM" =~ ^[0-9]+$ ]]; then
    echo "✗ 개발 DB 서버 버전 감지 실패 — 접속 확인" >&2
    exit 21
  fi
  SRV_MAJOR=$(( SRV_VER_NUM / 10000 ))

  # 서버 버전에 맞는 pg_dump 탐색 (brew keg-only)
  BREW_PFX=$(brew --prefix 2>/dev/null || echo "/opt/homebrew")
  VERSIONED_PG_DUMP="${BREW_PFX}/opt/postgresql@${SRV_MAJOR}/bin/pg_dump"
  if [[ ! -x "$VERSIONED_PG_DUMP" ]]; then
    echo "✗ pg_dump v${SRV_MAJOR} 없음 — brew install postgresql@${SRV_MAJOR}" >&2
    exit 21
  fi
  echo "  서버 v${SRV_MAJOR} 감지 · pg_dump = ${VERSIONED_PG_DUMP}"

  # 로컬 PG 메이저 (복원 대상 — 하위이면 호환 필터 적용)
  LOCAL_VER_NUM=$(PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USERNAME" \
    -d postgres -t -c 'SHOW server_version_num;' 2>/dev/null | tr -d ' \n' || echo "0")
  LOCAL_MAJOR=$(( LOCAL_VER_NUM / 10000 ))

  # 원본 행 수 (복원 후 비교용)
  ORIG_PROD=$(psql --dbname="$DEV_DATABASE_URL" -t -c 'SELECT COUNT(*) FROM product;' 2>/dev/null | tr -d ' \n' || echo "?")
  ORIG_REG=$(psql --dbname="$DEV_DATABASE_URL" -t -c 'SELECT COUNT(*) FROM region;' 2>/dev/null | tr -d ' \n' || echo "?")

  DUMP_START=$(date +%s)
  if ! "$VERSIONED_PG_DUMP" --no-owner --no-privileges --no-acl --format=plain \
       --dbname="$DEV_DATABASE_URL" > "$DUMP_FILE" 2> >(sed -E "$_mask" >&2); then
    rm -f "$DUMP_FILE"
    echo "✗ pg_dump 실패 — 개발 DB 접근/권한 확인 (url 마스킹됨, 평문 노출 없음)" >&2
    exit 21
  fi
  DUMP_END=$(date +%s)
  DUMP_SECONDS=$(( DUMP_END - DUMP_START ))
  DUMP_BYTES=$(stat -f '%z' "$DUMP_FILE" 2>/dev/null || stat -c '%s' "$DUMP_FILE" 2>/dev/null || echo 0)
  DUMP_MB=$(( DUMP_BYTES / 1024 / 1024 ))
  echo "  dump 완료 · ${DUMP_SECONDS}초 · ${DUMP_MB} MB"

  # PG 버전 호환 필터 (상위 덤프 → 하위 복원 시 미지원 구문 제거)
  if (( SRV_MAJOR > LOCAL_MAJOR && LOCAL_MAJOR > 0 )); then
    _filt="${DUMP_FILE}.filt"
    sed -E '/^SET transaction_timeout/d' "$DUMP_FILE" > "$_filt" && mv "$_filt" "$DUMP_FILE"
    echo "  호환 필터 (v${SRV_MAJOR}→v${LOCAL_MAJOR}): transaction_timeout 제거"
  fi

  echo "▶ 복사본 복원 → ${DB_NAME}"
  if ! PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USERNAME" -d "$DB_NAME" \
       -v ON_ERROR_STOP=0 -q -f "$DUMP_FILE" >/dev/null 2> >(sed -E "$_mask" >&2); then
    # 복원은 extension 등의 비치명 경고가 있어도 통과 가능 — ON_ERROR_STOP=0.
    echo "⚠ psql 복원 중 경고 (extension 등 non-fatal 가능 · 계속 진행)" >&2
  fi

  # 복원 후 행 수 비교 단언
  COPY_PROD=$(PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USERNAME" \
    -d "$DB_NAME" -t -c 'SELECT COUNT(*) FROM product;' 2>/dev/null | tr -d ' \n' || echo "0")
  COPY_REG=$(PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USERNAME" \
    -d "$DB_NAME" -t -c 'SELECT COUNT(*) FROM region;' 2>/dev/null | tr -d ' \n' || echo "0")
  echo "  복원 단언: 상품 ${COPY_PROD}/${ORIG_PROD} · 지역 ${COPY_REG}/${ORIG_REG}"
  if [[ "$COPY_PROD" != "$ORIG_PROD" ]] || [[ "$COPY_REG" != "$ORIG_REG" ]]; then
    echo "✗ 행 수 불일치 — product ${ORIG_PROD}→${COPY_PROD} · region ${ORIG_REG}→${COPY_REG}" >&2
    rm -f "$DUMP_FILE"
    exit 22
  fi

  rm -f "$DUMP_FILE"
fi

# ─── env ─────────────────────────────────────────────────────────────────────
export DATABASE_URL
export DB_HOST DB_PORT DB_USERNAME DB_PASSWORD
export DB_DATABASE="$DB_NAME"
export JWT_SECRET="${JWT_SECRET:-sim_jwt_secret_local}"
export COOKIE_SECRET="${COOKIE_SECRET:-sim_cookie_secret_local}"
export STORE_CORS="${STORE_CORS:-http://localhost:${PORT}}"
export ADMIN_CORS="${ADMIN_CORS:-http://localhost:${PORT},http://localhost:8095}"
export AUTH_CORS="${AUTH_CORS:-http://localhost:${PORT},http://localhost:8095}"
export NODE_ENV=development
export PORT
# R-STRP-3 설계심 시계: SIM_CLOCK_MODE=tick 이면 storeport 의 getNow() 가
# 테스트-제어 가능한 오프셋 시계를 쓰고 /admin/__sim/clock 라우트가 활성화된다.
# 운영 기본값은 비활성 — sim 은 항상 켜고 들어간다.
export SIM_CLOCK_MODE="${SIM_CLOCK_MODE:-tick}"

# 설계심 admin 계정 (proxy 가 /admin/__sim/* 호출 시 토큰 발급용).
# 운영 DB 아님: 포트별 1회성 test DB 안에서만 유효.
SIM_ADMIN_EMAIL="${SIM_ADMIN_EMAIL:-sim-admin+${PORT}@sim.local}"
SIM_ADMIN_PASSWORD="${SIM_ADMIN_PASSWORD:-SimAdminPass_${RUN_TS}}"

# ─── cleanup trap ────────────────────────────────────────────────────────────
MEDUSA_PID=""
_CLEANED=0
_cleanup() {
  [[ "${_CLEANED}" == "1" ]] && return
  _CLEANED=1
  local exit_code=$?
  echo ""
  echo "▶ cleanup (exit=$exit_code) · port=$PORT db=$DB_NAME"
  if [[ -n "$MEDUSA_PID" ]] && kill -0 "$MEDUSA_PID" 2>/dev/null; then
    # npm → cli → node 체인 전체 종료 (손자까지 재귀로 pkill -P 반복)
    _kill_tree() {
      local root="$1"
      local kids
      kids=$(pgrep -P "$root" 2>/dev/null || true)
      for k in $kids; do _kill_tree "$k"; done
      kill -TERM "$root" 2>/dev/null || true
    }
    _kill_tree "$MEDUSA_PID"
    sleep 1
    # 여전히 살아있는 descendant 가 있으면 KILL
    _kill_tree() {
      local root="$1"
      local kids
      kids=$(pgrep -P "$root" 2>/dev/null || true)
      for k in $kids; do _kill_tree "$k"; done
      kill -KILL "$root" 2>/dev/null || true
    }
    _kill_tree "$MEDUSA_PID"
  fi
  # worktree 디렉토리 경로를 포함한 잔존 node 프로세스 정리 (안전망)
  pkill -KILL -f "${WT_DIR}" 2>/dev/null || true
  # M3-1201-P: medusa develop 이 내부에서 spawn 한 `medusa start -p PORT --types`
  # 자식은 argv 에 worktree 경로가 없어 위 pkill 로 못 잡히는 케이스가 있다.
  # 포트 기반 패턴으로 추가 정리 (전역 유일해야 하는 이름).
  pkill -KILL -f "cli.js start -p ${PORT}" 2>/dev/null || true
  # 포트 점유 process 가 남아있으면 강제 종료
  if command -v lsof >/dev/null 2>&1; then
    lsof -ti ":$PORT" 2>/dev/null | xargs -r kill -9 2>/dev/null || true
    # M3-1201-P: 포트가 실제로 release 될 때까지 최대 10초 폴링.
    # 즉시 재실행 시 EADDRINUSE 재발 방지 (다음 run 의 medusa develop 이 좀비
    # 와 충돌해 health 는 좀비에 가고 login 은 끊긴 DB pool 로 실패하는 회귀).
    for _i in 1 2 3 4 5 6 7 8 9 10; do
      lsof -ti ":$PORT" -sTCP:LISTEN >/dev/null 2>&1 || break
      sleep 1
      lsof -ti ":$PORT" 2>/dev/null | xargs -r kill -9 2>/dev/null || true
    done
  fi
  PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USERNAME" -d postgres \
    -c "DROP DATABASE IF EXISTS ${DB_NAME} WITH (FORCE);" >/dev/null 2>&1 || true
  if (( KEEP_WT == 0 )); then
    git -C "$STOREPORT_MAIN" worktree remove --force "$WT_DIR" 2>/dev/null || true
    rm -rf "$WT_DIR" 2>/dev/null || true
  fi
  rm -f "$LOCK_FILE" 2>/dev/null || true
  # admin 토큰 사이드카도 정리 (test DB 와 수명 동일).
  rm -f "${HOME}/.hub-runner/sim-boot/p${PORT}-admin.json" 2>/dev/null || true
  rm -f "${HOME}/.hub-runner/sim-boot/p${PORT}-bootstrap.json" 2>/dev/null || true
  exit "$exit_code"
}
trap _cleanup EXIT INT TERM

# ─── migrate ─────────────────────────────────────────────────────────────────
cd "$WT_DIR/apps/commerce-core"

# node_modules 가 심볼릭이면 pnpm install 생략 (이미 캐시). 없으면 install.
if [[ ! -e node_modules/.pnpm ]] && [[ ! -L node_modules ]]; then
  echo "▶ pnpm install (worktree first-run)"
  pnpm install --frozen-lockfile 2>&1 | tail -5
fi

# M3-1201-P: 모든 medusa CLI 호출에 sim test DB 를 명시적 env 로 주입.
# `.env` 파일 (Kyu 로컬 개발용 DATABASE_URL 담김) 이 cwd 에 없어도 안전하지만,
# 혹시 CLI 가 process.cwd() 외 다른 경로에서 .env 를 읽어 들여도 explicit env 가
# 이깁니다 (dotenv.config 는 기존 env 를 override 하지 않지만, 어떤 경로의 .env 를
# 읽었는지 추적이 어려워 항상 명시적으로 주입). relay-worktree 환경에서는 특히
# worktree 생성 직전 Kyu shell 의 export 가 남아있을 수 있어 defense-in-depth.
MEDUSA_ENV=(
  env
  "DATABASE_URL=$DATABASE_URL"
  "DB_HOST=$DB_HOST" "DB_PORT=$DB_PORT" "DB_USERNAME=$DB_USERNAME" "DB_PASSWORD=$DB_PASSWORD"
  "DB_DATABASE=$DB_DATABASE"
  "JWT_SECRET=$JWT_SECRET" "COOKIE_SECRET=$COOKIE_SECRET"
  "STORE_CORS=$STORE_CORS" "ADMIN_CORS=$ADMIN_CORS" "AUTH_CORS=$AUTH_CORS"
  "NODE_ENV=$NODE_ENV" "PORT=$PORT"
  "SIM_CLOCK_MODE=$SIM_CLOCK_MODE"
)

echo "▶ 명시 env · DB_DATABASE=$DB_DATABASE"

# M2-1202-F: --skip-scripts 로 commerce-core 의 apps/commerce-core/src/migration-scripts/
# initial-data-seed.ts (EUR 리전·EUR/USD 가격 기본 상품) 자동 실행을 차단한다.
# 실제 운영 DB 는 migration-scripts seed 가 적용되지 않으므로 설계심도 그 상태를 그대로 재현
# (헌장 A1 "진짜 앱과 같게"). 이후 idr-seed.ts 의 ensureBaseSeed 가 깨끗한 DB 에
# IDR 리전을 만들고, bootstrap 의 /admin/regions?limit=1 이 자연히 IDR 로 귀결된다.
echo "▶ medusa db:migrate --skip-scripts"
if ! "${MEDUSA_ENV[@]}" npx --no-install medusa db:migrate --skip-scripts 2>&1 | tail -3; then
  echo "✗ migrate 실패" >&2
  exit 8
fi

# ─── seed ────────────────────────────────────────────────────────────────────
# M2-1202-G · devdb_copy 모드에서는 seed 생략 — 실 상품·지역·매장 설정이 이미 복사본 안.
#   register_session 은 아래 부트스트랩 단계에서 복사본의 open 세션을 닫고 새로 발행.
# fallback_seed 모드: 기존 idr-seed (IDR 상품 4종 + region + sales_channel + stock_location + register 1).
if [[ "$DATA_SOURCE_MODE" == "fallback_seed" ]]; then
  SEED_SRC="${SEED_SRC_OVERRIDE:-${SCRIPT_DIR}/../sim/apps/meros-pos-cd/seed/idr-seed.ts}"
  SEED_DST="$WT_DIR/apps/commerce-core/src/scripts/__sim-seed-tmp.ts"
  [[ -f "$SEED_SRC" ]] || { echo "✗ seed 원본 없음: $SEED_SRC" >&2; exit 9; }
  cp "$SEED_SRC" "$SEED_DST"

  echo "▶ seed (IDR 상품 4종 · region + sales_channel + stock_location + register 1)"
  if ! "${MEDUSA_ENV[@]}" npx --no-install medusa exec ./src/scripts/__sim-seed-tmp.ts 2>&1 | tail -5; then
    rm -f "$SEED_DST"
    echo "✗ seed 실패" >&2
    exit 10
  fi
  rm -f "$SEED_DST"
else
  echo "▶ seed 생략 (devdb_copy 모드 · 상품/지역/매장은 복사본에서 사용)"
fi

# ─── admin user (설계심 proxy 가 /admin/__sim/* 호출 시 토큰 발급용) ─────────
# `medusa user` CLI 는 user 레코드 + auth identity 생성 + app_metadata.user_id
# 링크까지 한 번에 처리 (node_modules/@medusajs/medusa/dist/commands/user.js).
echo "▶ admin user: ${SIM_ADMIN_EMAIL}"
if ! "${MEDUSA_ENV[@]}" npx --no-install medusa user --email "${SIM_ADMIN_EMAIL}" --password "${SIM_ADMIN_PASSWORD}" 2>&1 | tail -5; then
  echo "✗ admin user 생성 실패" >&2
  exit 13
fi

# M3-1201-P: user 가 실제로 sim test DB 에 들어갔는지 psql 로 검증.
# "User created successfully." 가 찍혀도 다른 DB (예: Kyu 로컬 개발 DB) 로 갔다면
# 아래 COUNT 는 0 이고, admin login 전에 명확히 실패를 보고합니다.
USER_COUNT=$(PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USERNAME" -d "$DB_NAME" -tAc \
  "SELECT COUNT(*) FROM public.\"user\" WHERE email='${SIM_ADMIN_EMAIL}';" 2>/dev/null || echo 0)
if [[ "$USER_COUNT" != "1" ]]; then
  echo "✗ sim test DB (${DB_NAME}) 에 admin user 미삽입 — DB 혼선 의심" >&2
  echo "  USER_COUNT=${USER_COUNT} (기대: 1)" >&2
  exit 19
fi
echo "  DB 검증 ✓ user 1 row in ${DB_NAME}"

# ─── medusa develop ──────────────────────────────────────────────────────────
echo "▶ medusa develop -p $PORT"
LOG_DIR="${HOME}/.hub-runner/logs/sim-boot"
mkdir -p "$LOG_DIR"
LOG_FILE="${LOG_DIR}/p${PORT}-${RUN_TS}.log"

( "${MEDUSA_ENV[@]}" npx --no-install medusa develop -p "$PORT" >>"$LOG_FILE" 2>&1 ) &
MEDUSA_PID=$!

# ─── health poll ─────────────────────────────────────────────────────────────
# /admin/users 는 비인증 시 401 반환 → listen 중이면 응답
echo "▶ health poll http://127.0.0.1:${PORT}/admin/users (401 대기)"
HEALTH_OK=0
for i in $(seq 1 180); do
  # medusa 가 죽었으면 바로 실패
  if ! kill -0 "$MEDUSA_PID" 2>/dev/null; then
    echo "✗ medusa develop 프로세스 사망 (log: $LOG_FILE)" >&2
    tail -30 "$LOG_FILE" >&2 || true
    exit 11
  fi
  code=$(curl -s -o /dev/null -w "%{http_code}" "http://127.0.0.1:${PORT}/admin/users" 2>/dev/null || echo 000)
  if [[ "$code" == "401" || "$code" == "200" ]]; then
    HEALTH_OK=1
    break
  fi
  sleep 1
done

if (( HEALTH_OK == 0 )); then
  echo "✗ health timeout 180s (log: $LOG_FILE)" >&2
  tail -40 "$LOG_FILE" >&2 || true
  exit 12
fi

# ─── admin login → 토큰 사이드카 파일 ────────────────────────────────────────
# proxy 가 /admin/__sim/* 호출 시 Authorization: Bearer <token> 주입용.
# 사이드카 경로 규약: $HOME/.hub-runner/sim-boot/p${PORT}-admin.json
#   { "port": 8093, "email": "...", "token": "...", "issued_at": "ISO" }
# proxy 측은 port 로 이 파일을 찾아 token 을 읽는다.
SIDECAR_DIR="${HOME}/.hub-runner/sim-boot"
mkdir -p "$SIDECAR_DIR"
SIDECAR_FILE="${SIDECAR_DIR}/p${PORT}-admin.json"

echo "▶ admin login → sidecar ${SIDECAR_FILE}"
LOGIN_BODY=$(printf '{"email":"%s","password":"%s"}' "${SIM_ADMIN_EMAIL}" "${SIM_ADMIN_PASSWORD}")
LOGIN_RESP=$(curl -sS -X POST -H 'Content-Type: application/json' \
  -d "$LOGIN_BODY" "http://127.0.0.1:${PORT}/auth/user/emailpass" 2>&1 || true)
ADMIN_TOKEN=$(printf '%s' "$LOGIN_RESP" | sed -n 's/.*"token":"\([^"]*\)".*/\1/p' | head -1)
if [[ -z "$ADMIN_TOKEN" ]]; then
  echo "✗ admin login 실패 — proxy 가 /admin/__sim/* 호출 불가" >&2
  echo "  resp: $LOGIN_RESP" >&2
  exit 14
fi
printf '{"port":%s,"email":"%s","token":"%s","issued_at":"%s"}\n' \
  "$PORT" "${SIM_ADMIN_EMAIL}" "$ADMIN_TOKEN" "$(date -u +%Y-%m-%dT%H:%M:%SZ)" \
  > "$SIDECAR_FILE"
chmod 600 "$SIDECAR_FILE"

# ─── 부트스트랩 사이드카 (M3-1201-I) ─────────────────────────────────────────
# 설계심 셸이 POS·CD iframe 을 띄우기 전, 앱이 "진짜 로그인·진짜 페어링" 상태로
# 시작하도록 실제 storeport API 로 받은 값들을 모아 기록한다. 매장 직원이 아침에
# 로그인·페어링해 두는 것과 동일.
#   - admin.token : 위 /auth/user/emailpass 가 발급한 JWT → POS 번들의 apiKey
#   - sales_channel_id · stock_location_id · region_id : /admin/* 조회(seed 적재 결과)
#   - register_session_id : /admin/register-sessions 조회 (sim-seed 가 open 세션 1개 생성)
#   - device_token : /admin/pos/loyalty/sessions 로 pair_code 발급 후
#                    /customer-display/pair 로 교환(실 앱 CD 와 동일 경로).
#   - 모두 진짜 API 만 — DB 직접 쓰기 없음.
AUTH_H=(-H "authorization: Bearer ${ADMIN_TOKEN}")
BOOT_FILE="${SIDECAR_DIR}/p${PORT}-bootstrap.json"

echo "▶ bootstrap 수집 (sales_channel · stock_location · region[idr] · register_session · device_token)"

SC_JSON=$(curl -sS "${AUTH_H[@]}" "http://127.0.0.1:${PORT}/admin/sales-channels?limit=1" 2>&1 || true)
SL_JSON=$(curl -sS "${AUTH_H[@]}" "http://127.0.0.1:${PORT}/admin/stock-locations?limit=1" 2>&1 || true)
# M2-1202-G · 지역은 currency=idr 로 선택 (첫 번째 아님).
#   복사본에 EUR·USD·IDR 여러 지역이 있어도 IDR 만 고른다. 없으면 fail-loud.
RG_JSON=$(curl -sS "${AUTH_H[@]}" "http://127.0.0.1:${PORT}/admin/regions?limit=50" 2>&1 || true)

# node -e 로 안전하게 JSON 파싱 (sed 는 {"id":"..."} 안의 특수문자 취약).
pick_id() {
  local body="$1" field="$2"
  node -e "try{const j=JSON.parse(process.argv[1]);const arr=j['$field']||[];process.stdout.write(arr[0]?.id||'')}catch{process.stdout.write('')}" "$body" 2>/dev/null
}
# M2-1202-G · 지역: currency_code='idr' 인 것 중 첫 번째. 없으면 ''.
pick_region_idr() {
  local body="$1"
  node -e "try{const j=JSON.parse(process.argv[1]);const arr=j.regions||[];const idr=arr.find(r=>String(r.currency_code||'').toLowerCase()==='idr');process.stdout.write(idr?.id||'')}catch{process.stdout.write('')}" "$body" 2>/dev/null
}
SALES_CHANNEL_ID=$(pick_id "$SC_JSON" sales_channels)
STOCK_LOCATION_ID=$(pick_id "$SL_JSON" stock_locations)
REGION_ID=$(pick_region_idr "$RG_JSON")

if [[ -z "$REGION_ID" ]]; then
  echo "✗ IDR 지역 없음 — currency_code='idr' 인 region 이 ${DATA_SOURCE_MODE} DB 에 없다. 조용히 다른 통화 선택 금지 (M2-1202-G)." >&2
  echo "  regions resp: ${RG_JSON:0:300}" >&2
  exit 15
fi
if [[ -z "$SALES_CHANNEL_ID" || -z "$STOCK_LOCATION_ID" ]]; then
  echo "✗ sales_channel / stock_location 조회 실패 — sales_channel=${SALES_CHANNEL_ID} stock_location=${STOCK_LOCATION_ID}" >&2
  echo "  sales_channels resp: ${SC_JSON:0:200}" >&2
  echo "  stock_locations resp: ${SL_JSON:0:200}" >&2
  exit 15
fi

# M2-1202-G · register_session:
#   fallback_seed 모드: seed 가 이미 open 세션 1개를 만들어 뒀음 — 그대로 조회해 사용.
#   devdb_copy 모드: 복사본의 기존 open 세션(들)에 의존하지 않고, 설계심 기기 전용으로
#     새 register_session 을 POST 로 발행한다. 이유: 개발 DB 의 Kyu iPad 세션 행을
#     bootstrap 이 재사용하지 않도록(복사본 안이라 간섭 없지만 "새 페어링" 규약 유지).
if [[ "$DATA_SOURCE_MODE" == "devdb_copy" ]]; then
  # 복사본 안의 기존 open 세션 close — POST /admin/register-sessions 가 409 를 내는 것을 피함.
  STALE_RS=$(curl -sS "${AUTH_H[@]}" \
    "http://127.0.0.1:${PORT}/admin/register-sessions?stock_location_id=$(printf '%s' "$STOCK_LOCATION_ID" | sed 's/ /%20/g')&status=open" 2>&1 || true)
  STALE_IDS=$(node -e "try{const j=JSON.parse(process.argv[1]);const arr=j.register_sessions||[];process.stdout.write(arr.map(r=>r.id).join(' '))}catch{process.stdout.write('')}" "$STALE_RS" 2>/dev/null)
  for rid in $STALE_IDS; do
    curl -sS -X POST "${AUTH_H[@]}" -H 'content-type: application/json' \
      -d '{"declared_cash":0,"note":"sim-boot devdb_copy: auto-close stale open session"}' \
      "http://127.0.0.1:${PORT}/admin/register-sessions/${rid}/close" >/dev/null 2>&1 || true
  done
  # 신 세션 발행.
  NEW_RS_BODY=$(printf '{"stock_location_id":"%s","sales_channel_id":"%s","opening_float":0,"opener_nickname":"sim-%s"}' \
    "$STOCK_LOCATION_ID" "$SALES_CHANNEL_ID" "$PORT")
  NEW_RS_RESP=$(curl -sS -X POST "${AUTH_H[@]}" -H 'content-type: application/json' \
    -d "$NEW_RS_BODY" "http://127.0.0.1:${PORT}/admin/register-sessions" 2>&1 || true)
  REGISTER_SESSION_ID=$(node -e "try{const j=JSON.parse(process.argv[1]);process.stdout.write(j.register_session?.id||j.id||'')}catch{process.stdout.write('')}" "$NEW_RS_RESP" 2>/dev/null)
  if [[ -z "$REGISTER_SESSION_ID" ]]; then
    echo "✗ register_session (devdb_copy 신 발행) 실패" >&2
    echo "  resp: ${NEW_RS_RESP:0:300}" >&2
    exit 16
  fi
  echo "  devdb_copy: stale close ${STALE_IDS:-없음} · 신 register_session=${REGISTER_SESSION_ID}"
else
  RS_JSON=$(curl -sS "${AUTH_H[@]}" \
    "http://127.0.0.1:${PORT}/admin/register-sessions?stock_location_id=$(printf '%s' "$STOCK_LOCATION_ID" | sed 's/ /%20/g')&status=open" 2>&1 || true)
  REGISTER_SESSION_ID=$(pick_id "$RS_JSON" register_sessions)
  if [[ -z "$REGISTER_SESSION_ID" ]]; then
    echo "✗ register_session (open) 조회 실패 — fallback_seed 는 seed 가 open 1개 생성 기대" >&2
    echo "  resp: ${RS_JSON:0:200}" >&2
    exit 16
  fi
fi

# pair_code 발급 (admin 토큰 필요)
PAIR_BODY=$(printf '{"register_session_id":"%s"}' "$REGISTER_SESSION_ID")
PAIR_RESP=$(curl -sS -X POST "${AUTH_H[@]}" -H 'content-type: application/json' \
  -d "$PAIR_BODY" "http://127.0.0.1:${PORT}/admin/pos/loyalty/sessions" 2>&1 || true)
PAIR_CODE=$(node -e "try{process.stdout.write(JSON.parse(process.argv[1]).pair_code||'')}catch{process.stdout.write('')}" "$PAIR_RESP" 2>/dev/null)
if [[ -z "$PAIR_CODE" ]]; then
  echo "✗ pair_code 발급 실패 (admin/pos/loyalty/sessions)" >&2
  echo "  resp: ${PAIR_RESP:0:200}" >&2
  exit 17
fi

# pair_code → device_token (CD 앱과 동일 엔드포인트, 비인증)
CD_BODY=$(printf '{"code":"%s"}' "$PAIR_CODE")
CD_RESP=$(curl -sS -X POST -H 'content-type: application/json' \
  -d "$CD_BODY" "http://127.0.0.1:${PORT}/customer-display/pair" 2>&1 || true)
DEVICE_TOKEN=$(node -e "try{process.stdout.write(JSON.parse(process.argv[1]).device_token||'')}catch{process.stdout.write('')}" "$CD_RESP" 2>/dev/null)
if [[ -z "$DEVICE_TOKEN" ]]; then
  echo "✗ device_token 교환 실패 (customer-display/pair)" >&2
  echo "  resp: ${CD_RESP:0:200}" >&2
  exit 18
fi

SIM_ADMIN_EMAIL="$SIM_ADMIN_EMAIL" ADMIN_TOKEN="$ADMIN_TOKEN" \
  SALES_CHANNEL_ID="$SALES_CHANNEL_ID" STOCK_LOCATION_ID="$STOCK_LOCATION_ID" \
  REGION_ID="$REGION_ID" REGISTER_SESSION_ID="$REGISTER_SESSION_ID" \
  DEVICE_TOKEN="$DEVICE_TOKEN" BOOT_FILE="$BOOT_FILE" PORT="$PORT" \
  DATA_SOURCE_MODE="$DATA_SOURCE_MODE" DATA_SOURCE_LABEL="$DATA_SOURCE_LABEL" \
  DUMP_SECONDS="${DUMP_SECONDS:-}" DUMP_BYTES="${DUMP_BYTES:-}" \
  node -e '
const fs = require("fs");
const data = {
  port: Number(process.env.PORT),
  issued_at: new Date().toISOString(),
  admin: { email: process.env.SIM_ADMIN_EMAIL, token: process.env.ADMIN_TOKEN },
  seed: {
    sales_channel_id: process.env.SALES_CHANNEL_ID,
    stock_location_id: process.env.STOCK_LOCATION_ID,
    region_id: process.env.REGION_ID,
    register_session_id: process.env.REGISTER_SESSION_ID,
  },
  cd: { device_token: process.env.DEVICE_TOKEN },
  data_source: {
    mode: process.env.DATA_SOURCE_MODE,
    label: process.env.DATA_SOURCE_LABEL,
    dump_seconds: process.env.DUMP_SECONDS ? Number(process.env.DUMP_SECONDS) : null,
    dump_bytes: process.env.DUMP_BYTES ? Number(process.env.DUMP_BYTES) : null,
  },
};
fs.writeFileSync(process.env.BOOT_FILE, JSON.stringify(data, null, 2) + "\n");
fs.chmodSync(process.env.BOOT_FILE, 0o600);
' 2>&1
echo "  bootstrap 사이드카: $BOOT_FILE"

# 최종 신호
echo "READY $PORT $SHA7"
echo "  log: $LOG_FILE"
echo "  db:  $DB_NAME"
echo "  wt:  $WT_DIR"
echo "  admin-sidecar: $SIDECAR_FILE"

# ─── wait ────────────────────────────────────────────────────────────────────
# 포그라운드 유지 (sim 셸이 SIGTERM 보낼 때까지).
wait "$MEDUSA_PID"
