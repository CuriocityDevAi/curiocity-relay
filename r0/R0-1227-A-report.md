R0-1227-A · relay #432 APPROVE · blocker 0 nit 2 · 본 head cb59462fb2613ceddb54d0d3cb525eed03b0c3f1

- 고친 게 먹나: 네. main 에서 빨강이던 3건이 초록이 됐고, 시계를 2030년까지 옮겨도 초록입니다.
- 러너 동작이 그대로인가: 네. 기존 호출부 28곳의 결과가 전과 같습니다.
- 머지해도 되나: 네. 다만 이 PR 과 별개로, 원래 있던 새해 연도 버그 하나는 따로 고치는 것이 좋습니다(nit 1).

- 리뷰: https://github.com/CuriocityDevAi/curiocity-relay/pull/432#pullrequestreview-6520505079 (리포 curiocity-relay · #432 확인함)
- 같은 계정이라 `--approve` 가 거절돼 COMMENT 리뷰로 올렸습니다. 첫 줄은 `판정: APPROVE` 입니다.
- 이연 순증감: +1 (새로 1 = nit 1 새해 연도 버그 · 해소 0)
- 기술 선택지: 없음

## 리뷰 본문
R0-1227-A · curiocity-relay #432 · 본 head `cb59462fb2613ceddb54d0d3cb525eed03b0c3f1` · blocker 0 · nit 2

시험 3건의 빨강이 풀렸고, 러너 동작은 그대로입니다.

**확인한 것**
- 바뀐 파일은 `scripts/lib/usage-limit.mjs` · `scripts/test/hub-runner-usage-limit.test.mjs` 둘뿐입니다. 제품 코드 0줄.
- `node --test scripts/test/hub-runner-usage-limit.test.mjs`: PR head 종료 0 · 11/11, main(`f926c3b443`) 종료 1 · 7/10(M0 · M2 · M3 fixture 실패).
- 호출부: `hub-runner-v8.3`~`v8.11` 의 `detectUsageLimitInScreen` 28곳 모두 인자를 하나만 넘깁니다. `parseResetsAt` 을 직접 부르는 러너 코드는 없습니다. 새 인자는 맨 뒤라 기존 인자 순서는 그대로입니다.
- 기본값: `Date.now` 를 800일 옮겨 가며 main 과 PR 의 두 함수를 `now` 없이 230,400번 비교 → 다른 결과 0.
- 날짜 경계: 12-27 에 본 "Nov 30" → 2027-11-30 · 12-31 에 본 "Jan 1" → 2027-01-01 · 풀리는 시각 1분 전/정각/1초 뒤 모두 기대대로입니다.
- 시계를 2026-11-29 · 2026-12-31 23:59 · 2027-01-01 · 2027-12-15 · 2030-06-01 로 바꿔 시험을 돌려도 모두 11/11 입니다.
- preflight: PR 본문 로그의 셀프테스트 37개가 이 head 와 현재 main 의 `DEFAULT_SELF_UPDATE_PREFLIGHT` 와 똑같고, `node --check` 까지 38항목 모두 status=0 입니다. 로그가 온전해 직접 다시 돌리지는 않았습니다.

**nit (머지를 막지 않음)**
1. 이 PR 전부터 있던 것: `parseResetsAt` 이 시작 연도를 UTC 로 잡아, UTC 보다 늦은 시간대에서는 새해 직후 연도가 하나 밀립니다. `now`=2027-01-01T00:30Z 에 "Dec 31 at 9pm (America/Toronto)" 를 보면 2027-01-01T02:00Z 가 아니라 2028-01-01T02:00Z 가 나옵니다(main 도 같음). 러너는 `resets_at` 이 지나야 일시정지를 자동으로 풀므로, 걸리면 약 1년 멈춘 채로 남습니다. 시작 연도를 `baseYear - 1` 부터 보면 풀립니다. 별도 작업 권장.
2. "경과 날짜" 시험의 마지막 단언(92줄)은 아직 `Date.now()` 를 씁니다. 시계가 2026-11-27 보다 과거일 때만 빨강이라 앞으로 깨지지는 않습니다.

**미검증**: 머지 뒤 실제 러너가 새 코드로 갈아타는 것.

## 실제로 친 명령
별도 워크트리 2개(PR head · origin/main) · 임시 HOME. 끝난 뒤 둘 다 지웠습니다.
```
node --test scripts/test/hub-runner-usage-limit.test.mjs   # PR head → 종료 0 · 11/11
node --test scripts/test/hub-runner-usage-limit.test.mjs   # main f926c3b443 → 종료 1 · 7/10
git grep -nE "(detectUsageLimitInScreen|parseResetsAt)[^a-zA-Z]"   # 호출부 28곳
node bound.mjs <PR> <main>                                 # 종료 0 · 경계 8건 중 7 일치 · 1 은 nit 1(main 도 같음) · 기본값 비교 230,400번 중 차이 0
FAKE_NOW=<날짜> node --import shift.mjs --test 파일          # 2026-11-29 · 12-31 · 2027-01-01 · 12-15 · 2030-06-01 → 종료 0 · 11/11
                                                            # 2026-01-05(과거) → 종료 1 · 10/11 (nit 2)
gh pr review 432 --approve → 거절 / --comment → 종료 0
```

## preflight 각 항목 status (PR 본문 로그 · 직접 다시 돌리지 않음)
목록 37개가 PR head · 현재 main 의 기본 목록과 같음을 diff 로 확인했습니다.
```
node --check hub-runner-v8.11.mjs → status=0
selftest --selftest-stale-lock → status=0
selftest --selftest-merge-fail3 → status=0
selftest --selftest-report-path-off → status=0
selftest --selftest-main-guard-d → status=0
selftest --selftest-main-guard-e → status=0
selftest --selftest-head-moved-unrelated → status=0
selftest --selftest-safe-push-detached → status=0
selftest --selftest-watchdog-fork-wake → status=0
selftest --selftest-login-expiry → status=0
selftest --selftest-pane-busy-ext → status=0
selftest --selftest-report-intermediate → status=0
selftest --selftest-proxy-land-busy → status=0
selftest --selftest-pane-busy-stable → status=0
selftest --selftest-bug1-cwd-fix → status=0
selftest --selftest-bug2-early-collect → status=0
selftest --selftest-bug3-dispatch-guard → status=0
selftest --selftest-bug4-shell-report-done → status=0
selftest --selftest-bug5-untracked-pull → status=0
selftest --selftest-prompt-file → status=0
selftest --selftest-continuation-stuck → status=0
selftest --selftest-guard-git-block → status=0
selftest --selftest-guard-gh-block → status=0
selftest --selftest-max-turns-parse → status=0
selftest --selftest-bug7-relay-report-early-recover → status=0
selftest --selftest-m1206c-untracked-quarantine → status=0
selftest --selftest-m1210a-note-let → status=0
selftest --selftest-m1210a-state-reset → status=0
selftest --selftest-m1211b-status-wt-heal → status=0
selftest --selftest-m1211b-tmux-backend → status=0
selftest --selftest-m1211c-paste-send → status=0
selftest --selftest-m1211c-stale-claim → status=0
selftest --selftest-m1211i-model-pick → status=0
selftest --selftest-m1212i-device → status=0
selftest --selftest-selfupdate-busy-wait → status=0
selftest --selftest-selfupdate-drain-gate → status=0
selftest --selftest-m1213v-append-keep → status=0
selftest --selftest-m1213x-outage → status=0
ok=true stage=- items=38
```
