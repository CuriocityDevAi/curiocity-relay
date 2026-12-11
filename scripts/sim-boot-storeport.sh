#!/usr/bin/env bash
# M0-1201-F · R-STRP-1 · M3-1203-C(P-4) · 설계심용 storeport 어댑터.
#
# 어댑터 책임: medusa worktree · admin 발급 · READY · cleanup trap 만 수행.
# 데이터 출처 결정·fallback·region 선택 규약은 sim/apps/meros-pos-cd/manifest.yaml
# (P-2) 에 선언돼 있고, scripts/sim-boot.sh (P-3) 가 SIM_DATA_SELECT_RULE ·
# SIM_APP_FIXTURES 로 export 한다. 직접 호출 경로(sim-try.sh) 는 매니페스트 1회
# 읽어 self-bootstrap.
#
# 데이터 출처 모드(SIM_DATA_SELECT_RULE):
#   env_file_exists_then_devdb_copy_else_fallback_seed
#     파일 있음 → devdb_copy: pg_dump(읽기만) → 시험 DB 복원 → 브랜치 migrate 만 적용
#                 (개발 DB migrate 금지) → seed 생략 → SIM_APP_FIXTURES.region 기준 지역 선택
#                 → 새 register_session 발행.
#     파일 없음 → fallback_seed: 깨끗한 DB + 앱 seed · 셸 머리 "개발 DB 복사 아님" 배지.
#   어떤 모드든 DEV_DATABASE_URL 은 로그/stdout/사이드카/리포트에 노출 금지(마스킹).
#
# 사용법:
#   sim-boot-storeport.sh --port 8093 --db-tag sim [--ref origin/main]
#
# 옵션:
#   --port  <n>                  BE 포트 (허용: 8089 8090 8091 8092 8093 8094 8096 8097 · 8095 는 설계심 셸)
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
#   - 동시 기동 상한: 허브 3개 · 상시(SIM_BOOT_POOL=always-on) 2개 별도 (lock 파일 수 기준).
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

# 허용 storeport 포트 목록 — 배정표(docs/ports.md) 기준 · 한 곳에서 관리
# R0:8089 M1:8090 M2:8091 M3:8092 M0:8093 Kyu:8094 · 기존 8096 8097 유지
ALLOWED_SP_PORTS=(8089 8090 8091 8092 8093 8094 8096 8097)

# 허용 포트 검사
if [[ "$PORT" == "8095" ]]; then
  echo "✗ 8095 는 설계심 셸 전용 · storeport 백엔드로 쓸 수 없음" >&2; exit 2
fi
_port_ok=0
for _p in "${ALLOWED_SP_PORTS[@]}"; do [[ "$_p" == "$PORT" ]] && { _port_ok=1; break; }; done
if (( _port_ok == 0 )); then
  echo "✗ port $PORT 는 sim 범위(${ALLOWED_SP_PORTS[*]}) 가 아님" >&2; exit 2
fi

# 동시 상한 3개 — lock 파일 방식 (ps grep 은 argv 오인 집계 위험).
LOCK_DIR="${TMPDIR:-/tmp}/sim-boot-storeport.locks"
mkdir -p "$LOCK_DIR"
for f in "$LOCK_DIR"/*.pid; do
  [[ -f "$f" ]] || continue
  pid=$(cat "$f" 2>/dev/null || echo "")
  if [[ -z "$pid" ]] || ! kill -0 "$pid" 2>/dev/null; then
    rm -f "$f"
  fi
done
# M2-1211-G R1: 상시 서버(Air · SIM_BOOT_POOL=always-on)는 별도 풀(ao-p<port>.pid · 상한 2 =
# blue/green 전환 중 2개)로 센다 → 허브 동시 상한 3 을 잠식하지 않는다.
if [[ "${SIM_BOOT_POOL:-}" == always-on ]]; then
  LOCK_PREFIX="ao-p"; POOL_CAP=2; POOL_NAME="상시"
else
  LOCK_PREFIX="p"; POOL_CAP=3; POOL_NAME="허브"
fi
active_boots=$(ls "$LOCK_DIR"/${LOCK_PREFIX}[0-9]*.pid 2>/dev/null | wc -l | tr -d ' ')
if (( active_boots >= POOL_CAP )); then
  echo "✗ sim-boot-storeport ${POOL_NAME} 동시 상한(${POOL_CAP}) 초과 — 현재 ${active_boots}개 가동 중 · 먼저 하나 종료" >&2
  ls "$LOCK_DIR"/${LOCK_PREFIX}[0-9]*.pid 2>/dev/null >&2 || true
  exit 3
fi
# 포트 충돌 (같은 포트로 이미 떠있나 · 두 풀 모두 확인)
for _lf in "$LOCK_DIR/p${PORT}.pid" "$LOCK_DIR/ao-p${PORT}.pid"; do
  if [[ -f "$_lf" ]]; then
    echo "✗ port ${PORT} 는 이미 보트 중 (lock: $_lf)" >&2
    exit 3
  fi
done
# M3-1201-P: 이전 run 의 좀비 medusa 가 포트를 잡고 있으면 신규 run 의 health poll 이
# 좀비에 가서 통과하고 admin login 이 끊긴 DB pool 에 가서 실패. 이름 패턴으로 선제 정리.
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
LOCK_FILE="$LOCK_DIR/${LOCK_PREFIX}${PORT}.pid"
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

# P-4 · sim-boot.sh(P-3) 미경유 직접 호출 경로(sim-try.sh) 는 매니페스트 1회 읽어 self-bootstrap.
if [[ -z "${SIM_DATA_SELECT_RULE:-}" || -z "${SIM_APP_FIXTURES:-}" ]]; then
  _MANIFEST_TOOL=(node "${SCRIPT_DIR}/../sim/core/loop/manifest.mjs" "${SIM_APP_ID}")
  : "${SIM_DATA_SELECT_RULE:=$("${_MANIFEST_TOOL[@]}" --field data_source.select.rule 2>/dev/null || true)}"
  : "${SIM_APP_FIXTURES:=$("${_MANIFEST_TOOL[@]}" --field app_fixtures 2>/dev/null || true)}"
  export SIM_DATA_SELECT_RULE SIM_APP_FIXTURES
fi

# 데이터 출처 모드 — 매니페스트 선언 rule 만 분기. 알 수 없는 rule 은 fail-loud.
DEV_DB_ENV_FILE="${HOME}/.curiocity/dev-db.env"
DATA_SOURCE_MODE="fallback_seed"
DATA_SOURCE_LABEL="개발 DB 복사 아님 — 시험 상품"
DEV_DATABASE_URL=""
DUMP_SECONDS=""
DUMP_BYTES=""
case "${SIM_DATA_SELECT_RULE:-env_file_exists_then_devdb_copy_else_fallback_seed}" in
  env_file_exists_then_devdb_copy_else_fallback_seed)
    if [[ -f "$DEV_DB_ENV_FILE" ]]; then
      perms=$(stat -f '%OLp' "$DEV_DB_ENV_FILE" 2>/dev/null || stat -c '%a' "$DEV_DB_ENV_FILE" 2>/dev/null || echo "")
      [[ "$perms" == "600" ]] || { echo "✗ ${DEV_DB_ENV_FILE} 권한이 600 이 아님 (현재: ${perms}) — chmod 600 필요" >&2; exit 20; }
      DEV_DATABASE_URL=$(grep -E '^DEV_DATABASE_URL=' "$DEV_DB_ENV_FILE" | head -1 | sed 's/^DEV_DATABASE_URL=//; s/^"//; s/"$//')
      [[ -n "$DEV_DATABASE_URL" ]] && { DATA_SOURCE_MODE="devdb_copy"; DATA_SOURCE_LABEL="개발 DB 복사"; }
    fi
    ;;
  *) echo "✗ 알 수 없는 SIM_DATA_SELECT_RULE='$SIM_DATA_SELECT_RULE' — 매니페스트 data_source.select.rule 확인" >&2; exit 20 ;;
esac
echo "▶ data source mode: $DATA_SOURCE_MODE  (rule=$SIM_DATA_SELECT_RULE)"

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
# M3-1203-N · storeport origin/main 과 비교 — 배지가 stale 표시할 때 씀.
STOREPORT_ORIGIN_SHA7=$(git -C "$WT_DIR" rev-parse --short=7 origin/main 2>/dev/null || echo "$SHA7")
if [[ "$SHA7" == "$STOREPORT_ORIGIN_SHA7" ]]; then STOREPORT_STALE=false; else STOREPORT_STALE=true; fi
echo "  HEAD = $SHA7 (origin/main=$STOREPORT_ORIGIN_SHA7 · stale=$STOREPORT_STALE)"

# node_modules 심볼릭(캐시 재사용). .medusa 는 제외 — ref 가 더 최신이면 새 route 누락 위험.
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

# devdb_copy: pg_dump(읽기만 · URL 마스킹 · 서버 메이저에 맞는 pg_dump · 하위 복원 시 호환 필터).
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

# ─── W-5 Xendit 테스트 키 로드 ───────────────────────────────────────────────
# storeport 복사본 env 에만 주입 · 값은 로그·리포트에 출력 금지.
_XENDIT_ENV_FILE="${HOME}/.curiocity/xendit-test.env"
XENDIT_SECRET_KEY=""
XENDIT_WEBHOOK_TOKEN=""
if [[ ! -f "$_XENDIT_ENV_FILE" ]]; then
  echo "ℹ Xendit 테스트 키 없음 — QRIS 비활성"
else
  _xperms=$(stat -f '%OLp' "$_XENDIT_ENV_FILE" 2>/dev/null || stat -c '%a' "$_XENDIT_ENV_FILE" 2>/dev/null || echo "")
  if [[ "$_xperms" != "600" ]]; then
    echo "✗ ${_XENDIT_ENV_FILE} 권한 600 아님 — QRIS 비활성 (chmod 600 필요)" >&2
  else
    echo "✓ xendit-test.env present=yes"
    XENDIT_SECRET_KEY=$(grep -E '^XENDIT_SECRET_KEY=' "$_XENDIT_ENV_FILE" | head -1 | sed 's/^XENDIT_SECRET_KEY=//; s/^"//; s/"$//' || true)
    XENDIT_WEBHOOK_TOKEN=$(grep -E '^XENDIT_WEBHOOK_TOKEN=' "$_XENDIT_ENV_FILE" | head -1 | sed 's/^XENDIT_WEBHOOK_TOKEN=//; s/^"//; s/"$//' || true)
  fi
fi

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
  # 잔존 node 정리 (worktree 경로 + medusa start -p 패턴 · M3-1201-P 좀비 방지).
  pkill -KILL -f "${WT_DIR}" 2>/dev/null || true
  pkill -KILL -f "cli.js start -p ${PORT}" 2>/dev/null || true
  if command -v lsof >/dev/null 2>&1; then
    lsof -ti ":$PORT" 2>/dev/null | xargs -r kill -9 2>/dev/null || true
    # 포트 release 최대 10초 폴링 — 즉시 재실행 시 EADDRINUSE 재발 방지.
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
  # M1-1207-J: sim-procs 기록 파일 정리 (storeport cleanup 이 정상 발동 시).
  if [[ -n "${HUB_RUNNER_HUB:-}" ]]; then
    _sp_procs_file="${HUB_RUNNER_SIM_PROCS_DIR:-${HOME}/.hub-runner/sim-procs}/${HUB_RUNNER_HUB}-sp${PORT}.json"
    rm -f "$_sp_procs_file" 2>/dev/null || true
  fi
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

# M3-1201-P: 모든 medusa CLI 호출에 sim test DB 를 명시 env 로 주입 (상위 .env 오염 방지).
MEDUSA_ENV=(
  env
  "DATABASE_URL=$DATABASE_URL"
  "DB_HOST=$DB_HOST" "DB_PORT=$DB_PORT" "DB_USERNAME=$DB_USERNAME" "DB_PASSWORD=$DB_PASSWORD"
  "DB_DATABASE=$DB_DATABASE"
  "JWT_SECRET=$JWT_SECRET" "COOKIE_SECRET=$COOKIE_SECRET"
  "STORE_CORS=$STORE_CORS" "ADMIN_CORS=$ADMIN_CORS" "AUTH_CORS=$AUTH_CORS"
  "NODE_ENV=$NODE_ENV" "PORT=$PORT"
  "SIM_CLOCK_MODE=$SIM_CLOCK_MODE"
  "XENDIT_SECRET_KEY=$XENDIT_SECRET_KEY"
  "XENDIT_WEBHOOK_TOKEN=$XENDIT_WEBHOOK_TOKEN"
)

echo "▶ 명시 env · DB_DATABASE=$DB_DATABASE"

# M2-1202-F: --skip-scripts — commerce-core 의 initial-data-seed.ts(EUR 기본값) 자동 실행 차단.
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
  # M0-1212-A: seed 상품 사진 디렉토리 (idr-seed.ts 가 읽어 data URI 로 박음)
  export SIM_SEED_IMG_DIR="${SIM_SEED_IMG_DIR:-$(cd "$(dirname "$SEED_SRC")" && pwd)/img}"
  [[ -d "$SIM_SEED_IMG_DIR" ]] || { echo "✗ seed 이미지 디렉토리 없음: $SIM_SEED_IMG_DIR" >&2; exit 9; }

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
echo "▶ admin user: ${SIM_ADMIN_EMAIL}"
if ! "${MEDUSA_ENV[@]}" npx --no-install medusa user --email "${SIM_ADMIN_EMAIL}" --password "${SIM_ADMIN_PASSWORD}" 2>&1 | tail -5; then
  echo "✗ admin user 생성 실패" >&2
  exit 13
fi

# M3-1201-P: user 가 실제로 sim test DB 에 들어갔는지 검증 (DB 혼선 조기 포착).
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

# M1-1207-J: sim-procs 기록 — 러너가 허브 종료 때 이 허브 소유 medusa 를 정리할 수 있게.
# HUB_RUNNER_HUB 가 없으면(Kyu 직접 호출) skip.
_SIM_PROCS_HUB="${HUB_RUNNER_HUB:-}"
_SIM_PROCS_DIR="${HUB_RUNNER_SIM_PROCS_DIR:-${HOME}/.hub-runner/sim-procs}"
if [[ -n "$_SIM_PROCS_HUB" ]]; then
  mkdir -p "$_SIM_PROCS_DIR" 2>/dev/null || true
  _SP_PROCS_FILE="${_SIM_PROCS_DIR}/${_SIM_PROCS_HUB}-sp${PORT}.json"
  _now_ts=$(date -u +%Y-%m-%dT%H:%M:%SZ 2>/dev/null || echo "")
  cat > "$_SP_PROCS_FILE" <<EOF
{
  "hub": "${_SIM_PROCS_HUB}",
  "sp_port": "${PORT}",
  "sim_port": "",
  "started_at": "${_now_ts}",
  "source": "sim-boot-storeport.sh",
  "pids": {
    "medusa": ${MEDUSA_PID}
  }
}
EOF
  chmod 600 "$_SP_PROCS_FILE" 2>/dev/null || true
fi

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

# ─── admin login → 토큰 사이드카 ─ proxy 가 /admin/__sim/* 호출 시 Bearer 주입용 ─────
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

# ─── 부트스트랩 사이드카 (M3-1201-I) · 실 storeport API 로 받은 로그인·페어링 상태값 ────
AUTH_H=(-H "authorization: Bearer ${ADMIN_TOKEN}")
BOOT_FILE="${SIDECAR_DIR}/p${PORT}-bootstrap.json"

echo "▶ bootstrap 수집 (sales_channel · stock_location · region · register_session · device_token)"
SC_JSON=$(curl -sS "${AUTH_H[@]}" "http://127.0.0.1:${PORT}/admin/sales-channels?limit=1" 2>&1 || true)
SL_JSON=$(curl -sS "${AUTH_H[@]}" "http://127.0.0.1:${PORT}/admin/stock-locations?limit=1" 2>&1 || true)
RG_JSON=$(curl -sS "${AUTH_H[@]}" "http://127.0.0.1:${PORT}/admin/regions?limit=50" 2>&1 || true)

pick_id() {
  local body="$1" field="$2"
  node -e "try{const j=JSON.parse(process.argv[1]);const arr=j['$field']||[];process.stdout.write(arr[0]?.id||'')}catch{process.stdout.write('')}" "$body" 2>/dev/null
}
# P-4 · region 선택: SIM_APP_FIXTURES.region.{pick_by,value,fail_if_missing} 규약 소비.
# 매니페스트 파서가 트레일링 '# ...' 주석을 제거하지 못하므로 여기서 벗긴다.
pick_region_from_fixtures() {
  local body="$1" fixtures="$2"
  node -e '
(() => {
  try {
    const strip = (s) => String(s==null?"":s).replace(/\s+#.*$/, "").trim();
    const f = (JSON.parse(process.argv[2]||"{}").region) || {};
    const by  = strip(f.pick_by).toLowerCase();
    const val = strip(f.value).toLowerCase();
    if (!by || !val) { process.stdout.write(""); return; }
    const arr = (JSON.parse(process.argv[1]||"{}").regions) || [];
    const hit = arr.find(r => String(r[by]||"").toLowerCase() === val);
    process.stdout.write(hit?.id || "");
  } catch { process.stdout.write(""); }
})();
' "$body" "$fixtures" 2>/dev/null
}
SALES_CHANNEL_ID=$(pick_id "$SC_JSON" sales_channels)
STOCK_LOCATION_ID=$(pick_id "$SL_JSON" stock_locations)
REGION_ID=$(pick_region_from_fixtures "$RG_JSON" "$SIM_APP_FIXTURES")

if [[ -z "$REGION_ID" ]]; then
  echo "✗ region 선택 실패 — SIM_APP_FIXTURES.region 기준에 맞는 /admin/regions 항목 없음 (DB=${DATA_SOURCE_MODE})" >&2
  echo "  fixtures: ${SIM_APP_FIXTURES:0:200}" >&2
  echo "  regions resp: ${RG_JSON:0:300}" >&2
  exit 15
fi
if [[ -z "$SALES_CHANNEL_ID" || -z "$STOCK_LOCATION_ID" ]]; then
  echo "✗ sales_channel / stock_location 조회 실패 — sales_channel=${SALES_CHANNEL_ID} stock_location=${STOCK_LOCATION_ID}" >&2
  echo "  sales_channels resp: ${SC_JSON:0:200}" >&2
  echo "  stock_locations resp: ${SL_JSON:0:200}" >&2
  exit 15
fi

# register_session: fallback_seed = seed 가 만든 open 1 재사용 · devdb_copy = stale close + 신 발행.
if [[ "$DATA_SOURCE_MODE" == "devdb_copy" ]]; then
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
  STOREPORT_SHA7="$SHA7" STOREPORT_ORIGIN_SHA7="$STOREPORT_ORIGIN_SHA7" \
  STOREPORT_STALE="$STOREPORT_STALE" \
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
  storeport: {
    sha7: process.env.STOREPORT_SHA7 || null,
    origin_sha7: process.env.STOREPORT_ORIGIN_SHA7 || null,
    stale: process.env.STOREPORT_STALE === "true",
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
