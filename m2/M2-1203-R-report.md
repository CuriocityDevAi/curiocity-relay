# M2-1203-R — gh-runner-watchdog 진단·수정 리포트

PR #165 · partial 오판 원인: ciData.partial=true 시 GH API 일과성 offline(44초 간격) 판정에 즉시 반응 + consecutiveFailures가 통상 경로에서 리셋되어 max-failures 무력화 · svc.sh 실패 원인: defaultExec가 runner 디렉토리 외부에서 svc.sh 호출 → pwd 기반 ./bin/actions.runner.plist.template 조회 실패("Must run from runner root or install is corrupt") · 수정 ✓

## 진단 결과

### REQ1 — "partial" 판정 기준 · online 러너를 partial 로 보는 이유

`ciData.partial === true`(CI health 수집 중 한 repo 조회 실패)가 되면 partial-but-safe 경로 진입. 이 경로에서 GH API를 조회해 `status === 'offline'` 이면 재시작 시도. 로그 패턴:

- 10:44:29 → mac-light `gh_status=online` → skip
- 10:45:13 → mac-light 재시작 시도 → exec 실패

원인: GH API가 44초 간격에서 online → offline으로 일과성 전환. 단 1회 offline 판정만으로 재시작 조건 충족.

### REQ2 — svc.sh stop/start 실패 원인

**파일:줄**: `scripts/lib/gh-runner-watchdog.mjs:261` (수정 전)

```
execFileAsync('sh', ['-c', `"${abs}" stop && "${abs}" start`], ...)
```

svc.sh 내부:
```bash
RUNNER_ROOT=`pwd`
TEMPLATE_PATH=./bin/actions.runner.plist.template
if [ ! -f "${TEMPLATE_PATH}" ]; then
    failed "Must run from runner root or install is corrupt"
fi
```

hub-runner cwd = relay repo root. svc.sh 실행 시 `pwd` ≠ runner root → `./bin/actions.runner.plist.template` 없음 → stop/start 포함 모든 명령에 앞서 즉시 종료.

**206회 반복 이유**: `consecutivePartialFailures`가 `consecutiveFailures`(통상 경로 `judgeStuck=false` 시 0으로 리셋)에 편승 → partial=false 기간에 카운터 리셋 → partial=true 재발 시 첫 번째 시도 취급으로 무한 반복.

### REQ3 — 수정 내용 (`scripts/lib/gh-runner-watchdog.mjs`)

| 수정 | 내용 |
|------|------|
| `buildSvcCmd(runnerDir)` export | `cd "${runnerDir}" && ./svc.sh stop && ./svc.sh start` |
| `defaultExec` | `buildSvcCmd` 사용 → runner root 에서 svc.sh 실행 |
| `partialOfflineTicks[kind]` | GH offline 판정이 `minOfflineTicks`(기본 2) 연속되어야 재시작 허용. online 판정 시 즉시 0 리셋 |
| `consecutivePartialFailures[kind]` | partial 전용 실패 카운터. 통상 경로가 리셋하지 않음 |
| `lastPartialRestartAt[kind]` | partial 전용 cooldown 기준. 실패 횟수에 따라 지수 backoff (cooldownMs × 2^n, 최대 8×) |
| relay 보고 | 기존 `warn()` + `recordFn()` 활용. 실패 시 `partial-but-safe exec 실패: {kind} {msg}` warn, jsonl에 `consecutive_partial_failures` 필드 포함 |

### REQ4 — 테스트 결과

```
31/31 pass (0 fail)
```

추가 테스트:
- T27: `buildSvcCmd` → `cd runnerDir` 포함 확인
- T28: offline tick 1 → unstable skip; tick 2 → restart
- T29: `consecutivePartialFailures` 통상 경로 경유 후 리셋 안 됨 · backoff cooldown 증가
- T30: `consecutivePartialFailures` maxFailures → max-failures skip

## 러너 버전 교체 절차 (Kyu Mac 반영)

이 PR의 `scripts/lib/gh-runner-watchdog.mjs` 변경은 `hub-runner-v8.8.mjs`, `hub-runner-v8.9.mjs` 모두 동일 lib를 import하므로 lib 변경만으로 적용됨. 단, 현재 실행 중인 `hub-runner-v8.8.0`은 재기동 전까지 이전 lib를 메모리에 유지.

1. 이 PR을 main에 머지
2. `runner-config.json`의 `script`를 `hub-runner-v8.9.mjs`(또는 신규 v8.10)로 갱신 → self-update 자동 재기동
3. `~/.hub-runner/launchd.err.log`에서 `partial-but-safe exec 실패` 소멸, `partial skip: ... gh_status=online` 또는 `offline_ticks=1<2 (unstable)` 만 남는지 확인
