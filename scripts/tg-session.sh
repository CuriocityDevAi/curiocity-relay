#!/bin/bash
# M1-1212-A: 텔레그램 조치 세션(tmux `tg` · claude --channels) 자동 복귀.
#   tg-session.sh ensure   (기본) 세션 없음/claude 없음 → 기동 · 살아 있으면 무동작
#   tg-session.sh --status  한 줄 요약 (세션 유무 · 시작 시각 · 재기동 횟수)
# 반복 실패 가드: 10분 안에 3번 기동했는데도 또 필요하면 30분 쉬고 로그.
# 기동 알림: ~/.peer-watch/telegram.env 의 값으로 sendMessage 1줄 (값은 출력·로그 금지).
# 시험용 환경변수: TMUX_BIN CURL_BIN TG_CLAUDE_CMD TG_STATE_DIR TG_ENV_FILE TG_CWD TG_SESSION TG_NOW
set -u
SESSION="${TG_SESSION:-tg}"
TMUX="${TMUX_BIN:-/opt/homebrew/bin/tmux}"
CURL="${CURL_BIN:-curl}"
CWD="${TG_CWD:-$HOME/projects/curiocity-relay}"
STATE="${TG_STATE_DIR:-$HOME/.hub-runner/tg-session}"
ENVF="${TG_ENV_FILE:-$HOME/.peer-watch/telegram.env}"
CHAN="${TG_CHANNEL_DIR:-$HOME/.claude/channels/telegram}"
WINDOW=600; MAXSTART=3; REST=1800
CMD="${TG_CLAUDE_CMD:-claude --channels plugin:telegram@claude-plugins-official --dangerously-skip-permissions}"
export PATH="$HOME/.bun/bin:$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin"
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
total() { cat "$STATE/total" 2>/dev/null || echo 0; }

status() {
  if has_session; then
    local st; st=$("$TMUX" display-message -p -t "=$SESSION" '#{session_created}' 2>/dev/null)
    local when; when=$(date -r "${st:-0}" '+%F %T' 2>/dev/null || echo "?")
    local cl="claude 있음"; has_claude || cl="claude 없음"
    echo "tg: 세션 있음 · $cl · 시작 $when · 재기동 $(total)회"
  else
    echo "tg: 세션 없음 · 재기동 $(total)회"
  fi
}

notify() {
  [ -r "$ENVF" ] || return 0
  local tok chat
  tok=$(grep -m1 '^TELEGRAM_BOT_TOKEN=' "$ENVF" | cut -d= -f2-); chat=$(grep -m1 '^TELEGRAM_CHAT_ID=' "$ENVF" | cut -d= -f2-)
  [ -n "$tok" ] && [ -n "$chat" ] || { log "알림 생략 (토큰/chat id 없음)"; return 0; }
  # 토큰이 ps 에 안 보이게 curl 설정을 stdin 으로 전달
  if printf 'url = "https://api.telegram.org/bot%s/sendMessage"\ndata-urlencode = "chat_id=%s"\ndata-urlencode = "text=%s"\n' \
      "$tok" "$chat" "조치 세션 다시 시작됨 ($(date '+%H:%M'))" | "$CURL" -sS -m 10 -o /dev/null -K - >/dev/null 2>&1; then
    log "재기동 알림 발송"
  else log "재기동 알림 실패"; fi
}

ensure() {
  if has_session; then
    has_claude && exit 0
    log "세션은 있으나 claude 없음 → 다시 띄움"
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
  has_session && "$TMUX" kill-session -t "=$SESSION" 2>/dev/null
  if "$TMUX" new-session -d -s "$SESSION" -c "$CWD" -x 200 -y 50 "exec $CMD" 2>/dev/null; then
    echo "$t" >> "$STATE/starts"
    echo $(( $(total) + 1 )) > "$STATE/total"
    log "세션 '$SESSION' 기동 ($CWD) · 누적 재기동 $(total)회"
    notify
  else
    echo "$t" >> "$STATE/starts"
    log "tmux 세션 생성 실패"
    exit 1
  fi
}

case "${1:-ensure}" in
  --status|status) status ;;
  ensure) ensure ;;
  *) echo "usage: $0 [ensure|--status]" >&2; exit 2 ;;
esac
