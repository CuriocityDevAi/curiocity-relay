#!/usr/bin/env bash
# scripts/test/ci-box-cleanup-tmp.test.sh — cleanup-tmp.sh 도는 잡 보호 (M3-1218-G)
#
# 임시 HOME · 임시 청소 폴더 · 가짜 ps/df 만 쓴다. 진짜 임시 폴더는 건드리지 않는다.
# 실행: /bin/bash scripts/test/ci-box-cleanup-tmp.test.sh   (macOS 기본 bash 3.2 로 전부 돈다)
#   CLEANUP_SH=<경로> 로 다른 판을 시험할 수 있다 (고치기 전 판이 빨강인지 확인용).

set -uo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CLEANUP_SH="${CLEANUP_SH:-$SCRIPT_DIR/../ci-box/cleanup-tmp.sh}"
SANDBOX=$(mktemp -d)
trap 'rm -rf "$SANDBOX"' EXIT

PASS=0 FAIL=0 N=0
HOUR=3600

ok() { # 이름 기대 실제
    if [[ "$2" == "$3" ]]; then PASS=$((PASS+1)); printf 'PASS: %s\n' "$1"
    else FAIL=$((FAIL+1)); printf 'FAIL: %s\n  기대: %s\n  실제: %s\n' "$1" "$2" "$3"; fi
}
there() { [[ -e "$T/$1" ]] && echo yes || echo no; }
field() { python3 -c "import json,sys; print(json.loads(sys.argv[1]).get(sys.argv[2]))" "$OUT" "$1" 2>/dev/null || echo parse_error; }
has() { [[ -e "$H/$1" ]] && echo yes || echo no; }
ago() { echo $(( $(date +%s) - $1 )); }

# 새 판: 빈 HOME($H) · 빈 청소 폴더($T) · 가짜 명령($B). 기본은 잡 없음 · 자리 넉넉.
fresh() {
    N=$((N+1))
    H="$SANDBOX/$N/home" T="$SANDBOX/$N/tmp" B="$SANDBOX/$N/bin"
    mkdir -p "$H/Library/Logs" "$T" "$B"
    cat > "$B/ps" <<PS
#!/bin/bash
n=\$(( \$(cat "$B/ps.n" 2>/dev/null || echo 0) + 1 )); echo \$n > "$B/ps.n"
echo /sbin/launchd
[ \$n -ge \$(cat "$B/busy_from") ] && echo /Users/ci/actions-runner/bin/Runner.Worker
exit 0
PS
    cat > "$B/df" <<DF
#!/bin/bash
echo "Filesystem 1024-blocks Used Available Capacity Mounted on"
echo "/dev/disk1 1 1 \$(( \$(cat "$B/free_gb") * 1048576 )) 1% /"
DF
    chmod +x "$B/ps" "$B/df"
    echo 999999 > "$B/busy_from"
    echo 80 > "$B/free_gb"
}
busy_from() { echo "$1" > "$B/busy_from"; }   # ps 를 N번째 부를 때부터 잡이 보인다
stamp() { ago "$1" > "$H/.ci-box-cleanup-tmp-stamp"; }
folder() { mkdir -p "$T/$1/sub"; echo x > "$T/$1/sub/file"; age "$1" "$2"; }
age() { python3 - "$T/$1" "$(ago "$2")" <<'PY'
import os, sys
root, t = sys.argv[1], int(sys.argv[2])
for base, dirs, files in os.walk(root, topdown=False):
    for f in files: os.utime(os.path.join(base, f), (t, t))
    os.utime(base, (t, t))
PY
}
run() {
    OUT=$(env HOME="$H" PATH="$B:$PATH" CLEANUP_TMP_DIR_OVERRIDE="$T" \
        /bin/bash "$CLEANUP_SH" ${1+"$@"} 2>"$SANDBOX/$N/err")
}

echo "--- 1. 도는 잡 → 미룸 ---"
fresh; busy_from 1; stamp $((25*HOUR)); BEFORE=$(cat "$H/.ci-box-cleanup-tmp-stamp"); folder jest_dy $((25*HOUR)); folder other $((25*HOUR))
run
ok "1-1 잡 + 25시간 된 jest_dy → 남음" yes "$(there jest_dy)"
ok "1-2 잡 + 25시간 된 다른 폴더 → 남음" yes "$(there other)"
ok "1-3 skip_reason=job_running" job_running "$(field skip_reason)"
ok "1-4 ran_this_tick=false" False "$(field ran_this_tick)"
ok "1-5 완료 도장 그대로" "$BEFORE" "$(cat "$H/.ci-box-cleanup-tmp-stamp")"
busy_from 999999; run
ok "1-6 잡이 끝난 다음 회차 → 지움" no "$(there jest_dy)"
fresh; busy_from 1; folder old $((25*HOUR)); run --force
ok "1-7 --force 도 도는 잡은 지킴" yes "$(there old)"
ok "1-8 도장 없음" no "$(has .ci-box-cleanup-tmp-stamp)"

echo "--- 2. 잡 없음 → 지움 ---"
fresh; stamp $((25*HOUR)); folder jest_dy $((25*HOUR)); folder young $HOUR
run
ok "2-1 25시간 된 폴더 → 지움" no "$(there jest_dy)"
ok "2-2 1시간 된 폴더 → 남음" yes "$(there young)"
ok "2-3 ran_this_tick=true" True "$(field ran_this_tick)"
ok "2-4 찌꺼기 없음" young "$(ls -A "$T")"
run
ok "2-5 바로 다시 → already_ran_today" already_ran_today "$(field skip_reason)"

echo "--- 3. 72시간 → 안전한 것만 ---"
fresh; busy_from 1; stamp $((73*HOUR))
folder jest_dy $((80*HOUR)); folder idle $((80*HOUR)); folder written $((80*HOUR)); folder opened $((80*HOUR))
# 안쪽 파일만 덮어씀: 바깥 폴더 mtime 은 80시간 전 그대로
echo y > "$T/written/sub/file"
exec 9<"$T/opened/sub/file"
run
exec 9<&-
ok "3-1 아무도 안 쓰는 폴더 → 지움" no "$(there idle)"
ok "3-2 시험 도구 캐시 jest_dy → 남음" yes "$(there jest_dy)"
ok "3-3 안쪽 파일을 방금 쓴 폴더 → 남음" yes "$(there written)"
ok "3-4 파일이 열려 있는 폴더 → 남음" yes "$(there opened)"
ok "3-5 ran_this_tick=true" True "$(field ran_this_tick)"
ok "3-6 도장 갱신" yes "$([[ $(cat "$H/.ci-box-cleanup-tmp-stamp") -gt $(ago $HOUR) ]] && echo yes || echo no)"
fresh; busy_from 1; stamp $((71*HOUR)); folder idle $((80*HOUR)); run
ok "3-7 71시간 → 아직 미룸" yes "$(there idle)"
fresh; busy_from 1; folder idle $((80*HOUR)); run
ok "3-8 청소 기록 없음 → 미루고 시각을 적음" yes "$(has .ci-box-cleanup-tmp-deferred)"
ago $((73*HOUR)) > "$H/.ci-box-cleanup-tmp-deferred"; run
ok "3-9 처음 미룬 지 73시간 → 지움" no "$(there idle)"
ok "3-10 미룬 기록 정리" no "$(has .ci-box-cleanup-tmp-deferred)"

echo "--- 4. 자리 부족 (문턱 15GB) ---"
fresh; busy_from 1; stamp $((25*HOUR)); echo 14 > "$B/free_gb"; folder jest_dy $((25*HOUR)); folder idle $((25*HOUR)); run
ok "4-1 14GB → 안 쓰는 폴더 지움" no "$(there idle)"
ok "4-2 14GB → jest_dy 남음" yes "$(there jest_dy)"
fresh; busy_from 1; stamp $((25*HOUR)); echo 15 > "$B/free_gb"; folder idle $((25*HOUR)); run
ok "4-3 15GB → 미룸" yes "$(there idle)"

echo "--- 5. 청소 사이에 시작한 잡 ---"
fresh; busy_from 2; stamp $((25*HOUR)); folder a $((25*HOUR)); folder b $((25*HOUR)); run
ok "5-1 첫 확인 뒤 시작 → 하나도 안 지움" "a b" "$(ls -A "$T" | xargs)"
ok "5-2 skip_reason=job_running" job_running "$(field skip_reason)"
fresh; busy_from 3; stamp $((25*HOUR)); BEFORE=$(cat "$H/.ci-box-cleanup-tmp-stamp"); folder a $((25*HOUR)); folder b $((25*HOUR)); run
ok "5-3 하나 지운 뒤 시작 → 나머지는 남음" 1 "$(ls -A "$T" | wc -l | tr -d ' ')"
ok "5-4 도장 그대로" "$BEFORE" "$(cat "$H/.ci-box-cleanup-tmp-stamp")"

echo "--- 6. 잡 확인 방법 ---"
DIAG=actions-runner-ci-box-sp-heavy/_diag
fresh; stamp $((25*HOUR)); folder old $((25*HOUR)); mkdir -p "$H/$DIAG"
printf '[%s INFO HostContext] start\n' "$(date -u '+%Y-%m-%d %H:%M:%SZ')" > "$H/$DIAG/Worker_1.log"; run
ok "6-1 Worker 로그만 보여도 미룸" yes "$(there old)"
echo 'Job completed.' >> "$H/$DIAG/Worker_1.log"; run
ok "6-2 로그가 끝난 잡 → 지움" no "$(there old)"
fresh; stamp $((25*HOUR)); folder old $((25*HOUR)); printf '#!/bin/bash\nexit 1\n' > "$B/ps"; run
ok "6-3 ps 실패 → 있다고 보고 미룸" yes "$(there old)"
fresh; busy_from 1; stamp $((73*HOUR)); folder idle $((80*HOUR)); run --dry-run
ok "6-4 --dry-run → 안 지움" yes "$(there idle)"

echo ""
printf '=== 결과: PASS=%d FAIL=%d ===\n' "$PASS" "$FAIL"
[ "$FAIL" -eq 0 ]
