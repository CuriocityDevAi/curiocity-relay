#!/usr/bin/env bash
# scripts/test/sim-tunnel.test.sh  M2-1203-L — sim-tunnel.sh 백그라운드 시작·정리 테스트
#
# 커버:
#   T-1: 가짜 cloudflared 로 --background 시작 → PID 파일 생성 · 프로세스 살아 있음
#   T-2: 살아 있는 PID → 재사용 (exit 0 · 새 프로세스 미생성)
#   T-3: --stop → 프로세스 종료 · PID 파일 삭제 · 고아 0
#   T-4: 죽은 PID 파일 → 정리 후 재시작
# 실행: bash scripts/test/sim-tunnel.test.sh

set -uo pipefail

PASS=0
FAIL=0

_ok()   { printf 'PASS: %s\n' "$1"; PASS=$(( PASS + 1 )); }
_fail() { printf 'FAIL: %s  (%s)\n' "$1" "${2:-}"; FAIL=$(( FAIL + 1 )); }

# ── 환경 준비: 가짜 cloudflared 바이너리 생성 ──────────────────────────────
FAKE_DIR=$(mktemp -d /tmp/sim-tunnel-test-XXXXXX)
FAKE_CF="${FAKE_DIR}/cloudflared"

# 가짜 cloudflared: --version → 버전 출력 · tunnel list → 터널 이름 출력 · tunnel run → sleep 대기
cat > "$FAKE_CF" <<'FAKE'
#!/usr/bin/env bash
case "$1" in
  --version)
    echo "cloudflared version 2024.0.0-fake (built 2024-01-01)"
    exit 0
    ;;
  tunnel)
    case "$2" in
      list)
        printf 'ID                                   NAME       CREATED              CONNECTIONS\n'
        printf 'aaaaaaaa-0000-0000-0000-000000000000 sim-hook   2024-01-01T00:00:00Z 0\n'
        exit 0
        ;;
      --config)
        # tunnel --config <file> run <name> → 백그라운드 호출 대상 · sleep 으로 살아 있음 모사
        exec sleep 300
        ;;
    esac
    ;;
esac
exit 1
FAKE
chmod +x "$FAKE_CF"

# 가짜 cloudflared 를 PATH 앞에 삽입
export PATH="${FAKE_DIR}:${PATH}"

# PID 파일 경로 격리 (테스트용 임시 경로)
ORIG_HOME="$HOME"
export HOME="${FAKE_DIR}/home"
mkdir -p "${HOME}/.hub-runner/sim-boot"
mkdir -p "${HOME}/.cloudflared"

SCRIPT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)/sim-tunnel.sh"
PID_FILE="${HOME}/.hub-runner/sim-boot/tunnel.pid"

cleanup() {
  # 테스트 중 남은 프로세스 정리
  if [[ -f "$PID_FILE" ]]; then
    _p="$(cat "$PID_FILE" 2>/dev/null || true)"
    [[ -n "$_p" ]] && kill "$_p" 2>/dev/null || true
    rm -f "$PID_FILE"
  fi
  export HOME="$ORIG_HOME"
  rm -rf "$FAKE_DIR"
}
trap cleanup EXIT INT TERM

echo "--- T-1: --background 시작 → PID 파일 · 프로세스 살아 있음 ---"

bash "$SCRIPT" --background --port 8093 2>/dev/null
_exit=$?
if [[ "$_exit" -ne 0 ]]; then
  _fail "T-1: --background exit code $_exit (기대 0)"
elif [[ ! -f "$PID_FILE" ]]; then
  _fail "T-1: PID 파일 없음: $PID_FILE"
else
  _bg_pid="$(cat "$PID_FILE")"
  if kill -0 "$_bg_pid" 2>/dev/null; then
    _ok "T-1: 백그라운드 시작 성공 (PID=$_bg_pid) · PID 파일 존재"
  else
    _fail "T-1: PID=$_bg_pid 프로세스 죽어 있음"
  fi
fi

echo "--- T-2: 살아 있는 PID → 재사용 (새 프로세스 미생성) ---"

_pid_before="$(cat "$PID_FILE" 2>/dev/null || true)"
_out=$(bash "$SCRIPT" --background --port 8093 2>/dev/null)
_exit2=$?
_pid_after="$(cat "$PID_FILE" 2>/dev/null || true)"

if [[ "$_exit2" -ne 0 ]]; then
  _fail "T-2: 재사용 exit code $_exit2 (기대 0)"
elif [[ "$_pid_before" != "$_pid_after" ]]; then
  _fail "T-2: PID 바뀜 — 새 프로세스 생성됨 (before=$_pid_before after=$_pid_after)"
elif echo "$_out" | grep -q "재사용"; then
  _ok "T-2: 재사용 경로 진입 확인 (PID=$_pid_after)"
else
  _fail "T-2: 재사용 메시지 없음 (stdout: ${_out:0:120})"
fi

echo "--- T-3: --stop → 프로세스 종료 · PID 파일 삭제 · 고아 0 ---"

_running_pid="$(cat "$PID_FILE" 2>/dev/null || true)"
bash "$SCRIPT" --stop 2>/dev/null
_exit3=$?

if [[ "$_exit3" -ne 0 ]]; then
  _fail "T-3: --stop exit code $_exit3 (기대 0)"
else
  if [[ -f "$PID_FILE" ]]; then
    _fail "T-3: PID 파일 아직 존재: $PID_FILE"
  else
    _ok "T-3: PID 파일 삭제 확인"
  fi

  if kill -0 "$_running_pid" 2>/dev/null; then
    _fail "T-3: PID=$_running_pid 프로세스 아직 살아 있음"
  else
    _ok "T-3: 프로세스 종료 확인 (PID=$_running_pid)"
  fi
fi

echo "--- T-4: 죽은 PID 파일 → 정리 후 재시작 ---"

# 존재하지 않는 PID 를 PID 파일에 써서 "고아 PID 파일" 상태 모사
echo "99999999" > "$PID_FILE"
_out4=$(bash "$SCRIPT" --background --port 8093 2>/dev/null)
_exit4=$?
_new_pid="$(cat "$PID_FILE" 2>/dev/null || true)"

if [[ "$_exit4" -ne 0 ]]; then
  _fail "T-4: exit code $_exit4 (기대 0)"
elif [[ "$_new_pid" == "99999999" ]]; then
  _fail "T-4: 고아 PID 파일 미정리 (PID 그대로 99999999)"
elif [[ -n "$_new_pid" ]] && kill -0 "$_new_pid" 2>/dev/null; then
  _ok "T-4: 고아 PID 정리 후 새 프로세스 시작 (PID=$_new_pid)"
else
  _fail "T-4: 새 PID=$_new_pid 프로세스 없음"
fi

echo ""
printf '=== 결과: PASS=%d FAIL=%d ===\n' "$PASS" "$FAIL"
[ "$FAIL" -eq 0 ]
