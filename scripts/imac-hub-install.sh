#!/bin/bash
# scripts/imac-hub-install.sh · M2-1212-I · 리뷰 허브(R0)를 iMac 에서 돌리기 위한 설치.
#
# 받는 한 줄 = docs/imac-hub.md '준비' (로그인된 gh 로 받는다 · relay 가 비공개여도 됨)
#   bash imac-hub-install.sh            (= --dry-run) 폴더·설정·launchd 파일까지 준비. 켜지 않는다.
#   bash imac-hub-install.sh --check    아무것도 만들지 않고 상태만 본다.
#   bash imac-hub-install.sh --trial    러너를 한 바퀴만 돌린다 (리뷰 1건 시험 · 끝나면 꺼짐).
#   bash imac-hub-install.sh --load     준비된 러너를 켠다 (빠진 것이 있으면 안 켠다).
#   bash imac-hub-install.sh --off      러너를 끈다 (설정·폴더는 남긴다).
#
# 여러 번 돌려도 안전하다. 이미 있는 폴더·설정은 덮어쓰지 않고, CI 러너(actions-runner* · ci-mirror · .ci-box-relay ·
# curiocity-relay-web)는 읽지도 바꾸지도 않는다. 로그인·비밀번호는 다루지 않고 "Kyu 가 칠 한 줄" 로만 알려준다.
# launchd 파일은 --load 전까지 ~/.hub-runner/ 에만 둔다 — LaunchAgents 에 두면 재부팅 때 저절로 켜진다.
set -uo pipefail

MODE="${1:---dry-run}"
case "$MODE" in --check|--dry-run|--trial|--load|--off) ;; *) sed -n '5,9p' "$0"; exit 2 ;; esac

LABEL="com.curiocity.hub-runner"
HUB_HOME="$HOME/.hub-runner"
CONFIG="$HUB_HOME/config.json"
STAGED="$HUB_HOME/$LABEL.plist"
LIVE="$HOME/Library/LaunchAgents/$LABEL.plist"
LINK="$HUB_HOME/bin/hub-runner.mjs"
MARK="hub-runner-owned"
ORG="https://github.com/CuriocityDevAi"
POS_DIR="$HOME/projects/pos-r0"
SP_DIR="$HOME/projects/storeport"
RUNNER=""

OK=(); MISSING=(); KYU=()
ok()   { OK+=("$1"); }
miss() { MISSING+=("$1"); }
kyu()  { KYU+=("$1"); }
changing() { [[ "$MODE" == "--dry-run" || "$MODE" == "--load" ]]; }

if [[ "$(uname -s)" != "Darwin" ]]; then echo "macOS 전용" >&2; exit 2; fi
# Air 에서 잘못 돌리면 Air 러너의 설정을 바꾸게 된다.
if [[ "${IMAC_HUB_FORCE:-}" != "1" ]] && ! scutil --get LocalHostName 2>/dev/null | grep -qi imac; then
  echo "이 기기 이름에 imac 이 없습니다($(scutil --get LocalHostName 2>/dev/null)). iMac 에서 돌리세요. 이름만 다른 iMac 이면 앞에 IMAC_HUB_FORCE=1 을 붙이세요." >&2
  exit 2
fi

# ssh·launchd 는 PATH 가 짧다. node 는 iMac 에서 nvm 으로 깔려 있다.
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/opt/homebrew/opt/postgresql@16/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin"
NODE_BIN="$(command -v node || true)"
if [[ -z "$NODE_BIN" ]]; then
  NODE_BIN="$(ls -d "$HOME"/.nvm/versions/node/v*/bin/node 2>/dev/null | sort -V | tail -1)"
fi
if [[ -n "$NODE_BIN" ]] && ! command -v node >/dev/null 2>&1; then export PATH="$(dirname "$NODE_BIN"):$PATH"; fi

if [[ "$MODE" == "--off" ]]; then
  launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
  [[ -f "$LIVE" ]] && mv "$LIVE" "$STAGED"
  if launchctl print "gui/$(id -u)/$LABEL" >/dev/null 2>&1; then echo "아직 켜져 있음 — 확인 필요"; exit 1; fi
  echo "iMac 허브 러너 꺼짐 · 다시 켜기: bash $0 --load"
  exit 0
fi

# ── 1. 도구 ──
need() { # 이름 · 실행 파일 · 설치 한 줄
  if command -v "$2" >/dev/null 2>&1; then ok "$1"; else miss "$1 없음"; kyu "$3"; fi
}
need git git "xcode-select --install"
need "gh" gh "brew install gh && gh auth login --hostname github.com --git-protocol https --web"
need pnpm pnpm "npm install -g pnpm@9.15.0"
need python3 python3 "xcode-select --install"
need "psql (PostgreSQL)" psql "brew install postgresql@16"
if [[ -z "$NODE_BIN" ]]; then
  miss "node 없음"; kyu "brew install node@20"
elif [[ "$("$NODE_BIN" -p 'process.versions.node.split(".")[0] >= 20')" == "true" ]]; then
  ok "node $("$NODE_BIN" -v)"
else
  miss "node $("$NODE_BIN" -v) — 20 이상 필요"
fi
CLAUDE_BIN="$(command -v claude || true)"
if [[ -n "$CLAUDE_BIN" ]]; then ok "claude ($CLAUDE_BIN)"; else miss "claude 없음"; fi
if ls -d "$HOME"/Library/Caches/ms-playwright/chromium* >/dev/null 2>&1; then
  ok "Playwright 브라우저"
else
  miss "Playwright 브라우저 없음"; kyu "npx playwright install chromium"
fi
if command -v pg_isready >/dev/null 2>&1 && pg_isready -q -h localhost 2>/dev/null; then ok "PostgreSQL 응답"; else miss "PostgreSQL 응답 없음"; fi
GH_OK=0
if command -v gh >/dev/null 2>&1; then
  if gh auth status >/dev/null 2>&1; then GH_OK=1; ok "GitHub 로그인"
  else miss "GitHub 로그인 안 됨"; kyu "gh auth login --hostname github.com --git-protocol https --web"; fi
fi
FREE_GB="$(df -g "$HOME" | awk 'NR==2{print $4}')"
if (( ${FREE_GB:-0} >= 40 )); then ok "디스크 여유 ${FREE_GB}GB"; else miss "디스크 여유 ${FREE_GB:-?}GB — 40GB 이상 필요"; fi

# ── 2. 리포 ──
# 러너 폴더는 러너가 매번 main 으로 강제 리셋한다 → 이 스크립트가 만든 것만 쓴다.
RELAY_DIR="$HOME/projects/curiocity-relay"
if [[ -e "$RELAY_DIR" && ! -e "$RELAY_DIR/.git/$MARK" ]]; then RELAY_DIR="$HOME/hub-r0/curiocity-relay"; fi

clone() { # 폴더 · 리포 이름 · 설명
  local dir="$1" repo="$2" what="$3" url
  if [[ -d "$dir/.git" || -f "$dir/.git" ]]; then
    url="$(git -C "$dir" remote get-url origin 2>/dev/null)"
    if [[ "$url" == *"/$repo" || "$url" == *"/$repo.git" ]]; then ok "$what · $dir"; return 0; fi
    miss "$what — $dir 가 다른 리포(${url:-origin 없음})"; return 1
  fi
  if [[ -e "$dir" ]]; then miss "$what — $dir 가 git 폴더가 아님"; return 1; fi
  if ! changing; then miss "$what 아직 없음 · $dir"; return 1; fi
  if [[ "$GH_OK" != 1 ]]; then miss "$what — GitHub 로그인 뒤 받을 수 있음"; return 1; fi
  mkdir -p "$(dirname "$dir")"
  # 자격 증명 도우미는 이 리포 안에만 적는다 (기기 전체 git 설정은 CI 와 같이 쓰므로 안 건드림).
  if git clone -q -c credential.helper= -c "credential.helper=!$(command -v gh) auth git-credential" "$ORG/$repo.git" "$dir"; then
    ok "$what · $dir (새로 받음)"
    [[ "$repo" == "curiocity-relay" ]] && : > "$dir/.git/$MARK"
    if ! git -C "$dir" config user.email >/dev/null; then
      git -C "$dir" config user.name "imac-hub"; git -C "$dir" config user.email "imac-hub@users.noreply.github.com"
    fi
    return 0
  fi
  miss "$what 받기 실패"; return 1
}
clone "$POS_DIR" agilo-medusa-pos-fork "POS 리포"
clone "$SP_DIR" storeport "storeport 리포"
RELAY_OK=0
if clone "$RELAY_DIR" curiocity-relay "relay (러너 폴더)"; then
  if [[ ! -f "$RELAY_DIR/scripts/lib/device-config.mjs" ]]; then
    changing && git -C "$RELAY_DIR" pull -q --ff-only origin main 2>/dev/null
  fi
  # 러너 파일 이름의 정본 = hub-runner-install.sh 의 TARGET (러너가 스스로 바뀔 때도 같은 값을 본다).
  RUNNER="$(sed -n 's/^TARGET_RUNNER=.*:-\([^}]*\)}.*/\1/p' "$RELAY_DIR/scripts/hub-runner-install.sh" 2>/dev/null)"
  if [[ -f "$RELAY_DIR/scripts/lib/device-config.mjs" && -n "$RUNNER" && -f "$RELAY_DIR/scripts/$RUNNER" ]]; then RELAY_OK=1
  else miss "relay main 에 기기별 러너(v8.11.12+)가 아직 없음 — PR 머지 뒤 다시"; fi
  if git -C "$RELAY_DIR" push -q --dry-run origin HEAD:refs/heads/main 2>/dev/null; then ok "relay 올리기 권한"
  else miss "relay 올리기 권한 없음(또는 로그인 필요)"; fi
  if [[ -n "$NODE_BIN" ]] && "$NODE_BIN" -e 'const c=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8"));process.exit((c.shared_hubs||[]).includes("r0")?0:1)' "$RELAY_DIR/status/runner-config.json" 2>/dev/null; then
    ok "runner-config shared_hubs 에 r0"
  else miss "runner-config shared_hubs 에 r0 없음 — 오케가 전환 0단계에서 넣음"; fi
fi

# ── 3. 기기 설정 · 실행 링크 · launchd 파일 ──
if [[ -f "$CONFIG" ]]; then
  if grep -q '"device": *"imac"' "$CONFIG" && grep -q '"hubs_only"' "$CONFIG"; then ok "기기 설정 $CONFIG (있던 것 유지)"
  else miss "기기 설정 $CONFIG 이 iMac 용이 아님 — 확인 필요"; fi
elif changing && [[ -n "$NODE_BIN" && -n "$CLAUDE_BIN" ]]; then
  mkdir -p "$HUB_HOME"
  POS_DIR="$POS_DIR" CLAUDE_BIN="$CLAUDE_BIN" "$NODE_BIN" -e '
    const rule = "이 기기(iMac)에서는 CI 러너가 같이 돈다. 포트 4321 · 4322 · 5173~6173 · 7700 · 8080 · 8082 · 9000 과 DB test_meros · storeport_ci_* 를 쓰지 말 것. 시험 서버는 8089(storeport) · 8193(설계심) · 추가로 필요하면 8180~8188 만, 시험 DB 이름은 review_r0_ 로 시작. ~/actions-runner* · ~/ci-mirror · ~/.ci-box-relay · ~/projects/curiocity-relay-web 은 읽지도 바꾸지도 말 것. 프로세스를 이름으로 한꺼번에 종료(pkill · killall)하지 말고 자기가 띄운 pid 만 끝낼 것.";
    require("fs").writeFileSync(process.argv[1], JSON.stringify({
      device: "imac", hubs_only: ["r0"], display: "background", claude_bin: process.env.CLAUDE_BIN,
      hubs: { r0: { cwd: process.env.POS_DIR, env: { TEST_DB_NAME: "review_r0", PW_PORT: "8188", CI_VITE_PORT: "8187" } } },
      extra_rule: rule,
    }, null, 2) + "\n");' "$CONFIG" && ok "기기 설정 $CONFIG (새로 만듦 · R0 만)" || miss "기기 설정 만들기 실패"
else miss "기기 설정 아직 없음 · $CONFIG"; fi

if changing && [[ "$RELAY_OK" == 1 && -n "$NODE_BIN" ]]; then
  mkdir -p "$HUB_HOME/bin" "$HOME/projects"
  ln -sfn "$RELAY_DIR/scripts/$RUNNER" "$LINK"
  cat > "$STAGED" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>$LABEL</string>
  <key>ProgramArguments</key>
  <array><string>$NODE_BIN</string><string>$LINK</string><string>--all</string></array>
  <key>WorkingDirectory</key><string>$RELAY_DIR</string>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <key>ThrottleInterval</key><integer>30</integer>
  <key>ProcessType</key><string>Interactive</string>
  <key>LegacyTimers</key><true/>
  <key>StandardOutPath</key><string>$HUB_HOME/launchd.out.log</string>
  <key>StandardErrorPath</key><string>$HUB_HOME/launchd.err.log</string>
  <key>EnvironmentVariables</key>
  <dict>
    <key>PATH</key><string>$PATH</string>
    <key>HOME</key><string>$HOME</string>
    <key>LANG</key><string>en_US.UTF-8</string>
  </dict>
</dict>
</plist>
PLIST
  if plutil -lint -s "$STAGED"; then ok "launchd 파일 준비 (꺼진 상태) · $STAGED"; else miss "launchd 파일 형식 오류"; fi
elif [[ -f "$STAGED" || -f "$LIVE" ]]; then ok "launchd 파일 있음"
else miss "launchd 파일 아직 없음"; fi

if [[ "$RELAY_OK" == 1 && -n "$NODE_BIN" ]]; then
  if env -i HOME="$HOME" PATH="$PATH" "$NODE_BIN" "$RELAY_DIR/scripts/$RUNNER" --selftest-m1212i-device >/dev/null 2>&1; then ok "러너 자체 시험"
  else miss "러너 자체 시험 실패 — $RELAY_DIR/scripts/$RUNNER --selftest-m1212i-device"; fi
fi

# ── 4. 결과 ──
echo; echo "준비됨 ${#OK[@]}개"; for x in ${OK[@]+"${OK[@]}"}; do echo "  ✓ $x"; done
echo; echo "빠진 것 ${#MISSING[@]}개"; for x in ${MISSING[@]+"${MISSING[@]}"}; do echo "  ✗ $x"; done
if (( ${#KYU[@]} )); then echo; echo "Kyu 가 직접 칠 것"; for x in "${KYU[@]}"; do echo "  \$ $x"; done; fi
echo

case "$MODE" in
  --trial|--load)
    if (( ${#MISSING[@]} )); then echo "빠진 것이 있어 실행하지 않음"; exit 1; fi ;;
  *) (( ${#MISSING[@]} == 0 )) && echo "전부 준비됨 (러너는 꺼져 있음)"; exit $(( ${#MISSING[@]} > 0 )) ;;
esac

if [[ "$MODE" == "--trial" ]]; then
  if launchctl print "gui/$(id -u)/$LABEL" >/dev/null 2>&1; then echo "러너가 이미 켜져 있음 — 시험은 꺼진 상태에서"; exit 1; fi
  echo "한 바퀴 시험 시작 (집을 리뷰가 없으면 바로 끝남 · 최대 60분)"
  cd "$RELAY_DIR" && exec caffeinate -i "$NODE_BIN" "$LINK" --all --once
fi

# --load
mkdir -p "$(dirname "$LIVE")"
cp "$STAGED" "$LIVE"
if launchctl print "gui/$(id -u)/$LABEL" >/dev/null 2>&1; then echo "이미 켜져 있음 — 그대로 둠"; exit 0; fi
launchctl bootstrap "gui/$(id -u)" "$LIVE" || { echo "켜기 실패 — iMac 화면에 로그인돼 있어야 함"; exit 1; }
for _ in 1 2 3 4 5 6 7 8 9 10; do
  sleep 2
  if tail -50 "$HUB_HOME/launchd.err.log" 2>/dev/null | grep -q "device=imac · 맡은 허브=r0"; then echo "켜짐 · R0 = iMac"; exit 0; fi
done
echo "켰지만 시작 줄을 못 봄 — $HUB_HOME/launchd.err.log 확인"; exit 1
