#!/bin/bash
# scripts/ci-watch/install.sh  M3-1204-B
# ci-watch 웹 서버 launchd 등록 · 재부팅 후 자동 기동 (RunAtLoad + KeepAlive)
# Usage: bash ~/projects/curiocity-relay-web/scripts/ci-watch/install.sh [--branch <name>]
#        bash ~/projects/curiocity-relay-web/scripts/ci-watch/install.sh --uninstall
# 이미 떠 있으면 중복 기동 안 함 · 구 label(ci-watch-web) 자동 정리

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
RELAY_DIR="$(cd "$SCRIPT_DIR/../.." && pwd)"
WEB_DIR="$HOME/projects/curiocity-relay-web"
LABEL="com.curiocity.ci-watch"
OLD_LABEL="com.curiocity.ci-watch-web"
PLIST_SRC="$RELAY_DIR/scripts/ci-watch/${LABEL}.plist"
PLIST_DST="$HOME/Library/LaunchAgents/${LABEL}.plist"
LOG_DIR="$HOME/.hub-runner"
NODE_BIN="$(command -v node 2>/dev/null || \
  ls "$HOME/.nvm/versions/node/"*/bin/node 2>/dev/null | sort -V | tail -1 || \
  echo /usr/local/bin/node)"
GIT_BRANCH="main"

# --uninstall
if [[ "${1:-}" == "--uninstall" ]]; then
  echo "[ci-watch] 제거 중…"
  launchctl unload "$PLIST_DST" 2>/dev/null || true
  rm -f "$PLIST_DST"
  echo "[ci-watch] 제거 완료."
  exit 0
fi

# --branch 플래그
if [[ "${1:-}" == "--branch" && -n "${2:-}" ]]; then
  GIT_BRANCH="$2"
  shift 2
fi

# 이미 실행 중 → 중복 기동 안 함
if launchctl list "$LABEL" 2>/dev/null | grep -q '"PID"'; then
  echo "[ci-watch] 이미 실행 중 (${LABEL}) — 중복 기동 건너뜀."
  exit 0
fi

# 구 label(ci-watch-web) 정리
OLD_PLIST="$HOME/Library/LaunchAgents/${OLD_LABEL}.plist"
if launchctl list "$OLD_LABEL" 2>/dev/null | grep -q '"PID"'; then
  echo "[ci-watch] 구 서비스(${OLD_LABEL}) 종료 중…"
  launchctl unload "$OLD_PLIST" 2>/dev/null || true
fi

# 웹 전용 clone: 없으면 생성 · 있으면 최신화 (최신 tower 하나만)
REMOTE_URL="$(git -C "$RELAY_DIR" remote get-url origin 2>/dev/null || \
  echo 'https://github.com/CuriocityDevAi/curiocity-relay.git')"
if [[ ! -d "$WEB_DIR/.git" ]]; then
  echo "[ci-watch] 웹 전용 clone 생성 중 → $WEB_DIR"
  git clone --quiet "$REMOTE_URL" "$WEB_DIR"
  git -C "$WEB_DIR" config receive.denyNonFastForwards true
  git -C "$WEB_DIR" config receive.denyDeletes true
  echo "[ci-watch] clone 완료."
else
  echo "[ci-watch] 웹 clone 최신화 중 (${GIT_BRANCH})…"
  git -C "$WEB_DIR" fetch origin "$GIT_BRANCH" --quiet 2>/dev/null || true
  git -C "$WEB_DIR" reset --hard "origin/$GIT_BRANCH" --quiet 2>/dev/null || true
fi

mkdir -p "$LOG_DIR"

# plist 생성 (치환)
sed \
  -e "s|RELAY_WEB_DIR|${WEB_DIR}|g" \
  -e "s|HOME_DIR|${HOME}|g" \
  -e "s|NODE_BIN|${NODE_BIN}|g" \
  -e "s|GIT_BRANCH_PLACEHOLDER|${GIT_BRANCH}|g" \
  "$PLIST_SRC" > "$PLIST_DST"

echo "[ci-watch] plist 설치 완료: $PLIST_DST"

# launchd 등록
launchctl load "$PLIST_DST"

echo ""
echo "  launchd 등록 완료: ${LABEL}"
echo "  접속 주소  : http://100.82.115.70:7700"
echo "  추적 브랜치: ${GIT_BRANCH}"
echo "  로그 파일  : $LOG_DIR/ci-watch.log"
echo "  오류 로그  : $LOG_DIR/ci-watch.err.log"
echo ""
echo "  제거: bash $WEB_DIR/scripts/ci-watch/install.sh --uninstall"
