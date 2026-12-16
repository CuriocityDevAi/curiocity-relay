R0-1217-L · relay #320 CHANGES blocker 1 nit 5 · #319 APPROVE blocker 0 nit 1 · 본 head df8ef5609a19ff015cec9d4568c4a6ef87445fd5 · a8a954560bf51d4a34b53b1087328b4b9c96c955

**쉬운 말 결론**
1. 러너가 머지를 이제 반영하나 — #320 이 머지되면 "새 코드가 오면 새 일감을 멈추고 돌던 일감이 끝나면 다시 뜬다"로 바뀐다. 다만 재기동 단계에서 파일 쓰기 하나가 실패하면 러너가 "비우는 중"에 영원히 갇혀 모든 허브가 다시는 일감을 안 집는다(실측 재현). 3~5줄 고침 + 시험 1개 뒤 머지 권장 → CHANGES.
2. 갱신이 없을 때 동작은 main 과 같다 — 일감 집기 · 큐 · claim 형식 그대로(started note 끝에 `· pid=N` 만 붙고, 이것을 읽는 파서들은 영향 없음). 기존 러너 시험 숫자도 main 과 같다.
3. 머지 순서 #311 → #320(고친 뒤) → 비우기 틈 1번 → #271 rebase 에 동의. #319(watchdog 옛 경로 삭제)는 그대로 머지해도 된다(APPROVE).

## PR 리뷰 주소 (리포 · 번호 두 번 확인 · 같은 계정이라 COMMENT 리뷰 + 첫 줄 판정)
- https://github.com/CuriocityDevAi/curiocity-relay/pull/320#pullrequestreview-6381935829 — `판정: CHANGES` · commit df8ef5609a19
- https://github.com/CuriocityDevAi/curiocity-relay/pull/319#pullrequestreview-6381936081 — `판정: APPROVE` · commit a8a954560bf5
- `--request-changes` 시도 → "Can not request changes on your own pull request" → `--comment` 로 올림(exit 0).

## #320 blocker
1. apply 예외 → 비우기 영구 고착. `createSelfUpdateDrainer.settle()` 가 `applied=true` 를 먼저 세우고 `deps.apply()` 를 부르는데, 해제는 `res.applied===false` 반환일 때만. `selfUpdateApply` 의 `selfUpdateWritePending`(try 밖 writeFileSync)이 던지면 그 뒤로 `isDraining()` 이 늘 true · exit 타이머 없음 → 허브 전부 정지. 옛 코드는 같은 예외에서도 일감을 계속 집었다.
   - 실측: 임시 HOME 에서 내보낸 판정기에 apply 가 throw 하도록 → `poll threw: EACCES writePending` 뒤 1h·2h·3h tick 모두 `{"action":"applied"} isDraining= true` (스크립트 /private/tmp/claude-501/s/420840067233/scratchpad/latch.mjs · exit 0).
   - 고침 제안: settle 의 apply 를 try/catch 로 감싸 apply-failed 와 같게 처리 + 시험 1개.

## #320 nit
1. 망가뜨리기 (a2) `isSelfUpdateDraining()`→`return false` 는 8/8 초록(배선 시험이 소스 문자열만 봄).
2. preflight 가 일감 중에도 10분마다 동기 실행 · 계속 실패하면 10분마다 events 커밋+push(옛 코드는 쉴 때만). 러너는 안 멈춤.
3. runTimeoutMs 가 판정기 첫 생성 값으로 고정.
4. 강제 timeout 경로가 #311 실행기 정리를 안 부름(일감 자기 timeout 이 늘 먼저라 안전망뿐).
5. 강제 timeout 뒤 원 async 루틴이 exit 2초 전에 끝나면 같은 id claim 이 하나 더 들어갈 수 있음.

## 확인 통과 항목 (#320)
- 갱신 없음 경로 = main 과 같음 · claim 형식(started 만 pid · token-meter `로그:` · gh-truth `^runner-v[\d.]+` · tower `model=` 파서 영향 없음) · 비우는 중 큐 파일 무접촉 · 60분 상한 → blocked(blocked_by=oke · 창 유지) 후 claim 큐 비면 apply(기존 bg timeout blocked/oke 와 같은 모양) · claimQueue 는 op 마다 shift 라 영구 pending 없음 · preflight 실패 시 drain 안 걸림 · 창(tmux/cmux) 안 죽임 · in-flight 맵은 `busy` 하나(옛 "쉴 때" 정의와 같음).

## 실제로 친 명령 · 종료 코드 · 합계 (HOME=mktemp -d · relay worktree ~/projects/curiocity-relay-wts/R0-1217-L · detached checkout)
| 명령 | exit | 합계 |
|---|---|---|
| `node --test scripts/__tests__/hub-runner-drain-restart.test.mjs` | 0 | 8/8 |
| `node --test scripts/__tests__/hub-runner-guards.test.mjs` | 0 | 29/29 (main 29) |
| `… hub-runner-preflight-env.test.mjs` | 0 | 1/1 (main 1) |
| `… hub-runner-sim-procs-cleanup.test.mjs` | 0 | 5/5 (main 5) |
| `… hub-runner-symlink-main.test.mjs` | 0 | 3/3 (main 3) |
| `node --test scripts/test/hub-runner-main-guard.test.mjs` | 0 | — |
| `node scripts/hub-runner-v8.11.mjs --selftest-selfupdate-preflight` | 0 | "OK · node --check + 3 selftest 통과" |
| `node scripts/hub-runner-v8.11.mjs --selftest-selfupdate-busy-wait` | 0 | OK |
| `node --check scripts/hub-runner-v8.11.mjs` | 0 | — |
| #319: `node -e require("./status/runner-config.json")` | 0 | 파싱 OK |
| #319: `node --test scripts/test/hub-runner-gh-watchdog.test.mjs` | 0 | 37/37 |

망가뜨리기(작업 트리에서만 · `git checkout -- 파일`로 매번 되돌림 · 커밋 없음):
| 변형 | 결과 | 잡은 시험 |
|---|---|---|
| (a1) tick 의 draining 가드 블록 삭제 | exit 1 · 7/8 | 배선 |
| (a2) isSelfUpdateDraining → false | exit 0 · 8/8 | **못 잡음**(nit 1) |
| (b) 60분 상한 조건 → false | exit 1 · 7/8 | (b) 상한 |
| (c) 버전 sha → `git rev-parse HEAD` | exit 1 · 7/8 | (a) 버전 |

겹침(`git merge-tree --write-tree`): #320+#311(M2-1217-A-b 091ec533662f) rc=0 · #320+#271(M1-1213-V 05b8d4f40be2) rc=1 충돌 2곳(`RUNNER_VERSION` 줄 · preflight 목록 끝) — 작성 리포트 표와 같음. 순서 #311 → #320 → 비우기 틈 → #271 rebase 동의(#320 은 옛 러너가 쉴 때만 반영하므로 틈 1번 필요 · #311 을 먼저 넣으면 한 틈에 둘 다 반영).

#319: `scripts/hub-runner-v8.11.mjs:5281` `wdCfg.runner_paths || GH_WATCHDOG_DEFAULT_PATHS` → `scripts/lib/gh-runner-watchdog.mjs:47` DEFAULT_RUNNER_PATHS(#317). lib · watch 에 runner_paths 직접 읽는 곳 없음.

CI: #320 charter · dup-gate · sim-unit pass · #319 charter · dup-gate · sim-unit pass.

## 지킨 것
- 코드 수정 · 커밋 · push 없음. launchctl · 실제 러너 · 진짜 ~/.hub-runner · 큐 · runner-status 무접촉(시험은 임시 HOME). 러너 폴더에서는 fetch 만.
- 미검증: 실제 launchd 재기동 끝-끝(금지 조항).

## 이연 순증감
새로 미룬 것 0 − 끝낸 미룬 것 0 = **0** (blocker 1 은 #320 작성자 몫으로 리뷰에 적음 · R0 이연 아님)
