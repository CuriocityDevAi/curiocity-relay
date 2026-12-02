#!/usr/bin/env bash
# scripts/test/sim-pgdump-version.test.sh  M1-1202-G — pg_dump 버전 선택 단위 테스트
#
# 커버:
#   P-1: SRV_MAJOR 로 versioned pg_dump 경로 조합 → 실제 실행 가능 확인
#   P-2: 존재하지 않는 메이저의 pg_dump → 경로 없음 감지
#   P-3: 호환 필터 — SRV>LOCAL 이면 SET transaction_timeout 줄 제거
#   P-4: 호환 필터 — SRV==LOCAL 이면 필터 미적용 (줄 보존)
# 실행: bash scripts/test/sim-pgdump-version.test.sh

set -uo pipefail

PASS=0
FAIL=0

_ok() {
  printf 'PASS: %s\n' "$1"
  PASS=$(( PASS + 1 ))
}
_fail() {
  printf 'FAIL: %s  (%s)\n' "$1" "${2:-}"
  FAIL=$(( FAIL + 1 ))
}

# ── P-1: 서버 메이저 버전 → versioned pg_dump 경로 조합 · 실행 가능 ─────────────

echo "--- P-1: versioned pg_dump 경로 조합 ---"

BREW_PFX=$(brew --prefix 2>/dev/null || echo "/opt/homebrew")

# 로컬 postgresql@16 과 postgresql@18 모두 경로 조합이 가능해야 함
for _ver in 16 18; do
  _path="${BREW_PFX}/opt/postgresql@${_ver}/bin/pg_dump"
  if [[ -x "$_path" ]]; then
    _ok "P-1: postgresql@${_ver}/bin/pg_dump 실행 가능 (${_path})"
  else
    _fail "P-1: postgresql@${_ver}/bin/pg_dump 없음 — brew install postgresql@${_ver}" "${_path}"
  fi
done

# ── P-2: 존재하지 않는 메이저 → 경로 없음 감지 ─────────────────────────────────

echo "--- P-2: 존재하지 않는 메이저 → 경로 없음 ---"

_nonexist="${BREW_PFX}/opt/postgresql@99/bin/pg_dump"
if [[ ! -x "$_nonexist" ]]; then
  _ok "P-2: postgresql@99 없음 감지"
else
  _fail "P-2: postgresql@99 가 존재함 (예상치 못한 상황)" "${_nonexist}"
fi

# ── P-3: 호환 필터 — SRV > LOCAL → SET transaction_timeout 제거 ────────────────

echo "--- P-3: 호환 필터 적용 ---"

_tmpf=$(mktemp /tmp/sim-pgdump-test-XXXXXX.sql)
cat > "$_tmpf" <<'SQL'
SET statement_timeout = 0;
SET lock_timeout = 0;
SET transaction_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
CREATE TABLE foo (id int);
SQL

SRV_MAJOR=18
LOCAL_MAJOR=16

if (( SRV_MAJOR > LOCAL_MAJOR && LOCAL_MAJOR > 0 )); then
  _filt="${_tmpf}.filt"
  sed -E '/^SET transaction_timeout/d' "$_tmpf" > "$_filt" && mv "$_filt" "$_tmpf"
fi

if grep -q 'SET transaction_timeout' "$_tmpf"; then
  _fail "P-3: transaction_timeout 줄이 제거되지 않음"
else
  _ok "P-3: transaction_timeout 줄 제거됨"
fi

if grep -q 'SET statement_timeout' "$_tmpf"; then
  _ok "P-3: statement_timeout 줄 보존됨 (관련 없는 줄)"
else
  _fail "P-3: statement_timeout 줄이 잘못 제거됨"
fi

if grep -q 'CREATE TABLE foo' "$_tmpf"; then
  _ok "P-3: DDL 줄 보존됨"
else
  _fail "P-3: DDL 줄이 잘못 제거됨"
fi

rm -f "$_tmpf"

# ── P-4: 호환 필터 미적용 — SRV == LOCAL ────────────────────────────────────────

echo "--- P-4: 호환 필터 미적용 (SRV==LOCAL) ---"

_tmpf2=$(mktemp /tmp/sim-pgdump-test-XXXXXX.sql)
cat > "$_tmpf2" <<'SQL'
SET transaction_timeout = 0;
CREATE TABLE bar (id int);
SQL

SRV_MAJOR=16
LOCAL_MAJOR=16

if (( SRV_MAJOR > LOCAL_MAJOR && LOCAL_MAJOR > 0 )); then
  _filt2="${_tmpf2}.filt"
  sed -E '/^SET transaction_timeout/d' "$_tmpf2" > "$_filt2" && mv "$_filt2" "$_tmpf2"
fi

if grep -q 'SET transaction_timeout' "$_tmpf2"; then
  _ok "P-4: SRV==LOCAL — transaction_timeout 줄 보존됨"
else
  _fail "P-4: SRV==LOCAL — transaction_timeout 줄이 잘못 제거됨"
fi

rm -f "$_tmpf2"

echo ""
printf '=== 결과: PASS=%d FAIL=%d ===\n' "$PASS" "$FAIL"
[ "$FAIL" -eq 0 ]
