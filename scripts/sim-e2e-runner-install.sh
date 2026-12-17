#!/bin/bash
# scripts/sim-e2e-runner-install.sh · relay 설계심 화면 시험(sim-e2e) 전용 self-hosted 러너 설치 (M3-1217-X · M3-1218-B)
#
# 쉬운 말:
#   설계심을 고치는 PR 마다 화면 시험을 Mac 에서 자동으로 돌릴 GitHub 러너를 깐다.
#   relay 는 공개 저장소라, 러너는 비밀이 없는 전용 macOS 사용자(예 simci)로만 깐다.
#   Kyu 본 계정 · 관리자 계정 · 비밀(ssh 키 · gh 토큰)이 있는 계정이면 아무것도 하지 않고 멈춘다.
#
# Usage:
#   read -rs RUNNER_TOKEN && export RUNNER_TOKEN      (토큰을 명령줄에 쓰지 않는다 · zsh 기록에 남음)
#   bash scripts/sim-e2e-runner-install.sh
#   unset RUNNER_TOKEN
#   bash scripts/sim-e2e-runner-install.sh --dry-run     (할 일만 출력 · 아무것도 받거나 바꾸지 않음)
#   bash scripts/sim-e2e-runner-install.sh --help
#
# 등록 토큰은 환경 변수 RUNNER_TOKEN 으로만 받는다(인자 · 파일 안 받음 · 화면에 안 찍음 · 1시간 유효).
# 서비스 켜기(svc.sh)는 이 스크립트가 하지 않는다 — docs/sim-e2e-runner.md 단계 ⑥.
#
# 산출:
#   ~/actions-runner-relay-sim/            (공식 actions/runner · 상시 설계심 · hub-runner 와 다른 폴더)
#   러너 이름 <기기>-relay-sim · 라벨 sim-e2e (+ 기본 self-hosted · macOS · ARM64)
#
# 종료 코드: 0 성공(또는 dry-run 에서 막힘 없음) · 1 사용법/환경 오류 · 2 안전 가드에 막힘.

set -euo pipefail

REPO_URL="https://github.com/CuriocityDevAi/curiocity-relay"
LABEL="sim-e2e"
RUNNER_VERSION="${RUNNER_VERSION:-2.339.1}"
# 공식 릴리스 본문의 osx-arm64 SHA-256 (v2.339.1). RUNNER_VERSION 을 바꾸면 RUNNER_SHA256 도 같이 줘야 한다.
PINNED_SHA256="7858ee3f0b31047857e4d2a5ab1858ac57dc585152033cc3c806434376826962"
RUNNER_DIR="$HOME/actions-runner-relay-sim"
DENY_USERS="${SIM_E2E_DENY_USERS:-kyu.lee}"

DRY_RUN=0
for a in "$@"; do
  case "$a" in
    --dry-run) DRY_RUN=1 ;;
    -h|--help) sed -n '2,22p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) echo "모르는 인자: $a (--dry-run · --help 만)" >&2; exit 1 ;;
  esac
done

say() { echo "[sim-e2e-install] $*"; }
do_or_say() { if [[ $DRY_RUN -eq 1 ]]; then say "할 일: $*"; else "$@"; fi; }

ME="$(id -un)"
IS_ADMIN="$(dseditgroup -o checkmember -m "$ME" admin 2>/dev/null | awk '{print $1}' || true)"
# dry-run 에서만 다른 사용자인 척 미리 볼 수 있다(실제 설치는 언제나 진짜 값으로 판정).
if [[ $DRY_RUN -eq 1 ]]; then
  ME="${SIM_E2E_DRYRUN_AS_USER:-$ME}"
  IS_ADMIN="${SIM_E2E_DRYRUN_ADMIN:-$IS_ADMIN}"
fi

ARCH="$(uname -m)"
[[ "$ARCH" == "arm64" ]] && PKG_ARCH="osx-arm64" || PKG_ARCH="osx-x64"
if [[ "$RUNNER_VERSION" != "2.339.1" || "$PKG_ARCH" != "osx-arm64" ]]; then
  WANT_SHA="${RUNNER_SHA256:-}"
else
  WANT_SHA="${RUNNER_SHA256:-$PINNED_SHA256}"
fi
TARBALL="actions-runner-${PKG_ARCH}-${RUNNER_VERSION}.tar.gz"
TARBALL_URL="https://github.com/actions/runner/releases/download/v${RUNNER_VERSION}/${TARBALL}"
HOST_NAME="$(scutil --get LocalHostName 2>/dev/null || hostname -s)"
RUNNER_NAME="${HOST_NAME}-relay-sim"

# ── 안전 가드: 하나라도 걸리면 멈춘다 ──
STOPS=()
for d in $DENY_USERS; do
  [[ "$ME" == "$d" ]] && STOPS+=("현재 사용자 $ME 는 본 계정 — 전용 사용자(예 simci)로 로그인해서 돌린다")
done
[[ "$IS_ADMIN" == "yes" ]] && STOPS+=("현재 사용자 $ME 가 관리자 — 관리자 아닌 전용 사용자로 돌린다")
[[ "$(id -u)" -eq 0 ]] && STOPS+=("root 로 돌리지 않는다")
if [[ $DRY_RUN -eq 0 || -z "${SIM_E2E_DRYRUN_AS_USER:-}" ]]; then
  for f in "$HOME/.ssh/id_rsa" "$HOME/.ssh/id_ed25519" "$HOME/.ssh/id_ecdsa" "$HOME/.config/gh/hosts.yml" "$HOME/.git-credentials" "$HOME/.netrc"; do
    [[ -e "$f" ]] && STOPS+=("비밀 파일이 있음: $f — 러너 사용자 홈에는 비밀을 두지 않는다")
  done
fi
case "$RUNNER_DIR" in
  *hub-runner*|*/projects/curiocity-relay*) STOPS+=("러너 폴더가 hub-runner · relay 폴더와 겹침: $RUNNER_DIR") ;;
esac
if [[ -f "$RUNNER_DIR/.runner" ]]; then
  STOPS+=("이미 등록된 러너가 있음: $RUNNER_DIR/.runner — 먼저 scripts/sim-e2e-runner-uninstall.sh")
fi
[[ -z "$WANT_SHA" ]] && STOPS+=("RUNNER_VERSION=$RUNNER_VERSION ($PKG_ARCH) 의 SHA-256 을 RUNNER_SHA256 으로 같이 줘야 한다")
if [[ $DRY_RUN -eq 0 && -z "${RUNNER_TOKEN:-}" ]]; then
  STOPS+=("RUNNER_TOKEN 환경 변수가 비어 있음 — read -rs RUNNER_TOKEN && export RUNNER_TOKEN 뒤 다시 · docs/sim-e2e-runner.md 단계 ④ · ⑤-3")
fi

say "사용자: $ME (관리자: ${IS_ADMIN:-모름}) · 기기: $HOST_NAME · 아키텍처: $PKG_ARCH"
say "러너: $RUNNER_NAME · 라벨 $LABEL · 폴더 $RUNNER_DIR"
say "받을 것: $TARBALL_URL"
say "SHA-256: ${WANT_SHA:-(없음)}"
say "등록 토큰: $([[ -n "${RUNNER_TOKEN:-}" ]] && echo '환경 변수에 있음(안 찍음)' || echo '없음')"

if [[ ${#STOPS[@]} -gt 0 ]]; then
  for s in "${STOPS[@]}"; do say "멈춤: $s" >&2; done
  exit 2
fi

do_or_say mkdir -p "$RUNNER_DIR"
if [[ $DRY_RUN -eq 1 ]]; then
  say "할 일: curl -fsSL -o $RUNNER_DIR/$TARBALL $TARBALL_URL"
  say "할 일: shasum -a 256 확인 (= $WANT_SHA) · 다르면 지우고 멈춤"
  say "할 일: tar xzf $TARBALL (폴더 $RUNNER_DIR)"
  say "할 일: ./config.sh --url $REPO_URL --labels $LABEL --name $RUNNER_NAME --work _work --unattended --token \"\$RUNNER_TOKEN\""
  say "dry-run 끝 · 막힘 없음 · 바뀐 것 없음"
  exit 0
fi

cd "$RUNNER_DIR"
curl -fsSL -o "$TARBALL" "$TARBALL_URL"
GOT_SHA="$(shasum -a 256 "$TARBALL" | awk '{print $1}')"
if [[ "$GOT_SHA" != "$WANT_SHA" ]]; then
  rm -f "$TARBALL"
  say "멈춤: SHA-256 다름 (받은 것 $GOT_SHA)" >&2
  exit 2
fi
say "SHA-256 확인 OK"
tar xzf "$TARBALL"
rm -f "$TARBALL"

./config.sh --url "$REPO_URL" --labels "$LABEL" --name "$RUNNER_NAME" --work _work --unattended --token "$RUNNER_TOKEN"
unset RUNNER_TOKEN
say "등록 끝 · 다음 = 서비스 켜기 (docs/sim-e2e-runner.md 단계 ⑥) · 이 터미널에서 unset RUNNER_TOKEN"
