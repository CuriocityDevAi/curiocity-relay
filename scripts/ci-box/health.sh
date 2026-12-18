#!/usr/bin/env bash
# scripts/ci-box/health.sh — 아이맥 CI 박스 heartbeat (M1-1126-G)
#
# 사용법:
#   bash health.sh              5분 주기 launchd 가 실행 (relay 에 push)
#   bash health.sh --dry-run    push 없이 JSON 출력만
#
# 의존: bash · python3 · git · gh CLI(인증) · curl · pmset · tailscale
# 로그: ~/Library/Logs/ci-box-health.log

set -uo pipefail

# ── 설정 ──────────────────────────────────────────────────────────────────────
RELAY_REMOTE="https://github.com/CuriocityDevAi/curiocity-relay.git"
RELAY_CLONE_DIR="${CI_BOX_RELAY_DIR:-$HOME/.ci-box-relay}"
STATUS_PATH="status/ci-box/imac.json"
NETSPEED_CACHE="$HOME/.ci-box-health-netspeed.json"
NETSPEED_MAX_AGE=3600  # 1시간에 1번만
LOG_FILE="$HOME/Library/Logs/ci-box-health.log"

DRY_RUN=0
[[ "${1:-}" == "--dry-run" ]] && DRY_RUN=1

# ── 로그 ──────────────────────────────────────────────────────────────────────
_log() { echo "[$(date -u +%H:%M:%S)] $*" | tee -a "$LOG_FILE" >&2; }

# ── 수집 함수들 ───────────────────────────────────────────────────────────────

collect_uptime_load() {
    local boot_sec now_sec uptime_secs
    boot_sec=$(sysctl -n kern.boottime 2>/dev/null \
        | python3 -c "import sys,re; m=re.search(r'sec = (\d+)', sys.stdin.read()); print(m.group(1) if m else 0)")
    now_sec=$(date +%s)
    uptime_secs=$(( now_sec - boot_sec ))

    local l1 l5 l15
    local lraw
    lraw=$(sysctl -n vm.loadavg 2>/dev/null || echo "{ 0.00 0.00 0.00 }")
    l1=$(echo "$lraw"  | awk '{print $2}')
    l5=$(echo "$lraw"  | awk '{print $3}')
    l15=$(echo "$lraw" | awk '{print $4}')

    printf '{"uptime_secs":%d,"load_1":%s,"load_5":%s,"load_15":%s}' \
        "$uptime_secs" "$l1" "$l5" "$l15"
}

collect_memory() {
    # macOS inactive 페이지는 reclaim 가능 → (free+spec+inactive)/total 로 계산.
    # 이전 (free+spec)/total 은 실제 여유를 2% 로 과소 측정하는 버그가 있었음.
    local free_pct=0
    free_pct=$(python3 - <<'PYEOF' 2>/dev/null || echo 0
import subprocess, re
try:
    out = subprocess.check_output(['vm_stat'], text=True)
    def gp(pat):
        m = re.search(pat, out)
        return int(m.group(1).replace('.','')) if m else 0
    free  = gp(r'Pages free:\s+(\S+)')
    spec  = gp(r'Pages speculative:\s+(\S+)')
    wired = gp(r'Pages wired down:\s+(\S+)')
    act   = gp(r'Pages active:\s+(\S+)')
    inact = gp(r'Pages inactive:\s+(\S+)')
    total = free + spec + wired + act + inact
    # inactive 포함 (macOS 는 압박 시 즉시 회수 가능)
    avail = free + spec + inact
    print(round(avail * 100 / total) if total > 0 else 0)
except Exception:
    print(0)
PYEOF
    )

    # swap (vm.swapusage 형식: "total = 2048.00M  used = 100.50M  free = 1947.50M")
    local swap_raw swap_used_mb=0 swap_free_mb=0
    swap_raw=$(sysctl -n vm.swapusage 2>/dev/null || echo "")
    if [[ -n "$swap_raw" ]]; then
        swap_used_mb=$(echo "$swap_raw" | python3 -c \
            "import sys,re; m=re.search(r'used = ([0-9.]+)',sys.stdin.read()); print(m.group(1) if m else 0)" 2>/dev/null || echo 0)
        swap_free_mb=$(echo "$swap_raw" | python3 -c \
            "import sys,re; m=re.search(r'free = ([0-9.]+)',sys.stdin.read()); print(m.group(1) if m else 0)" 2>/dev/null || echo 0)
    fi

    printf '{"free_pct":%d,"swap_used_mb":%s,"swap_free_mb":%s}' \
        "$free_pct" "$swap_used_mb" "$swap_free_mb"
}

collect_disk() {
    local root_free_gb=0 runner_free_gb=0

    root_free_gb=$(df -g / 2>/dev/null | awk 'NR==2{print $4}' || echo 0)

    # 첫 번째로 찾은 runner _work dir
    local runner_work_dir
    runner_work_dir=$(find "$HOME" -maxdepth 3 -name "_work" -type d 2>/dev/null | head -1 || echo "")
    if [[ -n "$runner_work_dir" ]]; then
        runner_free_gb=$(df -g "$runner_work_dir" 2>/dev/null | awk 'NR==2{print $4}' || echo "$root_free_gb")
    else
        runner_free_gb=$root_free_gb
    fi

    printf '{"root_free_gb":%s,"runner_work_free_gb":%s}' \
        "$root_free_gb" "$runner_free_gb"
}

collect_thermal() {
    local therm_out throttled="false"
    therm_out=$(pmset -g therm 2>/dev/null | tr '\n' ' ' | sed 's/"/\\"/g' || echo "")

    # CPU_Speed_Limit < 100 일 때만 throttled (100 이면 정상; GPU_Throttle 은 판단 제외)
    local cpu_limit
    cpu_limit=$(echo "$therm_out" | python3 -c \
        "import sys,re; m=re.search(r'CPU_Speed_Limit\s*=\s*(\d+)',sys.stdin.read()); print(m.group(1) if m else 100)" 2>/dev/null || echo 100)
    if [[ "$cpu_limit" -lt 100 ]] 2>/dev/null; then
        throttled="true"
    fi

    printf '{"throttled":%s,"cpu_speed_limit_pct":%s}' "$throttled" "$cpu_limit"
}

collect_runners() {
    # ps -axo 는 launchd 환경에서도 모든 사용자 프로세스를 조회 가능.
    # pgrep -c -f 는 launchd 자식 컨텍스트에서 타 사용자 프로세스를 보지 못할 수 있음.
    local listeners=0 workers=0
    if ! ps -axo command &>/dev/null 2>&1; then
        printf '{"listener_count":null,"worker_count":null,"_unknown":"unknown_runners"}'
        return
    fi
    listeners=$(ps -axo command 2>/dev/null | grep -c "Runner\.Listener" || echo 0)
    workers=$(ps -axo command 2>/dev/null | grep -c "Runner\.Worker" || echo 0)
    printf '{"listener_count":%d,"worker_count":%d}' "$listeners" "$workers"
}

collect_github() {
    # curl time_total (초) → ms
    local time_s reachable="false" latency_ms=9999
    time_s=$(curl -s -o /dev/null -w "%{time_total}" --max-time 10 \
        "https://api.github.com" 2>/dev/null || echo "9.999")
    latency_ms=$(python3 -c "print(int(float('$time_s') * 1000))" 2>/dev/null || echo 9999)
    [[ "$latency_ms" -lt 9000 ]] && reachable="true"
    printf '{"latency_ms":%d,"reachable":%s}' "$latency_ms" "$reachable"
}

collect_netspeed() {
    # /usr/bin/networkQuality 절대경로 사용 (launchd PATH 에 미포함 가능)
    local NQ_BIN="/usr/bin/networkQuality"

    local now_epoch
    now_epoch=$(date +%s)

    if [[ -f "$NETSPEED_CACHE" ]]; then
        local cached_ok
        cached_ok=$(python3 - "$now_epoch" "$NETSPEED_CACHE" <<'PYEOF' 2>/dev/null || echo "miss"
import json, sys
now = int(sys.argv[1])
try:
    d = json.load(open(sys.argv[2]))
    age = now - int(d.get('_ts', 0))
    # dl_mbps=0 캐시는 miss 처리 → 재측정
    if age < 3600 and not (d.get('dl_mbps', 0) == 0 and d.get('ul_mbps', 0) == 0):
        d['cached'] = True
        d.pop('_ts', None)
        d.pop('_unknown', None)
        print(json.dumps(d))
    else:
        print("miss")
except Exception:
    print("miss")
PYEOF
        )
        if [[ "$cached_ok" != "miss" ]]; then
            echo "$cached_ok"
            return
        fi
    fi

    # networkQuality 측정 시도 (launchd 환경에서 Ethernet·잠금화면 제한으로 0/0 반환 가능)
    local dl=0 ul=0 rpm=0
    if [[ -x "$NQ_BIN" ]]; then
        local nq_out
        nq_out=$("$NQ_BIN" -s -c 2>/dev/null | tail -1 || echo "{}")
        dl=$(echo "$nq_out" | python3 -c \
            "import json,sys; d=json.load(sys.stdin); print(round(d.get('dl_throughput',0)/1e6,1))" 2>/dev/null || echo 0)
        ul=$(echo "$nq_out" | python3 -c \
            "import json,sys; d=json.load(sys.stdin); print(round(d.get('ul_throughput',0)/1e6,1))" 2>/dev/null || echo 0)
        rpm=$(echo "$nq_out" | python3 -c \
            "import json,sys
d=json.load(sys.stdin)
r=d.get('responsiveness',0)
print(r.get('rpm',r) if isinstance(r,dict) else r)" 2>/dev/null || echo 0)
    fi

    # networkQuality 실패(dl=0) 또는 미설치 → curl 로 dl_mbps 대체 측정 (ul·rpm=null 허용)
    if python3 -c "import sys; sys.exit(0 if float('${dl:-0}')==0 else 1)" 2>/dev/null; then
        local curl_bps
        curl_bps=$(curl -s -o /dev/null -w "%{speed_download}" --max-time 15 \
            "https://speed.cloudflare.com/__down?bytes=10000000" 2>/dev/null || echo "0")
        dl=$(python3 -c "print(round(float('${curl_bps:-0}') * 8 / 1e6, 1))" 2>/dev/null || echo 0)
        ul="null"
        rpm="null"
    fi

    # 여전히 0 (두 방법 모두 실패) → null + unknown_netspeed
    if python3 -c "import sys; sys.exit(0 if float('${dl:-0}')==0 else 1)" 2>/dev/null; then
        printf '{"dl_mbps":null,"ul_mbps":null,"rpm":null,"_unknown":"unknown_netspeed"}'
        return
    fi

    # 캐시 저장
    printf '{"dl_mbps":%s,"ul_mbps":%s,"rpm":%s,"_ts":%d}' \
        "$dl" "$ul" "$rpm" "$now_epoch" > "$NETSPEED_CACHE"

    printf '{"dl_mbps":%s,"ul_mbps":%s,"rpm":%s,"cached":false}' "$dl" "$ul" "$rpm"
}

collect_postgres() {
    local alive="false"
    if command -v pg_isready &>/dev/null; then
        pg_isready -h localhost -p 5432 -U postgres &>/dev/null 2>&1 && alive="true"
    elif command -v psql &>/dev/null; then
        psql -h localhost -U postgres -c "SELECT 1" &>/dev/null 2>&1 && alive="true"
    fi
    printf '{"alive":%s}' "$alive"
}

collect_tailscale() {
    # 절대경로 우선 (launchd PATH 에 Tailscale.app 미포함 가능)
    local TS_BIN=""
    for candidate in \
        "/Applications/Tailscale.app/Contents/MacOS/Tailscale" \
        "/usr/local/bin/tailscale" \
        "/opt/homebrew/bin/tailscale"; do
        if [[ -x "$candidate" ]]; then
            TS_BIN="$candidate"
            break
        fi
    done

    if [[ -z "$TS_BIN" ]]; then
        printf '{"up":null,"ip":null,"_unknown":"unknown_tailscale"}'
        return
    fi

    local up="false" ip=""
    local ts_json
    ts_json=$("$TS_BIN" status --json 2>/dev/null || echo "{}")
    up=$(echo "$ts_json" | python3 -c \
        "import json,sys; d=json.load(sys.stdin); print('true' if d.get('BackendState','')=='Running' else 'false')" \
        2>/dev/null || echo "false")
    ip=$(echo "$ts_json" | python3 -c \
        "import json,sys; d=json.load(sys.stdin); ips=d.get('Self',{}).get('TailscaleIPs',[]); print(ips[0] if ips else '')" \
        2>/dev/null || echo "")

    printf '{"up":%s,"ip":"%s"}' "$up" "$ip"
}

# ── W9: 현재 실행 중인 잡 수집 (각 runner _diag Worker 로그 파싱) ──────────────

collect_running_jobs() {
    # health.sh 변경은 아이맥 pull 만으로 반영 (plist 재설치 불필요)
    # W9(R0-V): _runner_dir 규칙 — actions-runner-ci-box-{sp-heavy,sp-light,fork-heavy,fork-light}
    python3 - \
        "$HOME/actions-runner-ci-box-sp-heavy" \
        "$HOME/actions-runner-ci-box-sp-light" \
        "$HOME/actions-runner-ci-box-fork-heavy" \
        "$HOME/actions-runner-ci-box-fork-light" <<'PYEOF' 2>/dev/null || echo "[]"
import sys, json, re, os, time, subprocess

primary_dirs = sys.argv[1:]
result = []

# 기본 4경로 중 _diag 가 하나도 없으면 find 로 동적 탐색 (폴백)
def has_diag(d):
    return os.path.isdir(os.path.join(d, '_diag'))

runner_dirs = primary_dirs
if not any(has_diag(d) for d in primary_dirs):
    try:
        find_out = subprocess.check_output(
            ['find', os.path.expanduser('~'), '-maxdepth', '2', '-type', 'd', '-name', '_diag'],
            timeout=10, stderr=subprocess.DEVNULL, text=True,
        ).strip().split('\n')
        runner_dirs = [os.path.dirname(d) for d in find_out if d]
    except Exception:
        runner_dirs = primary_dirs

for runner_dir in runner_dirs:
    diag = os.path.join(runner_dir, '_diag')
    if not os.path.isdir(diag):
        continue

    # 가장 최신 Worker_*.log
    logs = sorted(
        [f for f in os.listdir(diag) if f.startswith('Worker_') and f.endswith('.log')],
        reverse=True,
    )
    if not logs:
        continue

    latest = os.path.join(diag, logs[0])

    # 로그 나이 확인 (60분 초과 → 실행 중 아님)
    try:
        age = time.time() - os.path.getmtime(latest)
        if age > 3600:
            continue
    except Exception:
        continue

    # 로그 끝 확인: "Job completed." 있으면 완료
    try:
        log_size = os.path.getsize(latest)
        with open(latest, 'rb') as f:
            f.seek(max(0, log_size - 2048))
            tail = f.read().decode('utf-8', errors='replace')
        if 'Job completed.' in tail:
            continue
    except Exception:
        continue

    # 잡 정보 파싱 (로그 앞 80KB)
    try:
        with open(latest, 'r', errors='replace') as f:
            content = f.read(81920)
    except Exception:
        continue

    info = {
        'runner_name': os.path.basename(runner_dir),
    }

    m = re.search(r'"jobDisplayName"\s*:\s*"([^"]+)"', content)
    if m:
        info['job'] = m.group(1)

    repo_m = re.search(r'"k"\s*:\s*"repository"\s*,\s*"v"\s*:\s*"([^"]+)"', content)
    if repo_m:
        info['repo'] = repo_m.group(1)

    wf_m = re.search(r'"k"\s*:\s*"workflow"\s*,\s*"v"\s*:\s*"([^"]+)"', content)
    if wf_m:
        info['workflow'] = wf_m.group(1)

    hr_m = re.search(r'"k"\s*:\s*"head_ref"\s*,\s*"v"\s*:\s*"([^"]*)"', content)
    if hr_m:
        info['head_ref'] = hr_m.group(1)

    en_m = re.search(r'"k"\s*:\s*"event_name"\s*,\s*"v"\s*:\s*"([^"]+)"', content)
    if en_m:
        info['event_name'] = en_m.group(1)

    # PR 번호 (pull_request 이벤트: github.event.number)
    if info.get('event_name') == 'pull_request':
        pr_m = re.search(r'"k"\s*:\s*"number"\s*,\s*"v"\s*:\s*["\']?(\d+)["\']?', content[:65536])
        if pr_m:
            info['pr'] = pr_m.group(1)

    # 시작 시각 (로그 첫 줄 타임스탬프)
    start_m = re.search(r'\[(\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}Z)', content[:300])
    if start_m:
        info['started_at'] = start_m.group(1).replace(' ', 'T')

    result.append(info)

print(json.dumps(result))
PYEOF
}

# ── W10: TMPDIR 정리 (하루 1회 · M2-1127-M) ──────────────────────────────────

collect_tmp() {
    local cleanup_sh
    cleanup_sh="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/cleanup-tmp.sh"

    if [[ ! -f "$cleanup_sh" ]]; then
        _log "WARN: cleanup-tmp.sh 없음: $cleanup_sh"
        printf '{"current_gb":null,"freed_gb":null,"cleanup_at":null,"ran_this_tick":false}'
        return
    fi

    local result
    result=$(bash "$cleanup_sh" 2>/dev/null) || result='{"current_gb":null,"freed_gb":null,"cleanup_at":null,"ran_this_tick":false}'
    echo "$result"
}

# 마지막 청소(없으면 첫 시도) 뒤 지난 시간. 도장 파일은 cleanup-tmp.sh 가 쓴다. 기록이 없으면 null.
tmp_uncleaned_hours() {
    local f v
    for f in "$HOME/.ci-box-cleanup-tmp-stamp" "$HOME/.ci-box-cleanup-tmp-deferred"; do
        v=$(cat "$f" 2>/dev/null)
        if [[ "$v" =~ ^[1-9][0-9]{0,11}$ ]]; then
            echo $(( ($(date +%s) - v) / 3600 ))
            return
        fi
    done
    echo null
}

# ── 판정 ──────────────────────────────────────────────────────────────────────

judge_health() {
    local mem_free_pct="$1"
    local root_free_gb="$2"
    local runner_free_gb="$3"
    local listener_count="$4"   # "null" 이면 측정 불가 → unknown_runners 로만
    local github_latency_ms="$5"
    local extra_unknowns="${6:-}"  # 쉼표 구분 unknown_* 목록
    local tmp_hours="${7:-null}"   # 임시 파일을 못 치운 시간

    python3 - "$mem_free_pct" "$root_free_gb" "$runner_free_gb" "$listener_count" "$github_latency_ms" "$extra_unknowns" "$tmp_hours" <<'PYEOF'
import sys, json
def to_num(s, cast):
    return None if s == 'null' else cast(s)

mem_pct   = to_num(sys.argv[1], float)
root_gb   = to_num(sys.argv[2], float)
runner_gb = to_num(sys.argv[3], float)
listeners = to_num(sys.argv[4], int)
gh_ms     = to_num(sys.argv[5], int)
unknowns  = [u for u in sys.argv[6].split(',') if u]
tmp_hours = to_num(sys.argv[7], int)

level   = "ok"
reasons = list(unknowns)  # unknown_* 는 추가 (bad 판정 미포함)

# 메모리 여유 <15% → warn
if mem_pct is not None and mem_pct < 15:
    level = "warn" if level == "ok" else level
    reasons.append(f"memory_free_{int(mem_pct)}pct_lt_15")

# 디스크 / <15GB → bad, <30GB → warn (M2-1127-M 임계값 강화)
if root_gb is not None and root_gb < 15:
    level = "bad"
    reasons.append(f"root_disk_{root_gb:.0f}gb_lt_15")
elif root_gb is not None and root_gb < 30:
    level = "warn" if level == "ok" else level
    reasons.append(f"root_disk_{root_gb:.0f}gb_lt_30")

# 러너 _work 디스크 <10GB → bad
if runner_gb is not None and runner_gb < 10:
    level = "bad"
    reasons.append(f"runner_disk_{runner_gb:.0f}gb_lt_10")

# 러너 수 <4 → bad (null 이면 unknown_runners 로만, bad 아님)
if listeners is not None and listeners < 4:
    level = "bad"
    reasons.append(f"runners_{listeners}_lt_4")

# GitHub 지연 >1500ms → warn
if gh_ms is not None and gh_ms > 1500:
    level = "warn" if level == "ok" else level
    reasons.append(f"github_latency_{gh_ms}ms_gt_1500")

# 임시 파일을 72시간 넘게 못 치움 → warn (잡이 돌면 안 지우고 알리기만 한다 · M3-1219-C)
if tmp_hours is not None and tmp_hours >= 72:
    level = "warn" if level == "ok" else level
    reasons.append(f"tmp_cleanup_overdue_{tmp_hours}h_gt_72")

print(json.dumps({"health": level, "reasons": reasons}))
PYEOF
}

# ── push ──────────────────────────────────────────────────────────────────────

push_to_relay() {
    local json="$1"

    # gh 인증 확인 (없으면 경고만, non-fatal)
    if ! gh auth status &>/dev/null 2>&1; then
        _log "WARN: gh auth 없음 — push 건너뜀. 'gh auth login' 실행 필요"
        return 0
    fi

    # shallow clone (없으면 생성, 있으면 fetch)
    if [[ ! -d "$RELAY_CLONE_DIR/.git" ]]; then
        _log "relay clone 생성: $RELAY_CLONE_DIR"
        if ! git clone --depth=1 "$RELAY_REMOTE" "$RELAY_CLONE_DIR" 2>&1 | tee -a "$LOG_FILE"; then
            _log "WARN: relay clone 실패 — push 건너뜀"
            return 0
        fi
        # gh credential helper 등록
        git -C "$RELAY_CLONE_DIR" config credential.helper \
            "!/opt/homebrew/bin/gh auth git-credential" 2>/dev/null || true
    fi

    # 최신 main 으로 리셋
    git -C "$RELAY_CLONE_DIR" fetch --depth=1 origin main 2>&1 | tee -a "$LOG_FILE" || {
        _log "WARN: fetch 실패 — push 건너뜀"
        return 0
    }
    git -C "$RELAY_CLONE_DIR" reset --hard origin/main 2>/dev/null

    # 상태 파일 기록
    mkdir -p "$(dirname "$RELAY_CLONE_DIR/$STATUS_PATH")"
    echo "$json" > "$RELAY_CLONE_DIR/$STATUS_PATH"
    git -C "$RELAY_CLONE_DIR" add "$STATUS_PATH"

    # 변경 없으면 종료
    if git -C "$RELAY_CLONE_DIR" diff --cached --quiet; then
        _log "변경 없음 — commit 건너뜀"
        return 0
    fi

    local ts_short health
    ts_short=$(date -u +"%Y-%m-%dT%H:%M:%SZ")
    health=$(echo "$json" | python3 -c \
        "import json,sys; print(json.load(sys.stdin).get('health','?'))" 2>/dev/null || echo "?")

    git -C "$RELAY_CLONE_DIR" \
        -c user.name="ci-box" \
        -c user.email="ci-box@ci-box.local" \
        commit -m "chore(ci-box): heartbeat ${ts_short} health=${health}" \
        2>&1 | tee -a "$LOG_FILE"

    # push (충돌 시 rebase 재시도 · 실패 non-fatal)
    local retry=3
    while [[ $retry -gt 0 ]]; do
        if git -C "$RELAY_CLONE_DIR" push origin HEAD:main 2>&1 | tee -a "$LOG_FILE"; then
            _log "push 성공 health=${health}"
            return 0
        fi
        retry=$(( retry - 1 ))
        _log "push 실패 — rebase 재시도 (남은 횟수: $retry)"
        git -C "$RELAY_CLONE_DIR" fetch origin main 2>/dev/null || break
        if ! git -C "$RELAY_CLONE_DIR" rebase origin/main 2>&1 | tee -a "$LOG_FILE"; then
            git -C "$RELAY_CLONE_DIR" rebase --abort 2>/dev/null || true
            break
        fi
    done

    _log "WARN: push 최종 실패 — non-fatal, 다음 tick 에 재시도"
    return 0
}

# node 경로 탐색. PATH → Homebrew → /usr/local → nvm(가장 높은 버전).
# launchd PATH 에는 nvm 이 없어 직접 뒤진다.
find_node() {
    local c v
    for c in "$(command -v node 2>/dev/null)" /opt/homebrew/bin/node /usr/local/bin/node; do
        [[ -n "$c" && -x "$c" ]] && { echo "$c"; return 0; }
    done
    while IFS= read -r v; do
        c="$HOME/.nvm/versions/node/v$v/bin/node"
        [[ -x "$c" ]] && { echo "$c"; return 0; }
    done < <(ls "$HOME/.nvm/versions/node" 2>/dev/null | sed -n 's/^v//p' | sort -t. -k1,1nr -k2,2nr -k3,3nr)
    return 1
}

# ── peer-watch: iMac → Air 감시 (M1-1211-E) ───────────────────────────────────
# Air 러너의 runner-status 보고가 30분 넘게 없으면 GitHub 이슈(label alert)로 Kyu 폰에 알림 · 복구 시 자동 close.
# 판정 스크립트는 방금 origin/main 으로 맞춘 relay clone 의 것을 씀 → 머지되면 재설치 없이 최신 반영.
# 실패해도 heartbeat 에는 영향 없음 (non-fatal).
peer_watch_air() {
    local pw="$RELAY_CLONE_DIR/scripts/peer-watch.mjs" node_bin=""
    [[ -f "$pw" ]] || { _log "peer-watch: 스크립트 없음(아직 main 미반영) — 건너뜀"; return 0; }
    node_bin=$(find_node)
    [[ -n "$node_bin" ]] || { _log "WARN: peer-watch: node 없음(nvm 경로도 확인함) — 'brew install node' 필요"; return 0; }
    local out
    out=$("$node_bin" "$pw" --target air --repo-dir "$RELAY_CLONE_DIR" --sync 2>&1 | tail -3)
    _log "peer-watch(air): $out"
    return 0
}

# ── main ──────────────────────────────────────────────────────────────────────

main() {
    _log "=== ci-box health 수집 시작 (dry_run=$DRY_RUN) ==="

    local ts uptime_j memory_j disk_j thermal_j runners_j github_j netspeed_j postgres_j tailscale_j health_j tmp_j
    ts=$(date -u +"%Y-%m-%dT%H:%M:%SZ")

    _log "uptime/load..."
    uptime_j=$(collect_uptime_load)
    _log "memory..."
    memory_j=$(collect_memory)
    _log "disk..."
    disk_j=$(collect_disk)
    _log "thermal..."
    thermal_j=$(collect_thermal)
    _log "runners..."
    runners_j=$(collect_runners)
    _log "github latency..."
    github_j=$(collect_github)
    _log "netspeed (캐시 or 측정)..."
    netspeed_j=$(collect_netspeed)
    _log "postgres..."
    postgres_j=$(collect_postgres)
    _log "tailscale..."
    tailscale_j=$(collect_tailscale)
    _log "running jobs (Worker 로그)..."
    running_jobs_j=$(collect_running_jobs)
    _log "tmp cleanup (하루 1회)..."
    tmp_j=$(collect_tmp)

    # 판정용 값 추출 (null 이면 "null" 문자열)
    local mem_free_pct root_free_gb runner_free_gb listener_count github_latency_ms extra_unknowns
    mem_free_pct=$(echo "$memory_j"  | python3 -c "import json,sys; v=json.load(sys.stdin).get('free_pct');         print('null' if v is None else v)" 2>/dev/null || echo null)
    root_free_gb=$(echo "$disk_j"    | python3 -c "import json,sys; v=json.load(sys.stdin).get('root_free_gb');      print('null' if v is None else v)" 2>/dev/null || echo null)
    runner_free_gb=$(echo "$disk_j"  | python3 -c "import json,sys; v=json.load(sys.stdin).get('runner_work_free_gb'); print('null' if v is None else v)" 2>/dev/null || echo null)
    listener_count=$(echo "$runners_j" | python3 -c "import json,sys; v=json.load(sys.stdin).get('listener_count'); print('null' if v is None else v)" 2>/dev/null || echo null)
    github_latency_ms=$(echo "$github_j" | python3 -c "import json,sys; v=json.load(sys.stdin).get('latency_ms');   print('null' if v is None else v)" 2>/dev/null || echo null)

    # _unknown 필드 수집 (각 collect 함수가 측정 불가 시 삽입)
    extra_unknowns=$(python3 - "$runners_j" "$netspeed_j" "$tailscale_j" <<'PYEOF' 2>/dev/null || echo ""
import json, sys
unknowns = []
for arg in sys.argv[1:]:
    try:
        d = json.loads(arg)
        u = d.get('_unknown')
        if u:
            unknowns.append(u)
    except Exception:
        pass
print(','.join(unknowns))
PYEOF
    )

    health_j=$(judge_health "$mem_free_pct" "$root_free_gb" "$runner_free_gb" "$listener_count" "$github_latency_ms" "${extra_unknowns:-}" "$(tmp_uncleaned_hours)")

    # 최종 JSON 조립 (_unknown 내부 필드 제거)
    local json
    json=$(python3 - \
        "$ts" "$uptime_j" "$memory_j" "$disk_j" "$thermal_j" \
        "$runners_j" "$github_j" "$netspeed_j" "$postgres_j" "$tailscale_j" "$health_j" \
        "$running_jobs_j" "$tmp_j" <<'PYEOF'
import json, sys
def clean(d):
    if isinstance(d, dict):
        return {k: clean(v) for k, v in d.items() if k != '_unknown'}
    return d
out = {
    "ts":        sys.argv[1],
    "uptime":    clean(json.loads(sys.argv[2])),
    "memory":    clean(json.loads(sys.argv[3])),
    "disk":      clean(json.loads(sys.argv[4])),
    "thermal":   clean(json.loads(sys.argv[5])),
    "runners":   clean(json.loads(sys.argv[6])),
    "github":    clean(json.loads(sys.argv[7])),
    "netspeed":  clean(json.loads(sys.argv[8])),
    "postgres":  clean(json.loads(sys.argv[9])),
    "tailscale": clean(json.loads(sys.argv[10])),
}
out.update(json.loads(sys.argv[11]))
# W9: runners.current — 현재 실행 중 잡 목록
try:
    out["runners"]["current"] = json.loads(sys.argv[12])
except Exception:
    out["runners"]["current"] = []
# W10: tmp — TMPDIR 정리 통계
try:
    tmp_raw = json.loads(sys.argv[13])
    out["tmp"] = {
        "current_gb":  tmp_raw.get("current_gb"),
        "freed_gb":    tmp_raw.get("freed_gb"),
        "cleanup_at":  tmp_raw.get("cleanup_at"),
    }
except Exception:
    out["tmp"] = {"current_gb": None, "freed_gb": None, "cleanup_at": None}
print(json.dumps(out, indent=2))
PYEOF
    )

    _log "판정: $(echo "$json" | python3 -c "import json,sys; d=json.load(sys.stdin); print(d['health'], d.get('reasons',[]))" 2>/dev/null)"

    if [[ "$DRY_RUN" -eq 1 ]]; then
        echo "$json"
        _log "=== dry-run 완료 — push 없음 ==="
        return 0
    fi

    push_to_relay "$json"
    peer_watch_air
    _log "=== ci-box health 완료 ==="
}

main "$@"
