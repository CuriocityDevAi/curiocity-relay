#!/usr/bin/env bash
# scripts/sim-replay.sh — M3-1213-G (L3) · 승인된 길을 사람 없이 새 DB 에서 다시 걷는다.
#
#   bash scripts/sim-replay.sh [--paths <id,...>] [--app <어댑터>] [--sha <레인>=<sha> ...] [--strict] [--wait <초>]
#
#   --paths <id,...>       이 길만 (기본: 승인된 길 전부)
#   --app <어댑터>         sim/apps/<어댑터> (기본: SIM_APP → 없으면 아래 args 줄의 값)
#   --sha <레인>=<sha>     그 레인을 이 커밋으로 (레인마다 한 번씩 여러 번). 안 적은 레인 = 설정의 ref 를 지금 한 번 조회해 고정.
#                          모르는 레인 · 같은 레인 두 번 · SHA 가 아닌 값은 오류(2)
#   --storeport-sha <sha>  --fork-sha <sha>   옛 이름 (= --sha cd=<sha> · --sha pos=<sha>)
#   --strict               재생 불가인 길이 있으면 종료 코드 1 (기본: 0 + 경고)
#   --channel <dir>        정답지 폴더 (기본: 채널 저장소를 임시 폴더에 새로 받음). 어느 쪽이든 사본에서 읽기만 한다
#   --out <dir>            결과 · 로그 · 스샷 폴더 (기본: ~/.hub-runner/sim-replay/<시각>)
#   --break <이름>         앱 화면을 일부러 망가뜨리고 걷는다 — 빨강이 나와야 정상 (sim.config.json replay.breaks)
#   --case <FC-…,...>      승인한 길 대신 실패로 저장한 길을 걷고 말풍선의 정답과 견준다 (--paths 와 같이 못 씀)
#   --before <sha>         고치기 전 코드로도 먼저 걷는다 (--case 와 같이 · 여럿이면 pos=<sha>,cd=<sha>). 이때만 고쳐짐 · 재현 안 됨 · 안 고쳐짐을 적는다
#   --break-before <이름>  고치기 전 쪽만 망가뜨린다 (시험용)
#   --wait <초>            다른 재생기가 돌고 있을 때 기다리는 상한 (기본 1800 · 0 = 안 기다림)
#
# 한 기계에서 한 벌만 돈다(M2-1213-AD · 겹치면 화면이 섞여 헛빨강). 잠금 = ~/.hub-runner/sim-replay.lock
#   (SIM_REPLAY_LOCK 으로 바꿈). 프로세스가 죽으면 커널이 푼다 — 잠금 파일을 지울 일이 없다.
#
# 종료 코드: 0 초록 · 1 빨강 있음 · 2 환경 오류(서버가 안 뜸 · SHA 없음 · 채널 못 읽음 · 기다림 상한 넘김)
#   · 3 빨강은 없지만 사람이 봐야 하거나 고쳐졌다고 볼 수 없음(--case 만) · 4 지키는 길 0개(초록도 빨강도 아님) · 130 · 143 취소
set -uo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
[[ "${1:-}" == "-h" || "${1:-}" == "--help" ]] && { sed -n '/^set /q;2,$p' "$0"; exit 0; }
# 어느 저장소가 어느 화면(레인)인지는 여기서만 안다 — 재생기 본체는 앱을 모른다.
args=(--app "${SIM_APP:-meros-pos-cd}")
wait_max=1800
while [[ $# -gt 0 ]]; do
  case "$1" in
    --storeport-sha) args+=(--sha "cd=${2:-}"); shift; [[ $# -gt 0 ]] && shift ;;
    --fork-sha) args+=(--sha "pos=${2:-}"); shift; [[ $# -gt 0 ]] && shift ;;
    --wait) wait_max="${2:-}"; shift; [[ $# -gt 0 ]] && shift ;;
    *) args+=("$1"); shift ;;
  esac
done
[[ "$wait_max" =~ ^[0-9]+$ ]] || { echo "✗ 오류(초록도 빨강도 아님): --wait 는 초(숫자): '$wait_max'" >&2; exit 2; }

# ── 한 벌 잠금. fd 9 에 건 flock 은 exec 뒤의 node 가 들고 있다가 죽으면(kill -9 도) 저절로 풀린다.
#    node 는 물려받은 fd 를 자식(서버 · 브라우저)에게 넘기지 않으므로 남은 자식이 잠금을 붙들지 않는다.
lock="${SIM_REPLAY_LOCK:-$HOME/.hub-runner/sim-replay.lock}"
{ mkdir -p "$(dirname "$lock")" && exec 9>>"$lock"; } || { echo "✗ 오류(초록도 빨강도 아님): 잠금 파일을 못 엶: $lock" >&2; exit 2; }
try_lock() { perl -e 'use Fcntl ":flock"; open(F, ">&=9") or exit 2; flock(F, LOCK_EX|LOCK_NB) or exit 1'; }
trap 'echo "취소됨 · 초록이 아님" >&2; exit 130' INT
trap 'echo "취소됨 · 초록이 아님" >&2; exit 143' TERM
trap 'echo "취소됨 · 초록이 아님" >&2; exit 129' HUP
SECONDS=0 said=''
while :; do
  try_lock; rc=$?
  [[ $rc -eq 0 ]] && break
  [[ $rc -eq 1 ]] || { echo "✗ 오류(초록도 빨강도 아님): 잠금을 걸 수 없음 (perl 종료 $rc)" >&2; exit 2; }
  holder="$(cat "$lock.who" 2>/dev/null || echo '누구인지 모름')"
  if (( SECONDS >= wait_max )); then
    echo "✗ 오류(초록도 빨강도 아님): 다른 재생기가 ${wait_max}초 넘게 돌고 있어 그만 기다림 — $holder" >&2
    echo "  끝난 뒤 다시 부르거나 --wait <초> 를 늘릴 것. 그 재생이 멈춘 것 같으면 그 pid 를 kill 하면 잠금은 저절로 풀림" >&2
    exit 2
  fi
  [[ -n "$said" ]] || echo "다른 재생기가 도는 중 — 끝날 때까지 기다림(최대 ${wait_max}초) · $holder"
  said=1
  sleep 1
done
echo "pid $$ · $(date '+%m-%d %H:%M:%S') 시작" >"$lock.who"
[[ -n "$said" ]] && echo "앞 재생이 끝남 — ${SECONDS}초 기다리고 시작"

# ── 지키는 길 0개는 초록이 아니다. 본체가 찍는 "재생할 길 N개" 가 0 인데 0 으로 끝나려 하면 4 로 바꾼다.
guard='const log = console.log; let ready;
console.log = (...a) => { const m = /· 재생할 길 (\d+)개 ·/.exec(a.join(" ")); if (m) ready = Number(m[1]); log(...a.map((x) => (ready === 0 ? String(x).replace(/종료 코드 0(?!\d)/, "종료 코드 4") : x))); };
process.on("exit", (code) => { if (ready === 0 && code === 0) { log("\n🔴 지키는 길 0개 — 걸어 본 길이 하나도 없어 초록이 아님 (승인한 길이 생겨야 지킴 · 종료 코드 4)"); process.exitCode = 4; } });'
exec node --import "data:text/javascript;base64,$(printf '%s' "$guard" | base64 | tr -d '\n')" "$ROOT/sim/core/replay/run.mjs" "${args[@]}"
