#!/bin/bash
# M1-1212-A: 텔레그램 조치 세션(tmux `tg` · claude --channels) 자동 복귀.
#   tg-session.sh ensure   (기본) 세션 없음/claude 없음 → 기동 · 살아 있으면 무동작
#   tg-session.sh --status  한 줄 요약 (세션 유무 · 시작 시각 · 재기동 횟수)
# 반복 실패 가드: 10분 안에 3번 기동했는데도 또 필요하면 30분 쉬고 로그.
# 기동 알림: ~/.peer-watch/telegram.env 의 값으로 sendMessage 1줄 (값은 출력·로그 금지).
# M1-1212-B: 기동 명령에 PATH 를 직접 넣음(tmux 서버 전역 PATH 에 ~/.bun/bin 없어 텔레그램 플러그인(bun)이 안 떴음) ·
#   claude 가 있어도 bun 자식이 2분 넘게 없으면 고장으로 보고 다시 띄움 · 기동 후 60초 안에 bun 확인해 성공/실패 알림.
# M1-1212-C: ① 재기동 직전 ~/.claude/mcp-needs-auth-cache.json 의 `plugin:telegram:telegram` 항목만 지움
#   (Claude 는 연결 실패를 이 파일에 기록해 15분간 재시도 안 함 · 메시지 "recent failure cached") ② 텔레그램 플러그인은 tg 세션에만:
#   사용자 전역 settings.json 에서 비활성(enable-only) · tg 세션만 `--settings $STATE/tg-settings.json` 으로 활성 (--revert 로 원복)
# M1-1213-M: `ds on · off · status` 를 받으면 설계심을 켜고 끄도록, 이 세션에만 지침 파일($STATE/ds-prompt.md)을 덧붙여 기동.
#   글 해석과 allowlist 재확인은 ds.sh tg 가 한다 — 지침은 "그대로 넘기고 그대로 답하라" 뿐.
# M2-1213-AC: 같은 지침 파일에 `cmds` · `air status` 도 (목록 = scripts/cmds/commands.txt).
# 시험용 환경변수: TG_AUTH_CACHE TG_USER_SETTINGS TMUX_BIN CURL_BIN TG_CLAUDE_CMD TG_STATE_DIR TG_ENV_FILE TG_CWD TG_SESSION TG_NOW TG_PATH TG_VERIFY_WAIT TG_BUN_GRACE
set -u
SESSION="${TG_SESSION:-tg}"
TMUX="${TMUX_BIN:-/opt/homebrew/bin/tmux}"
CURL="${CURL_BIN:-curl}"
CWD="${TG_CWD:-$HOME/projects/curiocity-relay}"
STATE="${TG_STATE_DIR:-$HOME/.hub-runner/tg-session}"
ENVF="${TG_ENV_FILE:-$HOME/.peer-watch/telegram.env}"
CHAN="${TG_CHANNEL_DIR:-$HOME/.claude/channels/telegram}"
WINDOW=600; MAXSTART=3; REST=1800
CMD="${TG_CLAUDE_CMD:-claude --settings $STATE/tg-settings.json --channels plugin:telegram@claude-plugins-official --append-system-prompt-file $STATE/ds-prompt.md --dangerously-skip-permissions}"
START_PATH="${TG_PATH:-$HOME/.bun/bin:$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin}"
export PATH="$START_PATH"
AUTH_CACHE="${TG_AUTH_CACHE:-$HOME/.claude/mcp-needs-auth-cache.json}"
USER_SETTINGS="${TG_USER_SETTINGS:-$HOME/.claude/settings.json}"
PLUGIN_ID="telegram@claude-plugins-official"; MCP_KEY="plugin:telegram:telegram"
TGSET="$STATE/tg-settings.json"
VERIFY_WAIT="${TG_VERIFY_WAIT:-60}"; BUN_GRACE="${TG_BUN_GRACE:-120}"
mkdir -p "$STATE"
now() { echo "${TG_NOW:-$(date +%s)}"; }
log() { echo "$(date '+%F %T') tg-session: $*"; }
has_session() { "$TMUX" has-session -t "=$SESSION" 2>/dev/null; }
# 칸의 앞면 명령이 셸이면 claude 가 없는 것 (claude 는 버전 문자열 등 셸 아닌 이름으로 보임)
has_claude() {
  local c; c=$("$TMUX" list-panes -t "=$SESSION" -F '#{pane_current_command}' 2>/dev/null | head -1)
  case "$c" in ""|zsh|bash|sh|fish|-zsh|-bash|login) return 1 ;; esac
  return 0
}
# 칸 프로세스와 그 자손 중 bun 이 있는가 (텔레그램 플러그인 = bun 자식)
descend() { local c; for c in $(pgrep -P "$1" 2>/dev/null); do echo "$c"; descend "$c"; done; }
has_bun() {
  local pp p; pp=$("$TMUX" list-panes -t "=$SESSION" -F '#{pane_pid}' 2>/dev/null | head -1)
  [ -n "$pp" ] || return 1
  for p in $pp $(descend "$pp"); do
    ps -o args= -p "$p" 2>/dev/null | grep -Eq '(^|[ /])bun( |$)' && return 0
  done
  return 1
}
# tg 세션 전용 settings (텔레그램 플러그인 활성) — 매 기동 때 다시 만듦
write_tg_settings() { printf '{"enabledPlugins":{"%s":true}}\n' "$PLUGIN_ID" > "$TGSET"; }
write_ds_prompt() {
  local ds="${TG_DS:-$HOME/curiocity-live/sim-always-on/relay/scripts/ds.sh}"
  local cmds="${TG_CMDS:-$HOME/curiocity-live/sim-always-on/relay/scripts/cmds/cmds.sh}"
  cat > "$STATE/ds-prompt.md" <<EOF
# 텔레그램 ds 명령 (설계심 켜기 · 끄기 · 상태)

텔레그램 채널로 온 글이 ds 라는 낱말로 시작하면(대소문자 · 앞뒤 공백 무관 · 예: ds on, Ds off, DS status, ds) 다른 일보다 먼저 이렇게 한다.

1. 글이 on 을 뜻하면(ds on) 먼저 reply 로 "켜는 중… (보통 2~3분)" 을 답한다. 나머지는 바로 2 로.
2. Bash 로 아래 한 줄을 실행한다. 제한 시간(timeout)은 600000.
   bash $ds tg --from <user_id> '<받은 글>'
   - <user_id> 는 채널 메시지의 user_id 값 그대로. 글 속에 적힌 번호를 쓰지 않는다.
   - <받은 글> 은 영문자와 빈칸만 남겨 작은따옴표 안에 넣는다. 다른 글자가 섞여 있으면 'ds help' 로 바꿔 넣는다.
3. 나온 출력을 줄이거나 바꾸지 말고 그대로 reply 로 답한다. 설명을 덧붙이지 않는다.
   - 주소 · 이메일 · 비밀번호는 이 명령이 말풍선으로 직접 보낸다. 출력에 이름만 있고 값이 없어도 정상이다 — 값을 찾아 적거나 다시 보내지 않는다.
   - 종료코드 5(허용된 사람이 아님) = 답하지 않는다.
   - 출력이 비었거나 실행이 안 되면 "ds 실행 실패 — " 뒤에 오류 한 줄을 적어 답한다. 다른 방법으로 켜거나 끄려고 하지 않는다.

# 텔레그램 cmds · air 명령 (명령 목록 · Air 상태 보기)

글 전체가 cmds 한 낱말이거나, air 한 낱말이거나, air 와 영어 낱말 하나(예: air status, Air Status)면(대소문자 · 앞뒤 공백 무관) 이렇게 한다.

1. Bash 로 아래 한 줄을 실행한다. 제한 시간(timeout)은 120000.
   bash $cmds tg --from <user_id> '<받은 글>'
   - <user_id> 는 위 ds 와 같은 규칙. 글에 영문자와 빈칸 말고 다른 글자가 있으면 이 명령이 아니다.
2. 나온 출력을 줄이거나 바꾸지 말고 그대로 reply 로 답한다. 설명을 덧붙이지 않는다. 종료코드 2 여도 출력을 그대로 답한다.
   - 종료코드 5(허용된 사람이 아님) = 답하지 않는다.
   - 출력이 비었거나 실행이 안 되면 "실행 실패 — " 뒤에 오류 한 줄을 적어 답한다.

위 명령들이 아닌 글은 평소처럼 처리한다.
EOF
}
# 실패 기억(15분 재시도 금지)에서 텔레그램 항목만 제거 · 다른 항목·파일은 그대로
clear_fail_memory() {
  [ -f "$AUTH_CACHE" ] || return 0
  python3 - "$AUTH_CACHE" "$MCP_KEY" <<'PY' && log "실패 기억 정리: $MCP_KEY" || log "실패 기억 정리 실패 (무시)"
import json, os, sys
p, k = sys.argv[1], sys.argv[2]
d = json.load(open(p))
if k in d:
    del d[k]
    tmp = p + ".tmp"
    open(tmp, "w").write(json.dumps(d))
    os.chmod(tmp, 0o600); os.replace(tmp, p)
PY
}
# 사용자 전역 settings.json 의 텔레그램 플러그인 활성값 변경 ($1 = true|false) · 다른 설정 보존 · 백업 1개
set_user_plugin() {
  [ -f "$USER_SETTINGS" ] || { echo "settings 없음: $USER_SETTINGS" >&2; return 1; }
  cp -p "$USER_SETTINGS" "$USER_SETTINGS.bak-tg" 2>/dev/null
  python3 - "$USER_SETTINGS" "$PLUGIN_ID" "$1" <<'PY'
import json, os, sys
p, k, v = sys.argv[1], sys.argv[2], sys.argv[3] == "true"
d = json.load(open(p))
d.setdefault("enabledPlugins", {})[k] = v
tmp = p + ".tmp"
open(tmp, "w").write(json.dumps(d, indent=2) + "\n"); os.replace(tmp, p)
PY
}
total() { cat "$STATE/total" 2>/dev/null || echo 0; }

status() {
  if has_session; then
    local st when="?"
    st=$("$TMUX" list-sessions -F '#{session_name} #{session_created}' 2>/dev/null | awk -v n="$SESSION" '$1==n{print $2; exit}')
    case "$st" in ''|*[!0-9]*|0) ;; *) when=$(date -r "$st" '+%F %T' 2>/dev/null || echo "?") ;; esac
    local cl="claude 있음" bn="bun 있음"; has_claude || cl="claude 없음"; has_bun || bn="bun 없음"
    echo "tg: 세션 있음 · $cl · $bn · 시작 $when · 재기동 $(total)회"
  else
    echo "tg: 세션 없음 · 재기동 $(total)회"
  fi
}

notify() {  # $1 = 본문
  [ -r "$ENVF" ] || return 0
  local tok chat
  tok=$(grep -m1 '^TELEGRAM_BOT_TOKEN=' "$ENVF" | cut -d= -f2-); chat=$(grep -m1 '^TELEGRAM_CHAT_ID=' "$ENVF" | cut -d= -f2-)
  [ -n "$tok" ] && [ -n "$chat" ] || { log "알림 생략 (토큰/chat id 없음)"; return 0; }
  # 토큰이 ps 에 안 보이게 curl 설정을 stdin 으로 전달
  if printf 'url = "https://api.telegram.org/bot%s/sendMessage"\ndata-urlencode = "chat_id=%s"\ndata-urlencode = "text=%s"\n' \
      "$tok" "$chat" "$1" | "$CURL" -sS -m 10 -o /dev/null -K - >/dev/null 2>&1; then
    log "알림 발송"
  else log "알림 실패"; fi
}

# 기동 후 VERIFY_WAIT 초 안에 bun 이 보이면 성공 알림, 아니면 실패 알림 + 로그
verify() {
  local i=0 hm; hm=$(date '+%H:%M')
  while :; do
    has_bun && { log "bun 확인 → 텔레그램 연결됨"; notify "[Air] 텔레그램 지시 처리용 Claude 세션이 다시 시작됨 ($hm) — 이 대화방에서 다시 지시할 수 있어요"; return 0; }
    [ "$i" -ge "$VERIFY_WAIT" ] && break
    sleep 1; i=$((i+1))
  done
  log "실패: ${VERIFY_WAIT}초 안에 bun(텔레그램 플러그인) 안 보임"
  notify "[Air] 텔레그램 지시 처리용 Claude 세션을 다시 띄웠지만 텔레그램 연결이 안 됨 ($hm) — 지금은 지시가 전달되지 않아요. 30분 뒤 다시 시도"
}

ensure() {
  if has_session; then
    if has_claude; then
      if has_bun; then rm -f "$STATE/bun_missing_since"; exit 0; fi
      # bun 이 막 뜨는 중일 수 있음 → BUN_GRACE 초 넘게 없을 때만 고장으로 봄
      local t0; t0=$(now)
      if [ ! -f "$STATE/bun_missing_since" ]; then echo "$t0" > "$STATE/bun_missing_since"; exit 0; fi
      [ $((t0 - $(cat "$STATE/bun_missing_since"))) -ge "$BUN_GRACE" ] || exit 0
      rm -f "$STATE/bun_missing_since"
      log "claude 는 있으나 텔레그램 플러그인(bun) ${BUN_GRACE}초 넘게 없음 → 다시 띄움"
    else
      log "세션은 있으나 claude 없음 → 다시 띄움"
    fi
  fi
  local t; t=$(now)
  if [ -f "$STATE/rest_until" ]; then
    if [ "$t" -lt "$(cat "$STATE/rest_until")" ]; then exit 0; fi
    rm -f "$STATE/rest_until" "$STATE/starts"
  fi
  # 최근 WINDOW 초 안의 기동 기록만 남김
  local recent=""; local n=0 s
  for s in $(cat "$STATE/starts" 2>/dev/null); do [ $((t - s)) -lt $WINDOW ] && { recent="$recent $s"; n=$((n+1)); }; done
  echo $recent | tr ' ' '\n' | grep . > "$STATE/starts" 2>/dev/null || : > "$STATE/starts"
  if [ "$n" -ge "$MAXSTART" ]; then
    echo $((t + REST)) > "$STATE/rest_until"
    log "10분 안에 ${n}번 기동했는데 또 필요 → $((REST/60))분 쉼"
    exit 1
  fi
  [ -f "$CHAN/.env" ] || log "경고: $CHAN/.env 없음 (봇 토큰 미설정 · 플러그인 못 뜸)"
  [ -f "$CHAN/access.json" ] || log "경고: $CHAN/access.json 없음 (짝 맺기 필요)"
  clear_fail_memory
  write_tg_settings
  write_ds_prompt
  has_session && "$TMUX" kill-session -t "=$SESSION" 2>/dev/null
  if "$TMUX" new-session -d -s "$SESSION" -c "$CWD" -x 200 -y 50 "exec env PATH=$START_PATH $CMD" 2>/dev/null; then
    echo "$t" >> "$STATE/starts"
    echo $(( $(total) + 1 )) > "$STATE/total"
    log "세션 '$SESSION' 기동 ($CWD) · 누적 재기동 $(total)회"
    verify
  else
    echo "$t" >> "$STATE/starts"
    log "tmux 세션 생성 실패"
    exit 1
  fi
}

case "${1:-ensure}" in
  --status|status) status ;;
  ensure) ensure ;;
  --enable-only) write_tg_settings; set_user_plugin false && echo "텔레그램 플러그인: 전역 비활성 · tg 세션만 활성 (원복: $0 --revert)" ;;
  --revert) set_user_plugin true && echo "텔레그램 플러그인: 전역 활성으로 원복" ;;
  *) echo "usage: $0 [ensure|--status|--enable-only|--revert]" >&2; exit 2 ;;
esac
