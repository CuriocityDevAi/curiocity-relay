#!/usr/bin/env bash
# scripts/sim-tunnel.sh — M2-1203-J · M2-1203-L · W-6
# 설계심 storeport 포트(8093)를 고정 공개 주소(cloudflared named tunnel)에 연결.
#
# 사용법:
#   sim-tunnel.sh [--port N] [--url-file PATH] [--dry-run] [--background] [--stop]
#
# 옵션:
#   --port N          설계심 BE 포트 (기본 8093)
#   --url-file PATH   공개 URL 을 기록할 사이드카 파일
#                     (기본 ~/.hub-runner/sim-boot/p8093-webhook-url.txt)
#   --dry-run         터널 실행 없이 설정 상태만 출력
#   --background      포그라운드 블록 없이 백그라운드로 실행 · PID 파일 작성
#                     기존 PID 가 살아 있으면 재사용(exit 0) · 죽어 있으면 PID 파일 정리 뒤 재시작
#   --stop            PID 파일을 읽어 터널 프로세스를 종료 · PID 파일 삭제
#
# 사전 요구:
#   - cloudflared 설치 (brew install cloudflared)
#   - Cloudflare 로그인 완료 (cloudflared tunnel login)
#   - named tunnel 생성 완료 (cloudflared tunnel create sim-hook)
#   - DNS CNAME 등록 완료 (cloudflared tunnel route dns sim-hook sim-hook.meros.id)
#
# 경로 제한:
#   이 터널은 /hooks/payment/xendit 경로만 받는다. 다른 경로에 대한 외부 접근은
#   cloudflared ingress 규칙에서 404 로 처리한다 (docs/sim-tunnel.md §5 참고).
#   단, localhost:8093 으로 직접 도달하면 storeport 는 모든 경로를 처리한다 —
#   경로 제한은 외부 노출 면에서만 의미가 있다.
#
# Worker fanout 과 502:
#   설계심(localhost:8093)이 꺼져 있을 때 터널은 502 를 Cloudflare Worker 쪽으로 반환한다.
#   Worker 는 fire-and-forget fanout 이므로 Railway 처리에는 영향 없다.
#   Xendit 은 이 502 를 받으면 exponential backoff 으로 재전송(최대 6회) 한다.
#   설계심 storeport 가 멱등(webhook_completed_at CAS claim) 이므로 중복 수신 시 안전하다.

set -uo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# ─── 기본값 ─────────────────────────────────────────────────────────────────
PORT="8093"
URL_FILE="${HOME}/.hub-runner/sim-boot/p8093-webhook-url.txt"
PID_FILE="${HOME}/.hub-runner/sim-boot/tunnel.pid"
DRY_RUN=0
BACKGROUND=0
STOP=0
TUNNEL_NAME="sim-hook"

usage() {
  sed -n '3,22p' "$0"
  exit 1
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --port)        PORT="$2"; shift 2 ;;
    --url-file)    URL_FILE="$2"; shift 2 ;;
    --dry-run)     DRY_RUN=1; shift ;;
    --background)  BACKGROUND=1; shift ;;
    --stop)        STOP=1; shift ;;
    -h|--help)     usage ;;
    *)             echo "알 수 없는 옵션: $1" >&2; usage ;;
  esac
done

# ─── --stop: PID 파일로 터널 종료 ───────────────────────────────────────────
if [[ "$STOP" -eq 1 ]]; then
  if [[ -f "$PID_FILE" ]]; then
    _stop_pid="$(cat "$PID_FILE" 2>/dev/null || true)"
    if [[ -n "$_stop_pid" ]] && kill -0 "$_stop_pid" 2>/dev/null; then
      kill "$_stop_pid" 2>/dev/null || true
      echo "✓ 터널 종료 (PID=$_stop_pid)"
    else
      echo "ℹ 터널 프로세스 없음 (PID=${_stop_pid:-?} 이미 꺼짐)"
    fi
    rm -f "$PID_FILE"
    echo "✓ PID 파일 삭제: $PID_FILE"
  else
    echo "ℹ PID 파일 없음 — 터널이 포그라운드 모드이거나 이미 꺼짐"
  fi
  # 고아 확인
  _orphan_count=$(pgrep -f "cloudflared tunnel" 2>/dev/null | wc -l | tr -d ' ')
  echo "  고아 cloudflared 프로세스: ${_orphan_count}개 (기대값 0)"
  exit 0
fi

# ─── cloudflared 설치 확인 ───────────────────────────────────────────────────
if ! command -v cloudflared &>/dev/null; then
  echo "✗ cloudflared 없음."
  echo ""
  echo "설치 방법:"
  echo "  brew install cloudflared"
  echo ""
  echo "설치 뒤 docs/sim-tunnel.md 의 초기 설정 절차를 따라 로그인·터널·DNS 를 1회 설정하세요."
  exit 1
fi

CF_VERSION="$(cloudflared --version 2>&1 | head -1)"
echo "✓ cloudflared: $CF_VERSION"

# ─── 터널 존재 확인 ──────────────────────────────────────────────────────────
if ! cloudflared tunnel list 2>/dev/null | grep -q "$TUNNEL_NAME"; then
  echo ""
  echo "⚠ named tunnel '$TUNNEL_NAME' 가 없습니다."
  echo ""
  echo "Kyu 가 아래 명령어를 한 번만 실행하면 됩니다 (docs/sim-tunnel.md §3 참고):"
  echo ""
  echo "  # 1) Cloudflare 로그인 (브라우저 열림 · l.youngkyu 계정 · meros.id 선택)"
  echo "  cloudflared tunnel login"
  echo ""
  echo "  # 2) 터널 생성"
  echo "  cloudflared tunnel create $TUNNEL_NAME"
  echo ""
  echo "  # 3) DNS CNAME 등록"
  echo "  cloudflared tunnel route dns $TUNNEL_NAME sim-hook.meros.id"
  echo ""
  echo "  # 4) 이 스크립트 다시 실행"
  echo "  bash scripts/sim-tunnel.sh"
  exit 2
fi

TUNNEL_ID="$(cloudflared tunnel list 2>/dev/null | grep "$TUNNEL_NAME" | awk '{print $1}')"
echo "✓ tunnel: $TUNNEL_NAME ($TUNNEL_ID)"

# ─── config 파일 경로 ────────────────────────────────────────────────────────
CF_CONFIG_DIR="${HOME}/.cloudflared"
CF_CONFIG_FILE="${CF_CONFIG_DIR}/config.yml"

# 포트 변경 감지용: 기존 config 에서 포트 저장 (--background 재사용 판정에 쓰임)
_old_tunnel_port=""
if [[ -f "${CF_CONFIG_FILE}" ]]; then
  _old_tunnel_port=$(grep -E 'service: http://localhost:' "${CF_CONFIG_FILE}" 2>/dev/null | head -1 | sed 's/.*localhost://' | tr -d ' ')
fi

# 설계심 전용 ingress config 작성 (존재하면 덮어씀)
mkdir -p "$CF_CONFIG_DIR"

# 경로 제한: /hooks/payment/xendit 만 허용 · 나머지는 404
# cloudflared ingress 는 hostname + path prefix 매칭 지원.
cat > "$CF_CONFIG_FILE" <<EOF
tunnel: $TUNNEL_ID
credentials-file: ${CF_CONFIG_DIR}/${TUNNEL_ID}.json

ingress:
  # 설계심 Xendit webhook 경로만 허용 (W-6 · R055)
  - hostname: sim-hook.meros.id
    path: /hooks/payment/xendit
    service: http://localhost:${PORT}
  # 그 외 경로 → 404 (외부에 storeport 전체를 노출하지 않음)
  - service: http_status:404
EOF

echo "✓ config: $CF_CONFIG_FILE (ingress: /hooks/payment/xendit → localhost:${PORT})"

# ─── dry-run 분기 ────────────────────────────────────────────────────────────
if [[ "$DRY_RUN" -eq 1 ]]; then
  echo ""
  echo "[dry-run] 실제 터널 실행 생략. 위 config 로 아래 명령어가 실행됩니다:"
  echo "  cloudflared tunnel --config $CF_CONFIG_FILE run $TUNNEL_NAME"
  exit 0
fi

# ─── 사이드카 파일 준비 ──────────────────────────────────────────────────────
SIDECAR_DIR="$(dirname "$URL_FILE")"
mkdir -p "$SIDECAR_DIR"

PUBLIC_URL="https://sim-hook.meros.id/hooks/payment/xendit"
printf '%s\n' "$PUBLIC_URL" > "$URL_FILE"
echo "✓ sidecar: $URL_FILE → $PUBLIC_URL"
echo ""
echo "Worker/shim 쪽 SIM_FANOUT_TARGET_URL 에 이 URL 을 넣으세요:"
echo "  $PUBLIC_URL"
echo ""

# ─── 터널 실행 ───────────────────────────────────────────────────────────────
if [[ "$BACKGROUND" -eq 1 ]]; then
  PID_DIR="$(dirname "$PID_FILE")"
  mkdir -p "$PID_DIR"

  # 기존 PID 확인: 살아 있고 포트가 같으면 재사용 · 포트 다르면 종료 뒤 재시작 · 죽어 있으면 PID 파일 정리 뒤 재시작
  if [[ -f "$PID_FILE" ]]; then
    _existing_pid="$(cat "$PID_FILE" 2>/dev/null || true)"
    if [[ -n "$_existing_pid" ]] && kill -0 "$_existing_pid" 2>/dev/null; then
      if [[ -z "$_old_tunnel_port" ]] || [[ "$_old_tunnel_port" == "$PORT" ]]; then
        echo "✓ 터널 이미 실행 중 (PID=$_existing_pid) — 재사용"
        exit 0
      else
        echo "ℹ 포트 변경 ${_old_tunnel_port} → ${PORT} — 터널 재시작"
        kill "$_existing_pid" 2>/dev/null || true
        sleep 1
        rm -f "$PID_FILE"
      fi
    else
      echo "ℹ 고아 PID 파일 정리 (old_pid=${_existing_pid:-?})"
      rm -f "$PID_FILE"
    fi
  fi

  echo "터널 백그라운드 시작 ..."
  nohup cloudflared tunnel --config "$CF_CONFIG_FILE" run "$TUNNEL_NAME" >/dev/null 2>&1 &
  _bg_pid=$!
  echo "$_bg_pid" > "$PID_FILE"
  echo "✓ 터널 백그라운드 시작 (PID=$_bg_pid)"
  echo "  PID 파일: $PID_FILE"
  echo "  중지: bash scripts/sim-tunnel.sh --stop"
  exit 0
fi

echo "터널 시작 (Ctrl+C 로 종료) ..."
exec cloudflared tunnel --config "$CF_CONFIG_FILE" run "$TUNNEL_NAME"
