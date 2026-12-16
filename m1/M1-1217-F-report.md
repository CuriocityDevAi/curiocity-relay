M1-1217-F · 착지 · relay PR #317 · token-meter 를 기기별로 나누고 watchdog 을 iMac ci-box 러너 4대 기준으로 바꿈 (시험 초록 · Air 재설치 필요)

쉬운 말 결론
1. 어긋나 있던 것: 토큰 측정기가 맥북프로에서 돌아 12-11 부터 Air 허브 기록이 전부 "로그 없음"으로 덮였다(172건 중 169건). CI 러너 감시도 꺼진 맥북프로 러너 이름을 보면서 Air(러너 없음)에서 헛재시작을 시도하고 있었다.
2. 고친 것: 측정기는 이 기기 일감만 세어 기기별 파일(air = `<날짜>.jsonl` · imac = `<날짜>.imac.jsonl`)에 쓰고, 허브 로그가 없는 기기에서는 쓰지 않는다. 감시는 iMac 러너 4대(ci-box-*-imac)를 보고 iMac 에서만 움직인다.
3. 다시 깔 것: Air 에 token-meter launchd 설치 · 맥북프로의 token-meter 내리기. iMac 은 지금 없음(예비 허브를 돌릴 때만 설치).

기기 이름 표준: Air = AIR-M1 · air / iMac = IMAC-M1 · imac / 맥북프로 = MBP-M1 · mbp (코드에서는 device-config 의 device 한 곳에서 읽음)

## PR
- https://github.com/CuriocityDevAi/curiocity-relay/pull/317 (브랜치 M1-1217-F · 머지 안 함)
- 커밋: c9e1642ac (gh-watchdog) · d1bb312d7 (token-meter)
- 건드린 파일 7개: scripts/lib/gh-runner-watchdog.mjs · scripts/test/hub-runner-gh-watchdog.test.mjs · scripts/token-meter/{device.mjs(새), extract.mjs, extract.test.mjs, run.sh(주석), com.curiocity.token-meter.plist(주석)}
- 손대지 않음: hub-runner-v8.11.mjs · job-procs.mjs · device-config.mjs(읽기만) · sim/** · ledger/** · ledger-* · sim-channel-watch*

## 어긋남 표

| # | 곳 | 지금 값 | 배치상 맞는 값 | 처리 |
|---|---|---|---|---|
| 1 | token-meter 도는 기기 | 맥북프로 (Air launchctl 에 없음 · Air 에 tokens clone 없음) | Air | 재설치 (범위 밖) |
| 2 | token-meter 가 읽는 ~/.hub-runner · ~/.claude | 맥북프로 HOME → log-not-found | 허브 기기 | 고침: 로그 없으면 안 씀 |
| 3 | 기록의 기기 이름 · 파일 | 없음 · `<날짜>.jsonl` 하나를 덮어씀 | device 필드 · 기기별 파일 | 고침 |
| 4 | 일감 범위 | 모든 기기 | 이 기기 claim 만 | 고침 |
| 5 | watchdog GH 러너 이름 | Youngkyus-MacBook-Pro-M1 · curiocity-mac-* (offline) | ci-box-*-imac (online) | 고침 |
| 6 | watchdog launchd 레이블 | 맥북 이름 | actions.runner.<org>-<repo>.ci-box-*-imac | 고침 |
| 7 | watchdog svc.sh 경로 | ~/actions-runner{,-light,-fork,-fork-light} | ~/actions-runner-ci-box-<slot> | 고침 (iMac 디스크 미검증) |
| 8 | watchdog 도는 기기 | Air (partial 실패 4대 2/2 · 12-13 svc.sh not found 기록) | iMac 만 | 고침 |
| 9 | scripts/lib/local-ci.mjs:24-27 | 맥북 러너 | ci-box | 제안만 |
| 10 | scripts/ci-box/lib/runner.sh:7-11 주석 | 맥북 이름을 "현행"으로 | 은퇴 표기 | 제안만 |
| 11 | hubs-peek.sh:7 · hubview.sh:13 · hubview-live.sh:13 | AIR-M1 하드코딩 3곳 | 값 맞음 · 한 곳으로 | 제안만 |
| 12 | hub-runner-v8.11.mjs:5282 | checkLaunchdRegisteredFn 미주입 | 주입 | 제안만 |
| 13~17 | peer-watch.mjs · ci-history classifyRunnerKind · ci-offload-impact · ci-box README/setup · device-config DEFAULT_DEVICE | — | 맞음 | 그대로 |

## 선택지 · 채택 · 이유
- watchdog 기기 판정: hostname / device-config / 러너 폴더 존재 → device-config 채택 + 폴더 존재는 보조. hub-runner 와 같은 출처 · 하드코딩 안 늘림 · 깨지면 안전측.
- 측정 파일 나누기: 모든 기기 접미사 / air 는 이름 그대로 → 후자. `<날짜>.jsonl` 을 읽는 ledger 문서들이 그대로 동작.
- 설정 없는 맥북프로가 air 로 여겨지는 문제: hostname 막기 / "로그가 하나도 없으면 안 씀" → 후자. 원인으로 막고 이름 하드코딩 없음.

## 시험 (실측 · 로그는 scratchpad)
- watchdog 새 시험: 빨강 = `SyntaxError: does not provide an export named 'CI_RUNNER_DEVICE'` (exit 1) → 초록 `node --test scripts/test/hub-runner-gh-watchdog.test.mjs` = 37/37 (exit 0 · 기존 31 + 새 T31~T36)
- 옛 코드 재현(러너 폴더 없는 기기 · stuck 3틱): 옛 = `alert: exec failed 2x: svc.sh not found: ~/actions-runner/svc.sh` · 새 = `alert: null · not-ci-device`
- token-meter 새 시험: 빨강 `Results: 29 passed, 5 failed` (exit 1) → 초록 `node scripts/token-meter/extract.test.mjs` = 34 passed, 0 failed (exit 0 · 기존 12 + 새 22)
- 기존 시험 합계:
  - `node --test scripts/test/*.test.mjs` = 903 · pass 891 · fail 12 — origin/main 그대로 897 · 885 · 12, 실패 목록 diff 동일(이 PR 무관)
  - `node --test scripts/__tests__/*.test.mjs` = 718 · pass 717 · fail 1 (tower-v4 plan.json 스키마) — origin/main 도 같은 1 실패
  - `node scripts/hub-runner-v8.11.mjs --selftest-watchdog-fork-wake` = PASS · 4 checks (exit 0)
- 로그: /private/tmp/claude-501/s/792971767923/scratchpad/{wd-red.log, wd-green.log, tm-red.log, tm-green.log, all-test.log, base-test.log, all-tests2.log}

## SSH 읽기 전용 확인
- 이 세션이 Air(hostname AIR-M1) 에서 돌아 Air 는 로컬 확인: launchctl = sim-always-on · hubs-tmux · mem-log · hub-runner · peer-watch · tg-session (token-meter 없음) · ~/actions-runner* 없음 · ~/.hub-runner/config.json 없음(=air) · ~/projects/curiocity-relay-tokens 없음
- `ssh air` · `ssh imac` = Could not resolve hostname → iMac 미검증. GitHub 러너 목록(gh api)으로 ci-box-*-imac 4대 online · 맥북 4대 offline 확인.
- 맥북프로에서 token-meter 가 돈다는 것은 간접 근거(Air 에 없음 + 12-16 집계 커밋 03:51 KST + 로그 전부 없음) — 직접 미검증.

## 설치 다시 필요
- Air: token-meter 설치(~/projects/curiocity-relay-tokens clone + plist load). watchdog 은 hub-runner 자가 업데이트로 반영.
- iMac: 지금 없음. 예비 허브를 돌릴 때만 token-meter · 러너 폴더/레이블 실측.
- 맥북프로: token-meter launchd 내리기(안 내려도 새 코드는 아무것도 안 씀).

## 후속 (범위 밖 · 제안만)
1. local-ci.mjs:24-27 LOCAL_RUNNERS 를 ci-box 로
2. ci-box/lib/runner.sh:7 주석 정정
3. hubs-peek.sh · hubview*.sh 의 AIR-M1 3곳을 한 곳으로
4. hub-runner-v8.11.mjs:5282 checkLaunchdRegisteredFn 주입
5. Air 설치 뒤 12-11~16 소급(`extract.mjs --since 2026-12-11 --until 2026-12-16`)
6. launchd 재배치(Air 설치 · 맥북프로 내리기 · iMac 경로 실측)

## 이연 순증감
- 새로 미룬 것 6 (위 후속 1~6) − 끝낸 미룬 것 1 (plan.json held "token-meter · watchdog · 기기 라벨") = **+5**
